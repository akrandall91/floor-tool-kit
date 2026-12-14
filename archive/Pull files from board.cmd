@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "pull-files.ps1" %*
pause
