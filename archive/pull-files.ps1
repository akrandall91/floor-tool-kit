# Reads the board's current files (web page, state, inventory) into .\data
# Only reads from the board. Your old .\data is moved to .\data-previous first.
. "$PSScriptRoot\_common.ps1"
Need-Mklittlefs
$img = Join-Path $PSScriptRoot 'build\littlefs-from-board.bin'
New-Item -ItemType Directory -Force (Split-Path $img) | Out-Null
& $python $esptool --baud $BAUD read_flash $FS_OFFSET $FS_SIZE $img
$data = Join-Path $PSScriptRoot 'data'
$prev = Join-Path $PSScriptRoot 'data-previous'
if (Test-Path $prev) { Remove-Item $prev -Recurse -Force }
if (Test-Path $data) { Move-Item $data $prev }
New-Item -ItemType Directory -Force $data | Out-Null   # mklittlefs needs the folder to exist
& $mklfs -u $data -b 4096 -p 256 -s $FS_SIZE $img
Write-Host "Done. Board files are in $data"
