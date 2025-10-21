Capacitor: empaquetar la PWA en una app Android (Windows PowerShell)

Este documento te guía para convertir la web en una app Android usando Capacitor. Asume que tienes Node.js y Java (JDK) instalados y Android Studio configurado.

1) Instalar Capacitor (global o en el proyecto)

# desde la carpeta del proyecto
npm install @capacitor/core @capacitor/cli --save

2) Preparar los assets web

# comando (ya incluido en package.json)
npm run build:web

Este comando copia los archivos web a la carpeta `www/` que Capacitor usará.

3) Inicializar Capacitor

npx cap init mi-tiktok com.example.mitiktok

4) Añadir plataforma Android

npx cap add android

5) Sincronizar web -> Android

npx cap copy android

6) Abrir Android Studio y ejecutar

npx cap open android

En Android Studio:
- Espera a que gradle sincronice.
- Ejecuta la app en un emulador o dispositivo.

7) Generar AAB firmado (release)

- En Android Studio: Build > Generate Signed Bundle / APK > Android App Bundle.
- Sigue el asistente: elige keystore (crea uno si no tienes), contraseña y firma.
- Genera el AAB y súbelo a Play Console.

Notas y recomendaciones
- Habilita permisos necesarios en AndroidManifest.xml si requieres cámara/mic.
- Para notificaciones push usa el plugin de Capacitor para Firebase (capacitor-firebase) o FCM nativo.
- Prueba el comportamiento offline (service worker) en la app empaquetada.

Si quieres, puedo:
- Añadir scripts adicionales para Windows si prefieres automatizar `npx cap copy` y build.
- Crear un ejemplo de `AndroidManifest.xml` con permisos de cámara y mic.

Automatizar en Windows

He añadido un script PowerShell para automatizar la copia y apertura de Android Studio. Tras instalar Capacitor y preparar `www/` puedes ejecutar:

```powershell
npm run cap:android
```

Esto ejecutará `npm run build:web`, `npx cap copy android` y `npx cap open android`.

*** End of file
