<#
Script PowerShell de ejemplo para firmar y generar AAB usando jarsigner / apksigner y keytool
Este script NO ejecuta gradle en Android Studio; asume que ya generaste un AAB con Android Studio
Parámetros esperados:
-PathToAab   : Ruta al archivo AAB a firmar (por ejemplo: android/app/build/outputs/bundle/release/app-release.aab)
-Keystore    : Ruta a tu keystore (.jks)
-Alias       : Alias de la clave en el keystore
-KeystorePw  : Contraseña del keystore (recomendado usar variable de entorno en vez de ponerla aquí)

Ejemplo:
.
\scripts\sign-release.ps1 -PathToAab "C:\proyecto\android\app\build\outputs\bundle\release\app-release.aab" -Keystore "C:\keystores\mi-keystore.jks" -Alias "mialias" -KeystorePw (Get-Content env:MY_KEYSTORE_PW)

#>
param(
  [string]$PathToAab,
  [string]$Keystore,
  [string]$Alias,
  [string]$KeystorePw
)

if (-not (Test-Path $PathToAab)) { Write-Error "AAB no encontrado: $PathToAab"; exit 1 }
if (-not (Test-Path $Keystore)) { Write-Error "Keystore no encontrado: $Keystore"; exit 1 }

Write-Output "Firmando AAB (nota: Android recomienda usar apksigner/Google Play App Signing)"

# Ejemplo de llamada a jarsigner (para APKs). Para AAB suele manejarlo Google Play. Aquí lo dejamos como referencia.
$jarsigner = "jarsigner"
& $jarsigner -keystore $Keystore -storepass $KeystorePw $PathToAab $Alias

Write-Output "Firma finalizada. Revisa el bundle y súbelo al Play Console."
