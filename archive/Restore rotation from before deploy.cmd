@echo off
cd /d "%~dp0"
echo Puts back the rotation, names and settings from before tonight's deploy, with the new page.
powershell -NoProfile -ExecutionPolicy Bypass -File "deploy.ps1" -UseDataState
pause
