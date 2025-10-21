Mi TikTok - Mini app
Mi TikTok - Mini app

Pequeña demo local que muestra un feed vertical de videos estilo TikTok.

Cómo ejecutar

1. Abre la carpeta del proyecto en tu navegador (double-click en `index.html`) o sirve los archivos con un servidor local (recomendado):

```powershell
python -m http.server 8000
# abrir http://localhost:8000
```

Interacciones disponibles

- Scroll vertical con snap entre videos.
- Tap/click en el vídeo para pausar/reproducir (aparece un icono momentáneo).
- Doble tap/dblclick en el vídeo para dar like y mostrar animación.
- Botón corazón para dar like.
- Escribir un comentario y pulsar Enter para añadirlo.

Persistencia

Los likes y comentarios se guardan en `localStorage` bajo la clave `mini_tiktok_state_v1`. Para resetear el estado puedes abrir la consola y ejecutar:

```js
window.__resetState();
```

Estructura de archivos

- `index.html` - estructura principal y template de card.
- `scrypt.js` - lógica de la app (render, interacciones, persistencia).
- `style.css` - estilos y animaciones.
- `preview.html` - página estática con una tarjeta anotada para entender la estructura rápidamente.
- `videos/` - carpeta donde colocar los archivos `.mp4` de ejemplo.

Vídeos: locales o remotos

Por defecto el proyecto usa URLs públicas de ejemplo para que los vídeos reproduzcan sin que tengas que añadir archivos locales.

Si prefieres usar tus propios vídeos:

1. Crea la carpeta `videos/` en la raíz del proyecto.
2. Copia tus archivos `video1.mp4`, `video2.mp4`, ... dentro de `videos/`.
3. Abre `scrypt.js` y modifica `DEFAULT_VIDEOS` para usar rutas locales, p. ej:

```js
const DEFAULT_VIDEOS = [
   { url: 'videos/video1.mp4', title: 'Mi video 1', likes: 0, comments: [] },
   { url: 'videos/video2.mp4', title: 'Mi video 2', likes: 0, comments: [] }
];
```

Luego sirve la carpeta y abre la app en el navegador.

Diagrama de flujo (ASCII)

Este diagrama muestra el flujo básico entre los componentes principales:

```
index.html (template)
    |
    |  (scrypt.js clona el template con createCard())
    v
 createCard(v)  ---> clona template y rellena datos (title, src, comments)
    |    \
    |     ---> añade handlers (like, comment, follow, share, mute)
    |    \
    v      ---> añade play-icon & heart-animation
  DOM (feed)  <-- observer.observe(card) (IntersectionObserver controla play/pause)
    |
    v
 localStorage <--- saveState(VIDEOS) (guardar likes y comentarios)

```

Explicación paso a paso

1. Al cargar, `scrypt.js` llama a `loadState()` que intenta leer `mini_tiktok_state_v1` en `localStorage`. Si no existe, usa `DEFAULT_VIDEOS`.
2. Para cada vídeo en `VIDEOS`, `createCard()` clona la plantilla `<template id="card-template">`, asigna `video.src`, título, comentarios y registra los handlers (like, comment, follow, share, mute).
3. Cada tarjeta se añade al `#feed` y el `IntersectionObserver` se registra para esa tarjeta. El observer reproduce el vídeo cuando la tarjeta está mayormente visible y pausa los demás.
4. Cuando el usuario da like o añade un comentario, se actualiza el objeto `v` en memoria y se llama `saveState(VIDEOS)` para persistir los cambios en `localStorage`.
5. La app soporta carga infinita: cuando el usuario llega al final del feed se añaden más vídeos (simulados) y se guardan.

Siguientes pasos sugeridos

- Reemplazar emojis por SVGs y mejorar la iconografía.
- Añadir un backend para persistencia por usuario.
- Preparar tests automáticos (Jest) y un workflow de CI.

Si quieres, creo un diagrama visual (imagen) o añado documentación en secciones del código explicando cada función en detalle. Dime qué prefieres.

Empaquetado con Capacitor

Si quieres empaquetar la app para Android con Capacitor, sigue las instrucciones en `CAPACITOR.md` (contiene los comandos paso a paso para Windows PowerShell).

Publicar en Google Play (ruta recomendada sin depender de Cloud Functions)

1) Preparar app web y Capacitor

   - Genera la carpeta `www` y copia los archivos web:

     ```powershell
     npm run prepare:android
     ```

   - Esto creará `www`, inicializará Capacitor (si hace falta), añadirá la platform Android y abrirá Android Studio.

2) En Android Studio

   - Una vez abierto el proyecto, selecciona "Build > Generate Signed Bundle / APK".
   - Elige "Android App Bundle (AAB)" y sigue los pasos para crear un keystore (si no tienes uno). Guarda la keystore en un lugar seguro.
   - Firma el AAB con tu keystore.

3) Subir a Play Console

   - Abre https://play.google.com/console y crea una aplicación nueva si aún no la tienes.
   - Sube el AAB generado y completa la ficha (capturas, descripción, política de privacidad, iconos, etc.).

4) Transcodificación (nota)

   - La app actual usa archivos mp4 o playlists HLS si las transcodes existen. Si aún no tienes Cloud Functions activas por billing, considera usar un servicio externo (Mux/Cloudinary) para transcodificar y hospedar HLS, o subir versiones MP4 optimizadas.

Consejo rápido: si no puedes habilitar billing ahora, publica la app con vídeos en MP4 (pequeños) y cambia luego a HLS cuando tengas transcodes listos.

Si quieres, puedo:

- Generar automáticamente el `keystore` (te daré el comando `keytool` a ejecutar) y un script para firmar el AAB con `apksigner`.
- Preparar la ficha mínima para Play Console (descripción, capturas simuladas, política de privacidad ya incluida en `privacy-policy.html`).

