# Launcher script untuk menjalankan Backend FastAPI + Frontend Vite di 2 jendela PowerShell terpisah
param(
    [int]$Port = 0
)

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonExe = Join-Path $RootDir ".venv\Scripts\python.exe"
$FrontendDir = Join-Path $RootDir "frontend"
$EnvFile = Join-Path $RootDir ".env"

if (-not (Test-Path $PythonExe)) {
    Write-Error "Virtual environment tidak ditemukan di $PythonExe. Jalankan 'uv sync' terlebih dahulu."
    exit 1
}

if (-not (Test-Path (Join-Path $FrontendDir "package.json"))) {
    Write-Error "Folder frontend tidak ditemukan di $FrontendDir."
    exit 1
}

# Tentukan port backend: parameter -Port > BACKEND_PORT di .env > default 8000
$BackendPort = $Port
if ($BackendPort -le 0 -and (Test-Path $EnvFile)) {
    $line = Get-Content $EnvFile | Where-Object { $_ -match '^\s*BACKEND_PORT\s*=\s*(\d+)\s*$' } | Select-Object -First 1
    if ($line -and $line -match '^\s*BACKEND_PORT\s*=\s*(\d+)\s*$') {
        $BackendPort = [int]$Matches[1]
    }
}
if ($BackendPort -le 0) {
    $BackendPort = 8000
}

# Cek apakah port backend sudah dipakai
$ExistingConn = Get-NetTCPConnection -LocalPort $BackendPort -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($ExistingConn) {
    Write-Error "Port $BackendPort sudah dipakai oleh PID $($ExistingConn.OwningProcess). Hentikan proses tersebut, ubah BACKEND_PORT di .env, atau jalankan '.\start-dev.ps1 -Port <port_lain>'."
    exit 1
}

$BackendUrl = "http://127.0.0.1:$BackendPort"

Write-Host "Membuka Backend FastAPI ($BackendUrl)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$RootDir'; & '$PythonExe' -m uvicorn api:app --reload --port $BackendPort"
)

Write-Host "Membuka Frontend Vite (http://localhost:5173 -> proxy $BackendUrl)..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "`$env:VITE_BACKEND_URL='$BackendUrl'; Set-Location '$FrontendDir'; pnpm dev"
)

Write-Host "Selesai! Buka browser ke http://localhost:5173 (API Docs: $BackendUrl/docs)" -ForegroundColor Yellow
