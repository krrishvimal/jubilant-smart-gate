@echo off
title Jubilant Ingrevia - Gate #01 Workstation Kiosk Launcher
color 0A

echo ======================================================================
echo    JUBILANT INGREVIA LIMITED - BHARTIAGRAM, GAJRAULA (GATE #01)
echo         Automated Tanker Safety & Gate Clearance Workstation
echo ======================================================================
echo.

cd /d "%~dp0\.."

:: 1. Check if Node server is already responding
curl -s http://127.0.0.1:3000/api/system/health >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [1/2] Starting local Jubilant Gate Server on port 3000...
    start /min "Jubilant Gate Backend" node server/app.js
    timeout /t 2 /nobreak >nul
) else (
    echo [1/2] Jubilant Gate Server already active on port 3000.
)

:: 2. Launch in Fullscreen Kiosk Mode
echo [2/2] Launching Workstation in Dedicated Kiosk Mode...

:: Try Electron first if installed
where electron >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    electron desktop/main.js
    goto :end
)

:: Otherwise launch Windows 11 Native Enterprise Edge Kiosk
start "" msedge.exe --kiosk http://localhost:3000 --edge-kiosk-type=fullscreen --no-first-run --disable-pinch

:end
echo Workstation session initialized.
