# Launcher script untuk menjalankan Backend FastAPI + Frontend Vite di 2 jendela PowerShell terpisah
$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonExe = Join-Path $RootDir ".venv\Scripts\python.exe"
$FrontendDir = Join-Path $RootDir "frontend"

if (-not (Test-Path $PythonExe)) {
    Write-Error "Virtual environment tidak ditemukan di $PythonExe. Jalankan 'uv sync' terlebih dahulu."
    exit 1
}

if (-not (Test-Path (Join-Path $FrontendDir "package.json"))) {
    Write-Error "Folder frontend tidak ditemukan di $FrontendDir."
    exit 1
}

Write-Host "Membuka Backend FastAPI (http://127.0.0.1:8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$RootDir'; & '$PythonExe' -m uvicorn api:app --reload --port 8000"
)

Write-Host "Membuka Frontend Vite (http://localhost:5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$FrontendDir'; pnpm dev"
)

Write-Host "Selesai! Buka browser ke http://localhost:5173 (API Docs: http://127.0.0.1:8000/docs)" -ForegroundColor Yellow
