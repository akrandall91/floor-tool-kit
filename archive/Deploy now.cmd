@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "deploy.ps1" -Yes
echo.
echo Finished. This window closes in 2 minutes.
timeout /t 120
