# Website version: one-time setup

The screens run from GitHub Pages (`docs/`). The data lives in a Google Sheet that you own, reached through a Google Apps Script.

## 1. The Google Sheet and script

1. Create a new Google Sheet named **Impex Showroom OS**.
2. In the Sheet, click **Extensions > Apps Script**.
3. Delete what's in `Code.gs` and paste in this folder's `Code.gs`. Use the copy with your roster filled in if you have it. That copy stays in your Google account, not on GitHub.
4. Save. Pick **makeKey** in the function menu and click **Run**. Approve the permissions; it's your own script.

## 2. Publish the script

1. Click **Deploy > New deployment**, then the gear icon and **Web app**.
2. Set **Execute as** to *Me* and **Who has access** to *Anyone*. The screens don't sign in to Google; the long key from makeKey is what keeps strangers out.
3. Click **Deploy** and copy the **Web app URL**. It ends in **/exec**.
4. Paste it between the quotes on the `EXEC_URL` line near the top of `Code.gs` and save. (Google's editor otherwise hands setupLink the **/dev** test address, which only works for you inside Google, so every screen would sit on "Reconnecting".)
5. Run **setupLink** from the function menu and open the link it prints on your computer.

After you change `Code.gs`, use **Deploy > Manage deployments > Edit > New version**. That keeps the same address, so no screen needs a new link.

## 3. Turn on the website

On GitHub, go to the repo's **Settings > Pages** and set Source to **Deploy from a branch**, branch **main**, folder **/docs**. The site is then at https://akrandall91.github.io/floor-tool-kit/

GitHub Pages from a **private** repo needs a paid GitHub plan (Pro or Team). On the free plan the repo has to be public. The page itself holds no names, keys or customer data, so that's OK. Those stay in the Sheet and in each device's setup link.

## 4. Connect every screen

Open the setup link. It goes to the **Admin** page; unlock it with the PIN (it starts as 1234, so change it). Under **Screen links**, each link already carries the connection. Open each one once on its device, or write it to the NFC sticker. After that the device remembers it.

## 5. Passwords (optional)

Everything is on the **Passwords** tab of the Google Sheet. It lists every screen and every person, and fills in names from Admin by itself.

| To... | Do this |
|---|---|
| Set or change one password | Type it in column B |
| Get a new one made for you | Tick the box in column C (works in the Sheets phone app too) |
| Change everyone's at once | **Showroom OS > New passwords for everyone** in the menu bar, or paste a list into column B |
| Give one to people who have none | **Showroom OS > Passwords for people who have none** |
| Remove a password | Clear the cell in column B |

- A person's password opens their own screens: finance managers get their phone and office screen, salespeople get Guests and Deliveries, and desk managers get the desk.
- Someone without their own uses the **shared** password for that screen. If that's blank too, they get in without one.
- The desk is one shared screen: as soon as the shared password or any desk manager has one, it asks for one.
- Each device asks once and then remembers. After a change, devices using the old password are asked again within seconds.
- *GM view* always asks. If its row is blank it uses the Fairness, Admin and Demo password, or the PIN.
- *Fairness, Admin and Demo* share one password and ask again after 15 minutes. If that row is blank, they use the PIN from Admin.
- Change names in Admin, not here. Renaming someone in Admin keeps their password. When someone leaves, delete their row.
- Anyone who can open the Sheet can read the passwords, so share it only with managers. Passwords keep people out of the screens; the setup links are still what connects a device, so keep those private too.

## 6. DC Dialer memory (optional)

1. In Apps Script, tap **+ > Script**, name it **Dialer**, and paste in `Dialer.gs`.
2. In `Code.gs`, add this as the first line inside `function handle_(p) {` (skip it if it's already there):
   `if (String(p.a || '').indexOf('dial/') === 0) return dial_(p);`
3. Save, then **Deploy > Manage deployments > Edit > New version > Deploy**.
4. Run **makeDialerCode**. Copy the line that starts with `DCD1.` into the dialer: Settings > Memory, then **Sync now**.

The code opens the Dial tabs only. Keep it private, and run makeDialerCode again to replace it.

## What you get in the Sheet

- **Guests**: one row per guest visit once they go to finance or leave (salesperson, how they came in, what they're here for, temperature, furthest step, why they left, minutes on the lot, desk calls, notes).
- **Deliveries**: one row per customer as finance finishes them (day, time, customer, finance manager, cash or finance, minutes with finance, salesperson, split, vehicle, team). Ready for the weekly spreadsheet and month-end.
- **Events**: one row for everything that happens on the floor, in time order: each visit step, desk call and answer, wait, deal sent, called in, signed, done or lost, each delivery checklist item, the car pulled up and the drive-off. Rows are only ever added. Each row keeps the item's id (column E) next to its name, so the history stays right even after a step or checklist item is renamed. Pretend customers from the demo never show up here.
- **Inventory**: the vehicle list (CSV upload in Admin, or *Pull from the website* using the Algolia settings).
- **Passwords**: one per person and per screen, see step 5.
- **Board**: the live board. Don't edit it by hand.

Optional: in Apps Script, go to **Triggers > Add trigger > refreshInventory**, time-driven, every hour.

## How the floor flows

1. **Salesperson tablet, Guests tab**: tap *New guest*, enter first and last name only, how they came in, what they're here for and a temperature. The guest appears on the desk at once.
2. Tap steps as they happen. *Trade walk*, *Numbers* and *Manager T.O.* call the desk; the salesperson's tablet chimes when a manager taps *On my way*. Notes ("what are they saying?") show on the desk tile.
3. *Said yes* puts a green *Send to finance* button on the desk tile. It fills the desk form with the name and salesperson. Pick cash or finance, send, and the finance rotation takes over.
4. When the guest leaves without buying, *They left* asks why. Every finished guest has *Copy* for pasting into DriveCentric. Nothing is sent to DriveCentric on its own.
5. When finance taps *Deal done*, the customer moves to **Delivery** on the desk and the GM view until someone taps *Drove off*.
6. If the desk undoes or removes a deal, the guest goes back on the lot. Nobody drops off the board.
7. The **GM view** shows everyone in the building at their step, and lists anything stuck: unanswered desk calls, long waits (the limit is in Admin), a signed deal with no car ready, a car nobody is pulling up.
8. The **Deliveries** tab is the delivery checklist, as before, with a badge when one of your customers is in finance.

## Load

Desk, finance phones and TVs check for changes every 3 seconds; other screens every 6; salespeople with nobody in finance every 12, and sleeping devices not at all. Checks hit Google's cache, not the Sheet. Saves are locked one at a time, and a screen whose save collides redoes its taps on top of the newer board.
