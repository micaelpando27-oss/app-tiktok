Checklist mínimo y pasos para publicar en Google Play (AAB) — Proyecto "Mi TikTok"

1) Requisitos previos en tu máquina
- Tener instalado Node.js + npm
- Android Studio con Android SDK y JDK 11+
- Cuenta de desarrollador de Google Play

2) Construir web + Capacitor
- npm install
- npm run build:web
- npx cap init "MiTikTok" "com.tuempresa.mitikok"
- npx cap add android
- npx cap copy android
- npx cap open android

3) Generar AAB en Android Studio
- Abre el proyecto en Android Studio
- Build > Build Bundle(s) / APK(s) > Build Bundle(s)
- Esto genera `app-release.aab` en `android/app/build/outputs/bundle/release/`

4) Firmar el AAB
- Genera un keystore (si no tienes uno):
  keytool -genkey -v -keystore mi-keystore.jks -alias mi_alias -keyalg RSA -keysize 2048 -validity 10000
- Usa el script `scripts/sign-release.ps1` como ejemplo para firmar o sigue el asistente de Android Studio

5) Subir a Play Console
- Abre Play Console > Create App > Sube el AAB
- Completa lista de privacidad, capturas de pantalla, descripción, iconos y política de privacidad (archivo `privacy-policy.html` está en el repo como plantilla)

6) Notas finales
- No publiques claves ni firebase-config.js en repositorios públicos.
- Asegúrate de probar en varios dispositivos y de cumplir con las políticas de privacidad y contenido de Google Play.
