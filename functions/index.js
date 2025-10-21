const functions = require('firebase-functions');
const admin = require('firebase-admin');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const os = require('os');
const path = require('path');
const fs = require('fs');
const mkdirp = require('mkdirp');

admin.initializeApp();
const storage = admin.storage();

// Asegurar que fluent-ffmpeg use el binario incluido
ffmpeg.setFfmpegPath(ffmpegPath);

exports.onVideoUpload = functions.storage.object().onFinalize(async (object) => {
  const bucket = storage.bucket(object.bucket);
  const filePath = object.name; // ruta en el bucket
  const contentType = object.contentType || '';
  if (!contentType.startsWith('video/')) {
    console.log('Subida no es video, saliendo.');
    return null;
  }
  const fileName = path.basename(filePath);
  const tempLocalFile = path.join(os.tmpdir(), fileName);
  const tempLocalDir = path.join(os.tmpdir(), path.parse(fileName).name + '_hls');
  await mkdirp(tempLocalDir);

  // Descargar el archivo al tmp
  await bucket.file(filePath).download({ destination: tempLocalFile });
  console.log('Video descargado a', tempLocalFile);

  // Generar thumbnail
  const thumbLocalPath = path.join(os.tmpdir(), 'thumb-' + Date.now() + '.jpg');
  await new Promise((resolve, reject) => {
    ffmpeg(tempLocalFile)
      .screenshots({ count: 1, folder: path.dirname(thumbLocalPath), filename: path.basename(thumbLocalPath), size: '320x240' })
      .on('end', resolve)
      .on('error', reject);
  });
  console.log('Thumbnail generado', thumbLocalPath);

  // Subir thumbnail
  const thumbRemotePath = filePath.replace(/\.[^.]+$/, '') + '/thumb.jpg';
  await bucket.upload(thumbLocalPath, { destination: thumbRemotePath, metadata: { contentType: 'image/jpeg' } });
  console.log('Thumbnail subido a', thumbRemotePath);

  // Generar HLS (segmentos .ts y playlist .m3u8)
  const hlsFolder = path.join(tempLocalDir, 'hls');
  await mkdirp(hlsFolder);
  const playlistName = 'playlist.m3u8';
  const HLS_OUTPUT = path.join(hlsFolder, playlistName);

  await new Promise((resolve, reject) => {
    ffmpeg(tempLocalFile)
      .outputOptions([
        '-profile:v baseline',
        '-level 3.0',
        '-start_number 0',
        '-hls_time 10',
        '-hls_list_size 0',
        '-f hls'
      ])
      .output(HLS_OUTPUT)
      .on('end', resolve)
      .on('error', reject)
      .run();
  });

  console.log('HLS generado en', hlsFolder);

  // Subir carpeta HLS al bucket bajo la misma ruta base
  const files = fs.readdirSync(hlsFolder);
  const baseRemote = filePath.replace(/\.[^.]+$/, '') + '/hls/';
  for (const f of files) {
    const localFile = path.join(hlsFolder, f);
    const remotePath = baseRemote + f;
    await bucket.upload(localFile, { destination: remotePath, metadata: { contentType: f.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp2t' } });
    console.log('Subido', remotePath);
  }

  // Actualizar documento Firestore (buscar por nombre o url) - simplificado: añadimos una entrada en /transcodes
  const db = admin.firestore();
  await db.collection('transcodes').add({
    original: filePath,
    hls: baseRemote + playlistName,
    thumbnail: thumbRemotePath,
    createdAt: admin.firestore.FieldValue.serverTimestamp()
  });

  // Limpiar tmp
  try { fs.unlinkSync(tempLocalFile); } catch (e) {}
  try { fs.unlinkSync(thumbLocalPath); } catch (e) {}
  // no borramos carpeta hls local, se perderá cuando termine la ejecución

  return null;
});
