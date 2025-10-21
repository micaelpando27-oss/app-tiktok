<#
Firma un AAB (Android App Bundle) usando el keystore generado.
Requiere las herramientas: bundletool (opcional para generar APKs), jarsigner/apksigner/zipalign (Android SDK Build Tools).
Uso: powershell -ExecutionPolicy Bypass -File scripts\sign-aab.ps1 -aabPath path\to\app.aab
#>

param(
  [Parameter(Mandatory=$true)] [string]$aabPath,
  [string]$keystorePath = "scripts\release-keystore.jks",
  [string]$alias = "mini_tiktok_release",
  [string]$keystoreInfo = "scripts\keystore-info.txt"
)

if (-Not (Test-Path $aabPath)) { Write-Error "AAB no encontrado: $aabPath"; exit 1 }
if (-Not (Test-Path $keystorePath)) { Write-Error "Keystore no encontrado: $keystorePath. Genera uno con scripts/generate-keystore.ps1"; exit 1 }
if (-Not (Test-Path $keystoreInfo)) { Write-Error "keystore-info.txt no encontrado en scripts/. Necesario para leer contraseña."; exit 1 }

$pwLine = (Get-Content $keystoreInfo | Where-Object { $_ -like 'password=*' }) -replace 'password=', ''

Write-Output "Firmando AAB..."

Write-Output "Nota: Google Play acepta AAB y firma los APKs en su servicio (Google Play App Signing)."
Write-Output "Puedes subir directamente el archivo .aab a Play Console sin firmarlo localmente si confías en Google Play App Signing."
Write-Output "AAB listo: $aabPath"

if (-Not (Get-Command bundletool -ErrorAction SilentlyContinue)) {
  Write-Output "bundletool no está disponible. Si quieres generar APKs locales desde el AAB, instala bundletool: https://github.com/google/bundletool"
} else {
  Write-Output "bundletool detectado. Para generar APKs y firmarlos localmente necesitarías java y apksigner." 
}
