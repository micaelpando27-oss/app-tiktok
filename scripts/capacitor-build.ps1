# Script PowerShell para automatizar build web y Capacitor (Windows)
# Ejecutar desde la raíz del proyecto

Write-Output "Ejecutando build web..."
npm run build:web

Write-Output "Copiando a Capacitor (npx cap copy android)..."
npx cap copy android

Write-Output "Abriendo Android Studio (npx cap open android)..."
npx cap open android

Write-Output "Listo. Android Studio se abrirá. Si es la primera vez, inicializa Capacitor con 'npx cap init'."
