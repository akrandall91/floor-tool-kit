# Shared paths for the deal board scripts. Uses the tools that come with PlatformIO.
$ErrorActionPreference = 'Stop'
$pio      = Join-Path $env:USERPROFILE '.platformio'
$python   = Join-Path $pio 'penv\Scripts\python.exe'
$esptool  = Join-Path $pio 'packages\tool-esptoolpy\esptool.py'
$mklfs    = Join-Path $pio 'packages\tool-mklittlefs\mklittlefs.exe'
$FS_OFFSET = '0x210000'
$FS_SIZE   = '0x1E0000'
$BAUD      = 921600   # fast USB; if a script fails to connect, change this to 115200
function Need-Mklittlefs {
  if (-not (Test-Path $mklfs)) {
    Write-Host "mklittlefs is missing. Installing it through PlatformIO..."
    & (Join-Path $pio 'penv\Scripts\pio.exe') pkg install -g -t platformio/tool-mklittlefs
    if (-not (Test-Path $mklfs)) { throw "Could not find $mklfs" }
  }
}
