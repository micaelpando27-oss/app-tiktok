<#
Genera un keystore JKS usando keytool si está disponible.
Genera una contraseña aleatoria y la guarda en scripts/keystore-info.txt (archivo local).
Uso: ejecutar desde la raíz del proyecto:
  powershell -ExecutionPolicy Bypass -File scripts\generate-keystore.ps1
#>
param(
  [string]$KeytoolPath
)

$out = "scripts\release-keystore.jks"
$info = "scripts\keystore-info.txt"

function New-RandomPassword($len=24) {
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $bytes = New-Object 'byte[]' $len
  $rng.GetBytes($bytes)
  # Base64 seguro para passwords
  [Convert]::ToBase64String($bytes) -replace '[=+/]', 'A'
}

$pw = New-RandomPassword 18
$alias = "mini_tiktok_release"

if ($KeytoolPath) {
  $keytoolPath = $KeytoolPath
} else {
  $cmd = Get-Command keytool -ErrorAction SilentlyContinue
  if ($cmd) { $keytoolPath = $cmd.Source }
}

if (-Not $keytoolPath -or -Not (Test-Path $keytoolPath)) {
  Write-Output "keytool no está disponible en el PATH ni se proporcionó -KeytoolPath. Instala JDK o pasa la ruta a keytool.exe." 
  Write-Output "Si estás en Windows con Android Studio, el keytool suele estar en: C:\\Program Files\\Android\\Android Studio\\jbr\\bin\\keytool.exe"
  Write-Output "Ejemplo: powershell -ExecutionPolicy Bypass -File scripts\\generate-keystore.ps1 -KeytoolPath 'C:\\ruta\\a\\keytool.exe'"
  exit 1
}

Write-Output "Generando keystore en: $out"

$cmd = "`"$keytoolPath`" -genkeypair -v -keystore `"$out`" -storepass `"$pw`" -keypass `"$pw`" -alias `"$alias`" -keyalg RSA -keysize 2048 -validity 10000 -dname `"CN=MiniTikTok, OU=Dev, O=You, L=City, S=State, C=PE`""

Write-Output "Ejecutando: $cmd"
Invoke-Expression $cmd

if (Test-Path $out) {
  $content = @()
  $content += "keystore_path=$out"
  $content += "alias=$alias"
  $content += "password=$pw"
  $content | Out-File -FilePath $info -Encoding utf8
  Write-Output "Keystore generada correctamente. Información guardada en $info"
  Write-Output "IMPORTANTE: Mantén este archivo seguro. No lo subas a git."
} else {
  Write-Output "Error: no se pudo crear el keystore. Revisa que keytool esté disponible y vuelva a intentarlo."
}
