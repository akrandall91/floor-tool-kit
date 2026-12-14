# Puts your edited page on the deal board without losing the live rotation.
#   1. Grabs the board's current rotation and inventory (over Wi-Fi, or USB if Wi-Fi isn't reachable)
#   2. Packs them with your files from .\data (index.html, logo.png, anything else you add)
#   3. Stamps a new build number, so every screen in the store reloads by itself within 2 minutes
#   4. Writes it to the board over USB and waits for the board to come back
# Usage:  .\deploy.ps1            (board at impex-board.local)
#         .\deploy.ps1 -Board 192.168.1.50
param([string]$Board = 'impex-board.local', [switch]$Yes, [switch]$UseDataState)
. "$PSScriptRoot\_common.ps1"
Need-Mklittlefs
$utf8 = New-Object System.Text.UTF8Encoding $false
$build = Join-Path $PSScriptRoot 'build'
$stage = Join-Path $build 'fs'
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force $stage | Out-Null

if (-not $Yes) {
  Write-Host "Deploying takes about a minute. Deals sent during that minute may not be saved."
  if ((Read-Host "Is the floor quiet right now? Type Y to go") -ne 'Y') { Write-Host 'Cancelled.'; exit }
}

# 1. live rotation and inventory
$state = $null; $inv = $null
try {
  $r = Invoke-WebRequest "http://$Board/api/state" -UseBasicParsing -TimeoutSec 6
  $t = [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()).Trim()   # the board sends UTF-8; PowerShell would guess wrong
  $m = [regex]::Match($t, '^\{\s*"v"\s*:\s*(\d+)\s*,\s*"s"\s*:')
  if ($m.Success -and $t.EndsWith('}')) {
    $s = $t.Substring($m.Length, $t.Length - $m.Length - 1).Trim()
    if ($s -ne 'null') { $state = $m.Groups[1].Value + "`n" + $s }
  }
  try { $ir = Invoke-WebRequest "http://$Board/inventory.csv" -UseBasicParsing -TimeoutSec 10; $inv = [Text.Encoding]::UTF8.GetString($ir.RawContentStream.ToArray()) } catch {}
  if ($state) { Write-Host "Got the live rotation from $Board over Wi-Fi." }
} catch { Write-Host "Couldn't reach $Board over Wi-Fi. Reading the board over USB instead (about 30 seconds)..." }

if (-not $state -and -not $UseDataState) {
  $img = Join-Path $build 'live.bin'; $live = Join-Path $build 'live'
  & $python $esptool --baud $BAUD read_flash $FS_OFFSET $FS_SIZE $img
  if ($LASTEXITCODE -ne 0) { throw "Couldn't read the board over USB. Is it plugged in?" }
  # some mklittlefs builds want to create the folder themselves, others need it to exist: try both
  if (Test-Path $live) { Remove-Item $live -Recurse -Force }
  & $mklfs -u $live -b 4096 -p 256 -s $FS_SIZE $img | Out-Null
  if (-not (Test-Path (Join-Path $live 'state.json'))) {
    if (Test-Path $live) { Remove-Item $live -Recurse -Force }
    New-Item -ItemType Directory -Force $live | Out-Null
    & $mklfs -u $live -b 4096 -p 256 -s $FS_SIZE $img | Out-Null
  }
  $sf = Join-Path $live 'state.json'; $if = Join-Path $live 'inv.csv'
  if (Test-Path $sf) { $state = [IO.File]::ReadAllText($sf) }
  if (Test-Path $if) { $inv = [IO.File]::ReadAllText($if) }
  if ($state) { Write-Host 'Got the live rotation over USB.' }
}

# keep a copy of the board's rotation from before this deploy
if ($state) { $bk = Join-Path $build ('state-before-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.json'); [IO.File]::WriteAllText($bk, $state, $utf8) }

# 2. your files + live data
Get-ChildItem (Join-Path $PSScriptRoot 'data') -File | Where-Object { $_.Name -notin @('state.json', 'inv.csv') } |
  ForEach-Object { Copy-Item $_.FullName $stage }
if ($UseDataState) {
  Write-Host 'Using data\state.json for the rotation, as asked.' -ForegroundColor Yellow
  Copy-Item (Join-Path $PSScriptRoot 'data\state.json') $stage
} elseif ($state) { [IO.File]::WriteAllText((Join-Path $stage 'state.json'), $state, $utf8) }
else {
  # never fall back quietly: an old rotation would wipe out names, settings and open deals
  throw "Couldn't read the board's current rotation, so nothing was written. Check the USB cable and try again."
}
if ($inv) { [IO.File]::WriteAllText((Join-Path $stage 'inv.csv'), $inv, $utf8) }
else { Copy-Item (Join-Path $PSScriptRoot 'data\inv.csv') $stage }

# 3. build stamp
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$ix = Join-Path $stage 'index.html'
$html = [IO.File]::ReadAllText($ix)
$html = [regex]::Replace($html, '<meta name="build" content="[^"]*">', "<meta name=`"build`" content=`"$stamp`">")
[IO.File]::WriteAllText($ix, $html, $utf8)

# 4. pack and write
$out = Join-Path $build 'littlefs.bin'
& $mklfs -c $stage -b 4096 -p 256 -s $FS_SIZE $out | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Packing the files failed.' }
& $python $esptool --chip esp32 --baud $BAUD write_flash $FS_OFFSET $out
if ($LASTEXITCODE -ne 0) { throw "Writing to the board failed. Nothing was changed if it failed before 'Writing at'. Try again, or hold BOOT while it connects." }

Write-Host 'Waiting for the board to come back on Wi-Fi...'
for ($k = 0; $k -lt 30; $k++) {
  Start-Sleep 2
  try { Invoke-WebRequest "http://$Board/api/v" -UseBasicParsing -TimeoutSec 2 | Out-Null
    Write-Host "Done. Build $stamp is live. Screens in the store reload by themselves within 2 minutes." -ForegroundColor Green; exit } catch {}
}
Write-Host "Written to the board (build $stamp), but $Board isn't answering on Wi-Fi yet. Give it a minute, then open http://$Board" -ForegroundColor Yellow
