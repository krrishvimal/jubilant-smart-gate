# Jubilant Ingrevia Gate #01 - PowerShell Enterprise Kiosk Launcher
# Sets execution policy for this process and boots the workstation
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $ScriptDir "..")

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "   JUBILANT INGREVIA LIMITED - BHARTIAGRAM, GAJRAULA (GATE #01)" -ForegroundColor White
Write-Host "        Automated Tanker Safety & Gate Clearance Workstation" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Health check local server
try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:3000/api/system/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        Write-Host "[1/2] Local Jubilant Gate Server is active on port 3000." -ForegroundColor Green
    }
} catch {
    Write-Host "[1/2] Starting local Jubilant Gate Server..." -ForegroundColor Yellow
    Start-Process -FilePath "node" -ArgumentList "server/app.js" -WindowStyle Hidden
    Start-Sleep -Seconds 2
}

# 2. Check for Electron
$electronInstalled = Get-Command "electron" -ErrorAction SilentlyContinue
if ($electronInstalled) {
    Write-Host "[2/2] Launching Standalone Electron Shell..." -ForegroundColor Green
    Start-Process -FilePath "electron" -ArgumentList "desktop/main.js"
} else {
    Write-Host "[2/2] Launching Windows 11 Fullscreen Kiosk Mode (Edge)..." -ForegroundColor Green
    Start-Process -FilePath "msedge.exe" -ArgumentList "--kiosk http://localhost:3000 --edge-kiosk-type=fullscreen --no-first-run --disable-pinch"
}

Write-Host "Kiosk initialized successfully." -ForegroundColor Cyan
