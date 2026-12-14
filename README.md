# Impex floor tool kit

The whole showroom flow, from hello to drive-off: **guest sheet** (salesperson tablets), **desk** (everyone on the lot, desk calls, finance rotation), finance manager phones and office screens, the salesperson delivery checklist, the customer TV and the sales board.

Two ways to run it:

| Version | Folder | Where it runs | Data |
|---|---|---|---|
| **Website** | `docs/` + `apps-script/` | GitHub Pages: https://akrandall91.github.io/floor-tool-kit/ | A Google Sheet, through Google Apps Script |
| ESP32 board (finance only, no guest sheet) | `data/` | The board on the store Wi-Fi (impex-board.local) | On the board |

Website setup: **[apps-script/SETUP.md](apps-script/SETUP.md)**. Edit `docs/index.html` for the website; `data/index.html` is the ESP32 copy.

---

# Deal board (Impex F&I Board)

Board: ESP32 (WROOM, 4MB), MAC 78:1c:3c:2d:57:dc. Address in the store: **http://impex-board.local**
Setup Wi-Fi network when it can't find the store Wi-Fi: **ImpexBoard-Setup**

## Day to day

| To... | Do this |
|---|---|
| Try a change | Double-click `data\index.html`. It opens as the simulator, which runs on this PC only. |
| Put changes on the board | Plug the board into USB and double-click **Deploy to board.cmd**. The rotation and inventory stay as they are, and every screen in the store reloads by itself within 2 minutes. |
| Grab the board's current files | Double-click **Pull files from board.cmd**. Your old `data\` folder is kept as `data-previous\`. |
| Undo everything | Run `restore-original.ps1` to put the whole board back to the 2026-11-29 copy. |
| Reset the rotation to `data\state.json` | Run `upload-files.ps1`. It asks you to type YES first. |

If the board isn't at impex-board.local, add its IP: `.\deploy.ps1 -Board 192.168.1.50`.
If USB keeps failing to connect, open `_common.ps1` and change `921600` to `115200`.

## Setting up the store (one time)

| Screen | Open this | Notes |
|---|---|---|
| Lobby TV | `http://impex-board.local/#tv/full` | Tap once to turn on sound. The screen stays awake. |
| Desk tablet | `http://impex-board.local/#desk` | Tap once to turn on the "manager needs the desk" alert. |
| Finance manager phones 1 to 6 | `http://impex-board.local/#manager/1` to `/6` | Write each link to that door's NFC sticker. The phone rings and buzzes when a customer lands. |
| Finance office screens 1 to 6 | `http://impex-board.local/#office/1` to `/6` | Optional monitor or tablet in each office. |
| Salespeople | `http://impex-board.local/#sales` | Delivery checklist; rings on "pull the car up". |
| Sales board | `http://impex-board.local/#board/full` | For the sales floor, not the customer TV. |

Before going live: change the PIN (it's 1234), enter the real names and office numbers in **Admin**, and paste the store's Google review link (Admin > Store settings) so the QR codes open the review page.
On the store router, reserve the board's IP (a DHCP reservation for MAC 78:1c:3c:2d:57:dc). Some phones can't open `.local` addresses, so they'll need the IP.

## What changed in version 2.1 (2026-12-08, page only)

- **Demo** (yellow button in the top bar, behind the PIN): runs a pretend store on every screen for presentations. The real board is set aside first and put back exactly when you stop. Only starts when nobody real is in line. The window that pressed Start drives it, so keep it open. Works on the hub, or on one computer by double-clicking `data\index.html` and opening the screens from the Demo page
- **Working hours** per finance manager (Admin > Finance managers > Working hours). Outside their hours a manager gets no new deals and builds up no catch-up turns. Lunch still earns catch-up turns; "Out today" no longer does. A manager can tap "I'm working today" on their phone for an extra shift
- **Add or remove** finance and desk managers in Admin. Removing a finance manager moves everyone after them up one phone link, so update the NFC stickers

## What changed in version 2 (2026-12-07, page only, firmware untouched)

- New screens built from the design mockups: desk tablet, manager phone, manager office screen, salesperson delivery checklist, customer TV and sales board
- Managers have a **Signed** button; the TV plays "Signed!" when they tap it
- Salespeople share a 15-item delivery checklist per deal (split partners can divide it); the TV shows car-prep moments (wash, gas, plates, ready) as items get checked
- Customer TV: spotlight, paged name list, while-you-wait cards, live Greensboro weather, review QR code, and moments for new customer, your turn, signed, celebration and car pull-up. Still no wait times, prices, deal type or stock numbers
- Sales board: leaderboard with streaks and climbers, just delivered, momentum, team battle, close races, 7-day chart, roster and a ticker of today's deliveries
- If the hub ever refuses a save as too big, the page trims old history lists and tries again
- Version 1 of the page is kept in `backup\index-v1.html`. To go back, copy it over `data\index.html` and deploy

## Files

- `data\` holds what lives on the board: `index.html` (the whole app), `qr.js` (draws the review QR codes), `state.json` (the rotation), `inv.csv` (inventory) and `logo.png`.
- `backup\` holds the original firmware, bootloader, partition table and file storage.
- The full 4MB copy is `..\deal-board-flash.bin`. It contains the store Wi-Fi password, so don't share it.
- `src\` is empty because only the compiled firmware was on the board. The firmware has your ARXI Home Bar features in it too, which means the source is your shared ARXI project.
