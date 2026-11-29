# Elimina y recrea exclusivamente ashakids_rediseno. Ejecutar desde PowerShell.
$ErrorActionPreference = 'Stop'
if ($env:DB_HOST -and $env:DB_HOST -notin @('127.0.0.1', 'localhost')) {
  throw 'DB_HOST debe estar vacío, ser localhost o 127.0.0.1. No se usará la base configurada.'
}
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$psql = 'C:\Program Files\PostgreSQL\18\bin\psql.exe'
if (-not (Test-Path -LiteralPath $psql)) { throw "No se encontró $psql" }
foreach ($port in @(8000, 5174)) {
  if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) { throw "Puerto $port ocupado; detén su proceso antes de continuar." }
}
$env:DB_HOST='127.0.0.1'; $env:DB_PORT='5432'; $env:DB_USER='postgres'; $env:DB_PASSWORD='1234'
$env:PGPASSWORD='1234'; $env:PGCLIENTENCODING='UTF8'; $env:DB_NAME='ashakids_rediseno'; $env:DB_SSL_ENABLED='false'
$env:ASHAKIDS_ENV_FILE='NUL'; $env:ENVIRONMENT='development'; $env:HOST='127.0.0.1'; $env:PORT='8000'
$env:DEVELOPMENT_READ_ONLY='false'; $env:DEVELOPMENT_SKIP_BOOTSTRAP='true'; $env:SEED_DEMO_INCIDENCIAS='false'
$env:MEET_ENABLED='false'; $env:GOOGLE_CALENDAR_ENABLED='false'; $env:GMAIL_ENABLED='false'; $env:WHATSAPP_ENABLED='false'; $env:ML_SERVICE_ENABLED='false'
$env:DECOLECTA_TOKEN=''; $env:VITE_DEV_API_TARGET='http://127.0.0.1:8000'; $env:PUBLIC_ORIGIN='http://127.0.0.1:5174'
$pgargs = @('-X','-h','127.0.0.1','-p','5432','-U','postgres','-v','ON_ERROR_STOP=1')
function Invoke-Psql { param([string[]]$More) & $psql @pgargs @More; if ($LASTEXITCODE -ne 0) { throw "psql falló ($LASTEXITCODE)" } }
Push-Location $root
try {
  npm.cmd --prefix backend run build
  if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación del backend.' }
  Invoke-Psql @('-d','postgres','-c','DROP DATABASE IF EXISTS ashakids_rediseno WITH (FORCE)')
  Invoke-Psql @('-d','postgres','-c','CREATE DATABASE ashakids_rediseno')
  $anon = "DELETE FROM public.suscripciones_boletin; DELETE FROM public.sesiones_autenticacion; UPDATE public.pacientes SET nombres_paciente=CASE id_paciente WHEN 2 THEN 'Nico' WHEN 3 THEN 'Lia' END, apellidos_paciente=CASE id_paciente WHEN 2 THEN 'Prueba' WHEN 3 THEN 'Demo' END WHERE id_paciente IN (2,3);"
  Invoke-Psql @('-d','ashakids_rediseno','--single-transaction','-f',(Join-Path $root 'docker/init.sql'),'-c',$anon)
  Push-Location (Join-Path $root 'backend')
  try {
@'
const steps = [['incidencias/incidencias.migration.js','migrateIncidencias'],['terapeuta/terapeuta-profile.migration.js','migrateTerapeutaProfile'],['clinica/clinica.migration.js','migrateClinicaSchema'],['whatsapp/whatsapp.migration.js','migrateWhatsApp'],['notificaciones/notificaciones.migration.js','migrateNotificacionesSchema'],['soporte/soporte.migration.js','migrateSoporteSchema'],['auth/auth.migration.js','migrateAuthSecurity']];
try { for (const [p,f] of steps) await (await import('./dist/modules/'+p))[f](); } finally { await (await import('./dist/core/database.js')).pool.end(); }
'@ | node --input-type=module
    if ($LASTEXITCODE -ne 0) { throw 'Fallaron las migraciones locales.' }
  } finally { Pop-Location }
  Invoke-Psql @('-d','ashakids_rediseno','-f',(Join-Path $PSScriptRoot 'semilla-rediseno.sql'))
  $backend = Start-Process node.exe -ArgumentList 'dist/index.js' -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden -PassThru
  try {
    $frontend = Start-Process cmd.exe -ArgumentList '/c','npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort' -WorkingDirectory (Join-Path $root 'frontend') -WindowStyle Hidden -PassThru
  } catch { Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue; throw }
  Write-Host "Backend PID $($backend.Id); lanzador del frontend PID $($frontend.Id). Abre http://127.0.0.1:5174/login"
  Write-Host 'Para detenerlos usa taskkill /PID <pid> /T /F para cada PID mostrado.'
} finally { Pop-Location }
