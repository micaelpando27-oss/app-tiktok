param(
  [string]$wwwDir = "www"
)

Write-Output "1) Crear build web en $wwwDir"
# Crear carpeta www y copiar archivos estáticos
if (-Not (Test-Path $wwwDir)) { New-Item -ItemType Directory -Path $wwwDir | Out-Null }
Copy-Item index.html -Destination $wwwDir -Force
Copy-Item style.css -Destination $wwwDir -Force
Copy-Item scrypt.js -Destination $wwwDir -Force
Copy-Item manifest.json -Destination $wwwDir -Force
Copy-Item sw.js -Destination $wwwDir -Force
Copy-Item preview.html -Destination $wwwDir -Force
if (Test-Path icons) { Copy-Item icons -Destination $wwwDir -Recurse -Force }

Write-Output "2) Inicializar Capacitor si no existe (npx cap init)
Si ya inicializaste antes, saltará este paso."
if (-Not (Test-Path capacitor.config.json)) {
  npx cap init mini-tiktok com.example.minitiktok -y
}

Write-Output "3) Añadir platform Android si falta"
if (-Not (Test-Path android)) {
  npx cap add android
}

Write-Output "4) Copiar assets a Android y abrir proyecto"
npx cap copy android
npx cap open android

Write-Output "Preparación lista. Abre Android Studio para compilar y firmar el AAB."
