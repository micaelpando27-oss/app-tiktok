Cloud Functions para transcodificación y thumbnails

Requisitos previos:
- Tener Firebase CLI instalado: `npm install -g firebase-tools`
- Activar facturación en el proyecto Firebase (las funciones que usan ffmpeg y CPU intensiva requieren facturación)
- Node 18 en el entorno de functions (ya configurado en package.json)

Instalación y despliegue (desde la carpeta del repo):

1) Instalar dependencias dentro de la carpeta functions

```bash
cd functions
npm install
```

2) Iniciar sesión y seleccionar proyecto

```bash
firebase login
firebase use --add
```

3) Desplegar las funciones

```bash
firebase deploy --only functions
```

Notas importantes:
- Este ejemplo usa `ffmpeg-static` y `fluent-ffmpeg`. Las ejecuciones en Cloud Functions consumen CPU y pueden tardar varios segundos por vídeo. Para cargas grandes o alta concurrencia considera usar Cloud Run con instancias de máquina más potentes.
- La función genera una entrada en la colección `transcodes` con los campos: original, hls, thumbnail, createdAt.
- Ajusta la estrategia HLS (segment length, bitrates) según tus necesidades; para producción crea varias calidades y una playlist maestro.
- No olvides establecer reglas de seguridad en Storage y Firestore para limitar quién puede subir y quién puede leer.
