# Showroom OS

The sales-floor system built for Impex Auto Sales (this repo is still named `floor-tool-kit`, so links and installs keep working).

**An AKRD product.** Designed and built by AK Randall Digital ([akrandall.com](https://akrandall.com)).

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
4. **GitHub Pages:** in the repo's **Settings > Pages**, choose **Deploy from a branch**, branch **main**, folder **/docs**. `main` is the only live branch. The old `web-only` branch is retired: it's kept for history, but don't commit to it, because Pages never serves it.
5. **setupLink:** run `setupLink` in Apps Script and open the link it prints on your computer. It connects that computer and opens Admin.
6. **Admin:** unlock with the PIN (it starts as 1234, so change it), then enter the names, office numbers and the store's Google review link.
7. **Screens:** open each link under **Admin > Screen links** once on its own device, or write it to the NFC sticker. The device remembers the connection.

**Passwords:** every person and screen has a row in the Google Sheet's **Passwords** tab. Type one, tick the box to have one made, or use **Showroom OS > New passwords for everyone**. Blank means no password. Details are in SETUP.md, step 5.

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
| Guided tour, Showtime wall | `tour.html`, `showtime.html` |

Older links such as `#manager/2` still work: they forward to the new page.

Tap a screen once to turn on its sound.

## What's new in Showroom OS

- **The process, from the simulator** (Dec 24, 2026): the guest sheet asks what matters more (payment or vehicle) and whether the car fits their week, before the drive. The coach sets up the test drive for every guest, says to be quiet once numbers are in, and shows steps skipped before numbers. *They left* asks what question they're leaving with, and the follow-up plan starts by answering it. The visit grade and My numbers track it. The Guests tab gets five new columns at the far right.
- **Guest sheet** (`guests.html`): several guests at once, a *Next move* coach with what to say and why it works, an 11-point visit score, the visit as a road with live waits (test drive, appraisal, numbers), quick fill (type or dictate one sentence), *Hand to guest*, *Copy for DriveCentric*, and a **visit replay** when the guest leaves. Names only: phone numbers and emails are dropped.
- **My numbers** (`guests.html#numbers`): each salesperson's habits against the store, what works for their guests, and which objections beat them. Only that salesperson (behind their password) and managers (GM view > Coaching) see it.
- **Desk**: every guest card shows why they're here, the car, what they're doing and saying, heat and trend, and *On my way / Send numbers / Hold, I'm coming* buttons that ring the salesperson's tablet.
- **The gong**: every delivery rings it once on the sales board (3D gong, odometer units, leaderboard climb). Admin > Store settings picks who rings it: the salesperson, the board after 3 minutes, or finance's Deal done. *Floor screen animations* can be set to Light for slow smart TVs.
- **Salespeople and teams**: the roster starts from the list in `core.js` / `SEED_ROSTER` in `Code.gs`. Teams (A, B or none) are set and changed in Admin > Salespeople; the sales board's team battle follows them.
- **Guests tab** in the Sheet now gets one column per answer (reason, car, trade, money, decision, objections, visit score, what was missed).

### Messages and spiffs
Admin and the Desk both have **Post to the floor**. Pick Message or Spiff, write it, then choose where it shows: Sales board, Customer TV, Managers, Salespeople (tablets and phones). Spiffs get a dollar amount and always pin to the sales board. Pin any message to keep it in the board's *From management* panel. Each one lasts today, until a date, or until removed. A new board post drops in full-screen once; a new TV post slides in for 12 seconds and then rides the ticker. Customer TV posts are for customers, so keep pay and spiffs off it.

## The iPad lock and what to collect

**When a customer has the iPad** (their questions, or the numbers reveal) there is no button back to the sheet.
- Staff hold the Impex logo for 2 seconds, then type the **tablet unlock code** (Admin → Tablet unlock code; until it's set, the Admin PIN works).
- Back and reload keep the customer on their screen. For a full lock, also turn on iPad Guided Access (Settings → Accessibility → Guided Access) so they can't leave Safari.
- The customer screen tells them we never ask for their Social Security, license or card numbers there.

**Before finance** is the one list of what the salesperson collects before a customer goes in. It appears by itself once a car is picked, the trade is walked or numbers are called for, and opens when they say yes (or with **Done deal? Skip to paperwork**). It's built from the deal:
- Every deal: license, insurance, picture of the miles and of the stock tag and VIN on the car they're buying.
- Financing with us: credit app. POI and POR are only on the list when the desk asks for them. Their own bank: the approval letter or check. Co-signer: their license and insurance.
- Trade-in: pictures of the miles, the car and the VIN, title or payoff, registration and keys.
- *Can't* with *Doesn't apply* settles an item. The other reasons keep it on the missing list.
- Finance still collects the money: down payment or certified funds.

The desk card shows how much is in. **Send to finance** turns green when everything is in; until then the desk picks *finish first* or *Send anyway*, which is logged and shows finance what is still coming. The rules are `rqAuto` in `docs/js/requests.js`.

**At the desk**, pick the delivery (now includes **Ship out of state**) and tick **Done deal**, **Lives out of state** or **Their own bank**. Picking a guest fills these in from the guest sheet and proposal.

**Ship out of state** adds a "Shipping it" list and drops the at-delivery steps:
- Finance: deal docs sent to sign, signed docs back, funding received, title work to their state's DMV.
- Sales: condition photos, transport booked, picked up by the transporter, customer confirmed it arrived.

**Finance's office screen** can tick its own items (dashed yellow) and pick the lender's stips: pay stubs, proof of residence, references, bank statements, phone bill. Each stip lands on the salesperson's phone marked "Lender asked".

## The look

- `docs/css/glass.css` is the glass skin. It loads after `app.css` and only changes how things look. Take its line out of a page to see the old look.
- `docs/js/moments.js` draws the big moments (yes, signed, gong time, the gong, drive-off) for the TV, the sales board and the phones: the customer's card, their kind of car drawn in light, and one line of light.
- `docs/js/icons.js` swaps the emojis in the pages for one set of line icons.
- TVs get painted glass, no live blur. **Admin > Floor screen animations > Lite** keeps a slower TV simple.

## What the desk asks for

On any guest's desk card (or a customer in finance), **Ask for something** lets the manager pick papers (POI, POR, license, insurance...), trade items (miles, pictures, VIN, title or payoff) and items on the car they're buying (miles, pictures, stock tag), or type their own. The salesperson's guest sheet and deliveries phone show it as a short list with *Got it* and *Can't* (with a reason).
- An odometer ask needs the miles typed in. The desk sees them, next to the listed miles when the car is 100+ off. The trade's miles also fill in the guest sheet.
- Pictures and papers go on the DriveCentric profile, never in Showroom OS. Only the tick and the miles are kept.
- Shared items (POI, POR, license, insurance, title, keys) are the same ticks as the delivery checklist. The list follows the customer to finance and delivery, and into *Copy for DriveCentric*. Code: `docs/js/requests.js`.

## Cars on the lot, from DriveCentric

In the dialer, open **🚗 Car intelligence**, tap **Refresh inventory**, then **Send to Showroom OS** (the guest sheet has to be open). The guest sheet stores the list in the Google Sheet, so every screen gets it, and writes a readable copy to the **Cars** tab.

- On a guest's card, **In stock that fits** shows up to four cars that match their must-haves (AWD, 3rd row, good on gas, towing, low miles), what they typed, and their budget. **This one** puts that stock number on the guest.
- Stock numbers misread from a proposal photo (1CTS565) snap to the real one (1CT5565).
- Needs the new Code.gs (Deploy > Manage deployments > Edit > New version).

## From DriveCentric (DC Dialer)

The DC Dialer bookmark (repo `dc-dialer`, v32+) has a 🧾 button that reads the customer card open in DriveCentric and hands the guest sheet a packet: first and last name, how they came in, car, stock #, trade and one line on why they're coming. Never a phone number or email. DriveCentric stays the record.

- **They're here**: the dialer opens `guests.html` in another tab and the New guest form fills in. The salesperson checks it and taps *Start the visit*.
- **Expected**: an appointment goes on the **Expected** list: a 🕒 chip on that salesperson's guest sheet and an *Expected today* line on the Desk. When they arrive: tap the chip, then *They're here*. *Didn't show* takes them off. Expected guests clear themselves 12 hours after they arrive or no-show, or 36 hours after the appointment time.
- **Paste**: the dialer also copies the packet (text starting `FTK1:`). *📋 Paste from DriveCentric* on the New guest form, or pasting into either Quick fill box, fills it in. Works on a tablet too.
- **Back to DriveCentric**: *Copy for DriveCentric* on the guest sheet, then the dialer's *Log guest sheet visit to Note* puts it in the customer's Note box.

- **Payment explorer** (`docs/js/paycalc.js`): on the guest's side, in the tablet's Budget card and on the phone page's Budget step, *💡 See how payments work* opens sliders for price (with tax and fees), money down, trade-in value and what's still owed on it, a term picker that shows the payment for 36 to 84 months as bars, credit bands that set an example APR, and an APR slider. It shows the estimated payment, what's being financed, and plain-language tips: what each $1,000 down saves, what a longer term saves per month and costs in interest, and negative equity. *This payment feels comfortable* fills in their monthly range and money down. On the tablet it also leaves a note for the salesperson with the whole scenario. The example rates are in `PCRATE` at the top of the file: set them to what the store's lenders are doing. Everything is labeled an estimate, not an offer. Under the payment, *Your next step* asks how they're paying (Finance with Impex, their own bank or credit union, or cash). Finance shows a green *See your real rate* button for the store's credit application link (set in Admin), which marks the application as started. Their own bank asks whether they're approved and at what rate, shows that payment, and offers *See if we can beat it*. Cash points them to the out-the-door price. On the tablet those answers go on the sheet (`pay`, `capp`, and new `olok`/`olrate` fields), and the coach gives the salesperson the matching line. The phone page saves `pay` and `capp`; the bank approval stays on the phone until the Apps Script allows those fields.
- **Pencils** (dialer v34+): proposals load by themselves for anyone sent with 🧾 that day. Every change is kept on the guest (`g.pv`): *First pencil*, *Pencil 2*… per car, and another car starts its own run. When numbers are in and not shown yet, a green **💲 Numbers are in** button appears at the top of that guest and a 💲 on their chip. With more than one car, the guest flips between cars on the tablet. The desk card and *Copy for DriveCentric* show the newest pencil for each car, plus a short line for each earlier pencil.
- **Scanned proposals** (dialer v35+): when the pencil is a photo or PDF on the DriveCentric profile, the dialer sends the file. Or the salesperson taps **📷 Scan a proposal** and takes a picture or picks a file. `docs/js/scan.js` reads it on the device: PDF text with PDF.js; photos and picture-only PDFs with Tesseract OCR, after shadows are flattened and table lines removed. `docs/js/pp-parse.js` turns the text into lines and payment options. A scanned pencil can't reach the customer until someone checks it: a yellow *Numbers are in · Check* button opens the file next to the lines it read, editable, then *Looks right · show them*. The file itself stays on that device (IndexedDB, two days). Only the numbers and the scanned text go into the board. The libraries are in `docs/vendor/` (about 16 MB, loaded only the first time a file is scanned).
- **How Impex proposals are built** (`ppDeal`, `ppIssues` in `docs/js/pp-parse.js`): a straight purchase is selling price (plus add-ons), then sales sub total, then registration, state taxes, doc fee and temp tag, then final price. A trade adds the trade allowance (what we give for it, taken off) and the trade payoff (added) before the sub total; the trade vehicle and its value come from the Trade Information block. Out of state means the customer's address isn't in NC: no state taxes and no tag or registration, because they handle those at home. The check screen shows the deal type and checks the math: the lines above the sub total must equal the sub total, and the sub total plus fees must equal the final price. It also lists anything missing for that kind of deal. On the tablet the guest sees the final price, *Includes your trade* or *Tax and tag are handled in your home state*, and a *See the breakdown* section grouped as car, trade (with what's still owed or their equity), sub total, fees and taxes.
- **Proposal reveal** (dialer v33+): the dialer reads the proposal open in DriveCentric and sends it to that guest (matched by name; held in `S.pp` until they arrive). Each change in DriveCentric becomes a new version. The tablet shows a *Numbers from DriveCentric* card; *Show them the numbers* hands the guest a quiet reveal (breakdown, out the door, payment options). They tap one and *This one*: a celebration on the tablet (confetti, check, their payment), the visit's *Said yes* step, and a call to the desk to get finance ready. Or they tap *None of these work yet* and say what's off (lower payment, less down, more for trade, price, rate, term, need to think, talk to someone, the car), with a payment or down that works and their own words. That calls the desk for a T.O., shows *not yet: $375/mo · more for trade* on the desk card, adds the objections to the sheet, and gives the salesperson the talk track. When the desk changes the numbers in DriveCentric, the next version opens with *We went back to work for you*. Code: `docs/js/proposal.js`.

The code is `docs/js/expected.js` (packet reading, the Expected list, the desk line) and the guest sheet handlers in `docs/js/pages/guests.js`. No Apps Script change: expected guests live in the board as `S.ex`.

## How guests came in

Every guest is a **Fresh up**, **Internet lead**, **Phone up** or **Be-back**. A be-back also records how they *first* came in (fresh up, internet lead or phone up). The source rides along to the deal, so the sales board's **How we sold** tab, the gong, the GM view and the Deliveries/Guests tabs in the Sheet all show how each car was sold. The desk can pick it on the send form for deals that didn't start on the guest sheet.

## The customer's phone and the credit application

- **Their phone** (`hi.html`): every guest gets a private QR on the tablet. On their own phone they tap what they're looking for, **grade their own trade** (outside, inside, tires, lights, accidents, smoke/pets, keys, what they think it's worth) and can open the credit application. Answers fill in only what the salesperson hasn't, and show on the tablet and desk card. The code works only for that visit, only while they're on the lot (8 hours at most), and phone numbers and emails are stripped out. Needs the updated `Code.gs` (its `me` action) published as a new version.
- **Credit application**: paste the store's application link in Admin > Store settings. The guest sheet then shows its QR, an *Open on this iPad* button and Started / Finished / Not today.

## Demo: Guided tour and Showtime

Open **Demo** (`demo.html`, behind the manager password). Both modes run on a pretend copy of the board; the real board is set aside and put back exactly when you stop.

- **Guided tour** (`tour.html`): follows one customer, Maria Lopez, from hello to drive-off across 26 steps in 6 chapters (including posting a spiff to the floor) (Hello, The desk, Finance, Delivery, Learning, Running it). Each step opens the real screen in a device frame (tablet, phone, laptop, TV), taps it the way the team would, spotlights what matters, and explains what it does and why. Back, Next, chapters, Play (auto), Quick pace and Read aloud. Every step's board changes are scripted, so Back and chapter jumps rebuild the same story exactly. Arrow keys and the space bar work too.
- **Showtime** (`showtime.html`): the whole floor on one screen (sales board, customer TV, finance phone, deliveries, salesperson tablet, desk and GM view), all live, with a busy pretend store running. Click any screen to bring it forward. The older way, separate windows and devices, is still on the Demo page.

## Making changes

- **Where things are:** each screen has its own page in `docs/` and its own script in `docs/js/pages/`. `docs/js/core.js` holds saving, live updates and start-up; `docs/js/deals.js` holds the rotation and checklist rules; `docs/css/app.css` is the look of every page.
- **The processes:** the visit steps, the visit score and the delivery checklist are defined once, in `docs/js/process.js`. Every item has a permanent id, and guests, deals, monthly numbers and the Sheet's Events tab are all saved by id, never by position. To change a label or the order, edit that file. Never change or reuse an id that has shipped. Add new items with new ids.
- **Screens:** open `docs/index.html` on your computer. Without a setup link it runs in practice mode, which stays in that browser and never touches the real board. Once a change is on `main`, GitHub Pages publishes it and connected screens reload by themselves when nobody is typing.
- **Back end:** paste the new `Code.gs` into Apps Script, then use **Deploy > Manage deployments > Edit > New version**. The address stays the same, so no screen needs a new link.
- **Inventory:** load a CSV export or pull from the dealer website in **Admin > Inventory**.
