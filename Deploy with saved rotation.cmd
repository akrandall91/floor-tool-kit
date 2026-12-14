@echo off
cd /d "%~dp0"
rem Deploys data\ with the rotation saved in data\state.json (copied from the board on 2026-12-07 at 9:00 AM).
powershell -NoProfile -ExecutionPolicy Bypass -File "deploy.ps1" -Yes -UseDataState
echo.
echo Finished. This window closes in 2 minutes.
timeout /t 120
