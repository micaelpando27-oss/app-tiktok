try{require('ffmpeg-static'); console.log('OK');}catch(e){console.error('ERR', e && e.message || e); process.exit(1);}
