# Puts the board back exactly as it was on 2026-11-29 (firmware, files, Wi-Fi settings, everything).
. "$PSScriptRoot\_common.ps1"
$full = Join-Path (Split-Path $PSScriptRoot) 'deal-board-flash.bin'
if (-not (Test-Path $full)) { throw "Can't find $full" }
$ok = Read-Host "This overwrites the whole board with the 2026-11-29 copy. Type YES to continue"
if ($ok -ne 'YES') { Write-Host 'Cancelled.'; exit }
& $python $esptool --chip esp32 write_flash 0x0 $full
