# Impex floor tool kit

The whole showroom flow, from hello to drive-off: **guest sheet** (salesperson tablets), **desk** (everyone on the lot, desk calls, finance rotation), finance manager phones and office screens, the salesperson delivery checklist, the customer TV and the sales board.

| Part | Where it is | Where it runs |
|---|---|---|
| Screens | `docs/` | GitHub Pages: https://akrandall91.github.io/floor-tool-kit/ |
| Back end | `apps-script/Code.gs` | Google Apps Script, attached to a Google Sheet that holds all the data |

`archive/` holds retired files. Nothing on the website uses them.

## Setup (one time)

The detailed guide is **[apps-script/SETUP.md](apps-script/SETUP.md)**. In short:

1. **Script:** create a Google Sheet, open **Extensions > Apps Script**, and paste in `apps-script/Code.gs`.
2. **makeKey:** run `makeKey` once from the function menu. It creates the long key every screen uses to connect. Running it again disconnects every screen.
3. **Deploy:** click **Deploy > New deployment > Web app**. Set *Execute as* to **Me** and *Who has access* to **Anyone**.
4. **GitHub Pages:** in the repo's **Settings > Pages**, choose **Deploy from a branch**, branch **main**, folder **/docs**.
5. **setupLink:** run `setupLink` in Apps Script and open the link it prints on your computer. It connects that computer and opens Admin.
6. **Admin:** unlock with the PIN (it starts as 1234, so change it), then enter the names, office numbers and the store's Google review link.
7. **Screens:** open each link under **Admin > Screen links** once on its own device, or write it to the NFC sticker. The device remembers the connection.

**Passwords:** every person and screen has a row in the Google Sheet's **Passwords** tab. Type one, tick the box to have one made, or use **Floor tool kit > New passwords for everyone**. Blank means no password. Details are in SETUP.md, step 5.

Setup links contain the key, so keep them inside the store.

## Screens

| Screen | Address ends in |
|---|---|
| Pick your screen (links to all of them) | `index.html` |
| GM view (the whole floor, what's stuck, the day's numbers) | `gm.html` |
| Desk | `desk.html` |
| Guest sheet and deliveries (salespeople) | `guests.html`, `sales.html` |
| Finance manager phones | `manager.html#1`, `manager.html#2`, ... |
| Finance office screens | `office.html#1`, `office.html#2`, ... |
| Customer TV | `tv.html#full` |
| Sales board | `board.html#full` |
| Fairness, Admin, Demo | `fairness.html`, `admin.html`, `demo.html` |

Older links such as `#manager/2` still work: they forward to the new page.

Tap a screen once to turn on its sound.

## Making changes

- **Where things are:** each screen has its own page in `docs/` and its own script in `docs/js/pages/`. `docs/js/core.js` holds saving, live updates and start-up; `docs/js/deals.js` holds the rotation and checklist rules; `docs/css/app.css` is the look of every page.
- **Screens:** open `docs/index.html` on your computer. Without a setup link it runs in practice mode, which stays in that browser and never touches the real board. Once a change is on `main`, GitHub Pages publishes it and connected screens reload by themselves when nobody is typing.
- **Back end:** paste the new `Code.gs` into Apps Script, then use **Deploy > Manage deployments > Edit > New version**. The address stays the same, so no screen needs a new link.
- **Inventory:** load a CSV export or pull from the dealer website in **Admin > Inventory**.
