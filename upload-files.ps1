# RESET: writes .\data onto the board exactly as it is, INCLUDING data\state.json (the rotation).
# For normal page updates use deploy.ps1 instead; it keeps the live rotation.
. "$PSScriptRoot\_common.ps1"
Need-Mklittlefs
$img = Join-Path $PSScriptRoot 'build\littlefs.bin'
New-Item -ItemType Directory -Force (Split-Path $img) | Out-Null
& $mklfs -c (Join-Path $PSScriptRoot 'data') -b 4096 -p 256 -s $FS_SIZE $img
$ok = Read-Host 'This replaces the live rotation with data\state.json. Type YES to continue'
if ($ok -ne 'YES') { Write-Host 'Cancelled.'; exit }
& $python $esptool --chip esp32 --baud $BAUD write_flash $FS_OFFSET $img
Write-Host "Done. The board restarts on its own."
