<#
Script de ayuda para Windows:
- Verifica si `node` y `npm` están disponibles en PATH
- Si no están, busca instalaciones comunes de Node y sugiere agregarlas al PATH (puedes aceptarlo)
- Si `winget` está disponible, ofrece instalar Node LTS automáticamente (requiere permisos)
- Finalmente, si `node`/`npm` están disponibles, ejecuta `npm install` dentro de `functions` y realiza un test simple

Ejecución recomendada desde la raíz del proyecto (PowerShell):
.
\scripts\setup-node-and-functions.ps1

# Atención: algunas acciones (winget/install) pueden requerir privilegios de administrador
# y cambiar variables de entorno; lee los mensajes antes de aceptar.
#>

param()

function Write-Ok($msg){ Write-Host "[OK] $msg" -ForegroundColor Green }
function Write-Warn($msg){ Write-Host "[WARN] $msg" -ForegroundColor Yellow }
function Write-Err($msg){ Write-Host "[ERR] $msg" -ForegroundColor Red }

# Helpers
function Has-Command($cmd){ return (Get-Command $cmd -ErrorAction SilentlyContinue) -ne $null }

Write-Host "Comprobando node/npm en PATH..."
$node = Has-Command node
$npm = Has-Command npm

if ($node -and $npm) {
  Write-Ok "node y npm están disponibles"
  Write-Host "node: $(node -v)"
  Write-Host "npm: $(npm -v)"
} else {
  Write-Warn "node o npm no están disponibles en el PATH"
  # Intentar localizar instalaciones comunes
  $candidates = @("C:\\Program Files\\nodejs","C:\\Program Files (x86)\\nodejs")
  $found = $null
  foreach ($c in $candidates) {
    $exe = Join-Path $c 'node.exe'
    if (Test-Path $exe) { $found = $exe; break }
  }
  if ($found) {
    Write-Ok "Encontrado node en: $found"
    $dir = Split-Path $found -Parent
    $userPath = [Environment]::GetEnvironmentVariable('Path','User')
    if ($userPath -notlike "*${dir}*") {
      Write-Host "Agregar $dir al PATH de usuario? (s/N)" -NoNewline
      $ans = Read-Host
      if ($ans -match '^(s|S|y|Y)') {
        $newPath = $userPath + ';' + $dir
        [Environment]::SetEnvironmentVariable('Path',$newPath,'User')
        Write-Ok "Agregado al PATH de usuario. Cierra y vuelve a abrir PowerShell para que los cambios surtan efecto."
        Write-Host "Si quieres continuar ahora, abre una nueva ventana de PowerShell y ejecuta este script de nuevo."
        exit 0
      } else {
        Write-Warn "No se modificó PATH. Continúa con la instalación manual o usa winget/choco/nvm."
      }
    } else {
      Write-Ok "El directorio ya está en PATH de usuario"
    }
  } else {
    Write-Host "No se detectó instalación automática de Node en ubicaciones comunes."
    if (Has-Command winget) {
      Write-Host "winget detectado. ¿Quieres instalar Node.js LTS automáticamente con winget? (recomendado) (s/N)" -NoNewline
      $ans = Read-Host
      if ($ans -match '^(s|S|y|Y)') {
        Write-Host "Instalando Node.js LTS con winget (puede pedir privilegios)..."
        Start-Process -FilePath winget -ArgumentList 'install --id OpenJS.NodeJS.LTS -e' -NoNewWindow -Wait
        Write-Ok "winget terminó. Abre una nueva ventana de PowerShell y ejecuta este script de nuevo para continuar.";
        exit 0
      } else {
        Write-Warn "No se instalará Node. Instala Node desde https://nodejs.org/ o usando nvm-windows/choco/winget.";
      }
    } else {
      Write-Warn "winget no disponible. Instala Node desde https://nodejs.org/ o usando nvm-windows/choco.";
    }
  }
}

# Refrescar estado en sesión actual (no garantiza que funcione sin reiniciar)
$env:Path = [System.Environment]::GetEnvironmentVariable('Path','User') + ';' + [System.Environment]::GetEnvironmentVariable('Path','Machine')

if (-not (Has-Command node) -or -not (Has-Command npm)) {
  Write-Err "node y/o npm siguen sin estar disponibles. Cierra y abre PowerShell o instala Node como se indicó."
  exit 1
}

# Ejecutar npm install en functions
$funcDir = Join-Path (Get-Location).Path '..\functions'
if (-not (Test-Path $funcDir)) { $funcDir = Join-Path (Get-Location).Path 'functions' }
if (-not (Test-Path $funcDir)) { Write-Err "No se encontró la carpeta functions en la ruta esperada: $funcDir"; exit 1 }

Write-Host "Instalando dependencias en: $funcDir"
Push-Location $funcDir
try {
  npm install
} catch {
  Write-Err "npm install falló. Revisa la salida y ejecuta manualmente: npm install"; Pop-Location; exit 1
}

# Test rápido
Set-Content -Path test-require.js -Value "try { require('ffmpeg-static'); require('fluent-ffmpeg'); console.log('OK'); } catch(e) { console.error('ERROR', e); process.exit(1); }"
try {
  node test-require.js
  Remove-Item test-require.js -ErrorAction SilentlyContinue
} catch {
  Write-Warn "El test falló. Revisa errores específicos en la salida."; Remove-Item test-require.js -ErrorAction SilentlyContinue
}
Pop-Location
Write-Ok "Proceso finalizado. Si npm install se ejecutó correctamente verás node_modules en $funcDir";
