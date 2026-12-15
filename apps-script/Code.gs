/**
 * Impex floor tool kit: the website version's back end.
 * An AKRD product: designed and built by AK Randall Digital (akrandall.com).
 *
 * The screens on GitHub Pages read and write the board through this script.
 * Everything is stored in the Google Sheet this script is attached to:
 *   Board       - the live board (one cell per 45,000 characters, don't edit by hand)
 *   Inventory   - the vehicle list as CSV text (from a CSV upload or the website pull)
 *   Deliveries  - one row per finished customer, added automatically, for reports
 *   Passwords   - one password per person and per screen. Type them in column B, or tick column C for a new one
 *   Guests      - one row per guest visit (fresh up, internet lead, phone up, be-back) once they go to finance or leave
 *
 * Setup (once): see apps-script/SETUP.md.
 */

// A long random password the screens send with every request. Set it in
// Project Settings > Script properties as BOARD_KEY (preferred), or here.
const FALLBACK_KEY = '';

// Salespeople to start with when the Sheet is empty: [name, units this month].
// Keep real names here (in your Google account), not in the public page.
const SEED_ROSTER = [["Quintinn Phillips",12.5],["Rick Lanier",11],["Geoffrey Taylor",11],["Rouhi Alameddine",10.5],["Kimi Eichel",10.5],["Gaige Hawotte",9],["Gus Fuentes",8.5],["Preston McKinnon",8.5],["Casey Smith",8.5],["Nour Ibrahim",7],["Juan Suarez",7],["Trey Clark",7],["Shaun Ball",6.5],["Erika Amador",6.5],["Andrew Randall",6],["Ruben Garcia",6],["Bryan Gomez",6],["Cristhian Serna",5.5],["Brandon Helms",5],["Joshua Parrish",5],["Jacob Nigh",5],["Javan Waden",5],["Samuel Batts",4.5],["Jose Jimenez",4],["Kelvin Alexander",4],["Michael Allen",4],["Ali Hamze",3],["Shafan Asif",2],["Christian Burke",2]];

const CHUNK = 45000;          // characters per cell (Sheets allows 50,000)
const MAX_STATE = 450000;     // refuse saves bigger than this (the page then trims history)

function doGet(e) { return handle_(e && e.parameter || {}); }
function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) {}
  return handle_(b);
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
const props_ = () => PropertiesService.getScriptProperties();
const cache_ = () => CacheService.getScriptCache();

function handle_(p) {
  if (p.a === 'me') { try { return me_(p, Date.now()); } catch (err) { console.error(err); return out_({ status: 500 }); } }
  const key = props_().getProperty('BOARD_KEY') || FALLBACK_KEY;
  if (!key || p.k !== key) return out_({ status: 403 });
  const now = Date.now();
  try {
    switch (p.a) {
      case 'v':
        return out_({ status: 200, v: getV_(), inv: +(props_().getProperty('invV') || 0), pw: pwRev_(), now: now });
      case 'gate':
        return gate_(p);
      case 'state':
        if (p.s !== undefined) return save_(p, now);
        {
          const st = readState_();
          const o = { status: 200, v: st.v, s: st.s, now: now };
          if (!st.s || !(st.s.sp || []).length) o.seed = SEED_ROSTER;
          return out_(o);
        }
      case 'inv':
        return out_({ status: 200, csv: readBig_('Inventory') });
      case 'invstatus':
        return out_(Object.assign({ status: 200 }, invMeta_(false)));
      case 'inventory':
        if (!pinOk_(p.pin)) return out_({ status: 401 });
        writeInv_(String(p.csv || ''), 'upload');
        return out_({ status: 200 });
      case 'inventory/refresh':
        if (!pinOk_(p.pin)) return out_({ status: 401 });
        pullWebsite_();
        return out_({ status: 200 });
      case 'inventory/settings':
        if (!pinOk_(p.pin)) return out_({ status: 401 });
        if (p.app != null) props_().setProperty('algApp', String(p.app).trim());
        if (p.idx != null) props_().setProperty('algIdx', String(p.idx).trim());
        if (p.key) props_().setProperty('algKey', String(p.key).trim());
        pullWebsite_();
        return out_({ status: 200 });
    }
    return out_({ status: 404 });
  } catch (err) {
    console.error(err);
    return out_({ status: 500, err: String(err) });
  }
}

/* ---------- the customer's own phone (hi.html) ----------
   No board key here. A guest's private code (made by the tablet, shown as a QR) opens only that guest,
   only while they're on the lot and for 8 hours at most, and can only fill in their own answers.
   Names only: phone numbers and emails are stripped out of anything typed. */
const ME_ALLOW = ['here', 'ymm', 'must', 'use', 'tf', 'hastrade', 'tymm', 'tmi', 'owe', 'twant', 'tg', 'pay', 'mor', 'down', 'who', 'capp'];
const meScrub_ = t => String(t == null ? '' : t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '').replace(/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, '').trim().slice(0, 160);
function meGuest_(s, t, now) {
  return s && Object.keys(s.g || {}).map(k => s.g[k]).find(g => g.mt === t && g.st === 'lot' && now - (g.at || 0) < 8 * 3600000);
}
function meMerge_(g, ans, now) {
  const c = {};
  ME_ALLOW.forEach(k => {
    let v = ans && ans[k];
    if (v == null) return;
    if (k === 'tg' && typeof v === 'object' && !Array.isArray(v)) {
      const o = {};
      ['ext', 'int', 'tires'].forEach(x => { const n = +v[x]; if (n >= 1 && n <= 5) o[x] = Math.round(n); });
      ['lights', 'acc', 'smoke', 'keys', 'note'].forEach(x => { if (v[x]) o[x] = meScrub_(v[x]).slice(0, x === 'note' ? 160 : 30); });
      o.by = 'guest'; o.at = now; v = o;
    } else if (Array.isArray(v)) v = v.slice(0, 10).map(x => meScrub_(x).slice(0, 40)).filter(Boolean);
    else if (typeof v === 'object') return;
    else v = meScrub_(v);
    if (k === 'who' && v === 'Just me') v = 'Just them';
    if ((Array.isArray(v) && v.length) || (typeof v === 'string' && v) || (typeof v === 'object' && !Array.isArray(v))) c[k] = v;
  });
  g.f = g.f || {};
  Object.keys(c).forEach(k => { const cur = g.f[k]; if (k === 'tg' || cur == null || cur === '' || (Array.isArray(cur) && !cur.length)) g.f[k] = c[k]; });
  if (c.capp === 'Yes') g.f.capp = 'Yes';
  g.cf = c; g.cfAt = now; g.up = now;
}
function me_(p, now) {
  const t = String(p.t || '');
  if (!/^[a-z0-9]{12,40}$/.test(t)) return out_({ status: 404 });
  const c = cache_(), rk = 'me:' + t, n = +(c.get(rk) || 0);
  if (n > 80) return out_({ status: 429 });
  c.put(rk, String(n + 1), 3600);
  if (p.ans === undefined) {
    const st = readState_(), g = meGuest_(st.s, t, now);
    if (!g) return out_({ status: 404 });
    const f = {}; ME_ALLOW.forEach(k => { if (g.f && g.f[k] != null) f[k] = g.f[k]; });
    return out_({ status: 200, g: { fn: g.fn || '', sp: String(g.sp || '').split(' ')[0], f: f }, capUrl: (st.s && st.s.capUrl) || '' });
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return out_({ status: 503 });
  try {
    const st = readState_(), s = st.s, g = meGuest_(s, t, now);
    if (!g) return out_({ status: 404 });
    meMerge_(g, p.ans, now);
    const txt = JSON.stringify(s);
    if (txt.length > MAX_STATE) return out_({ status: 413 });
    writeBig_('Board', txt);
    const nv = +(props_().getProperty('v') || 0) + 1;
    props_().setProperty('v', String(nv));
    if (txt.length < 95000) c.putAll({ v: String(nv), s: txt }, 21600); else { c.put('v', String(nv), 21600); c.remove('s'); }
    return out_({ status: 200 });
  } finally { lock.releaseLock(); }
}

/* ---------- the board ---------- */

function getV_() {
  const c = cache_().get('v');
  if (c != null) return +c;
  return +(props_().getProperty('v') || 0);
}

function readState_() {
  const v = getV_();
  let txt = cache_().get('s');
  if (txt == null) txt = readBig_('Board');
  let s = null;
  if (txt) { try { s = JSON.parse(txt); } catch (e) { s = null; } }
  return { v: v, s: s };
}

function save_(p, now) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return out_({ status: 503 });
  try {
    const v = +(props_().getProperty('v') || 0);
    if (+p.base !== v) {
      // someone else saved first: send the current board back so this screen can redo its taps on top of it
      const st = readState_();
      return out_({ status: 409, v: v, s: st.s, now: now });
    }
    const prev = readState_().s;
    const txt = JSON.stringify(p.s);
    if (txt.length > MAX_STATE) return out_({ status: 413 });
    writeBig_('Board', txt);
    const nv = v + 1;
    props_().setProperty('v', String(nv));
    const c = cache_();
    if (txt.length < 95000) c.putAll({ v: String(nv), s: txt }, 21600);
    else { c.put('v', String(nv), 21600); c.remove('s'); }
    const demo = p.s.demo || (prev && prev.demo);   // pretend customers never reach the reports
    if (!demo) try { logDeliveries_(p.s); } catch (e) { console.error(e); }
    if (!demo) try { logGuests_(prev, p.s); } catch (e) { console.error(e); }
    try { pwPeople_(prev, p.s); } catch (e) { console.error(e); }
    return out_({ status: 200, v: nv, now: now });
  } finally {
    lock.releaseLock();
  }
}

function pinOk_(pin) {
  const s = readState_().s;
  return !!s && String(pin || '') === String(s.pin || '');
}

/* ---------- passwords (the Passwords tab) ---------- */

// Columns: A name, B password, C tick for a new one, D what it opens, E key (hidden; how the script finds a row).
const PW_HEAD = ['Name', 'Password', 'Tick for a new one', 'Opens', 'Key'];
const PW_SCREENS = [
  ['Desk (shared)', 'Desk page. Blank = no shared password', 'screen:desk'],
  ['Salespeople (shared)', 'Guests and Deliveries, for anyone without their own below', 'screen:guests'],
  ['Finance phones (shared)', 'Finance phones, for anyone without their own below', 'screen:manager'],
  ['Finance office screens (shared)', 'Office screens, for anyone without their own below', 'screen:office'],
  ['Customer TV', 'Customer TV. Blank = no password', 'screen:tv'],
  ['Sales board', 'Sales board. Blank = no password', 'screen:board'],
  ['GM view', 'The whole floor. Blank = the Fairness, Admin and Demo password, or the PIN', 'screen:gm'],
  ['Fairness, Admin and Demo', 'All three. Blank = the PIN from Admin', 'screen:admin']];
// key, the board's list of names, what their password opens
const PW_PEOPLE = [['finance', 'm', 'Their finance phone and office screen'], ['desk', 'd', 'Desk page'], ['sales', 'sp', 'Their guests and deliveries']];
const PW_ROLE = { manager: 'finance', office: 'finance', guests: 'sales', desk: 'desk' };
const PW_TRIES = 15;          // wrong tries before a 10-minute wait
const PW_WORDS = ['amber', 'anchor', 'apple', 'arrow', 'beach', 'birch', 'bridge', 'cactus', 'canyon', 'cedar', 'cherry', 'cloud', 'comet', 'copper', 'coral', 'eagle',
  'ember', 'falcon', 'forest', 'garden', 'ginger', 'harbor', 'hazel', 'island', 'jacket', 'jungle', 'ladder', 'lemon', 'maple', 'marble', 'meadow', 'mango',
  'ocean', 'olive', 'orange', 'pepper', 'planet', 'river', 'rocket', 'saddle', 'silver', 'summit', 'sunset', 'tiger', 'timber', 'tulip', 'valley', 'walnut'];

const pwKey_ = (key, name) => key + '|' + String(name || '').trim().toLowerCase();
const pwNew_ = () => {
  const h = Utilities.getUuid().replace(/-/g, '');
  return PW_WORDS[parseInt(h.slice(0, 6), 16) % PW_WORDS.length] + (100 + parseInt(h.slice(6, 12), 16) % 900);
};

function pwRows_(sh) {
  const n = sh.getLastRow() - 1;
  return n < 1 ? [] : sh.getRange(2, 1, n, 5).getDisplayValues().map((r, i) => ({ row: i + 2, name: r[0].trim(), pw: r[1].trim(), key: r[4] }));
}

function passwordSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('Passwords');
  if (sh) return sh;
  sh = ss.insertSheet('Passwords');
  sh.getRange(1, 1, 1, 5).setValues([PW_HEAD]).setFontWeight('bold').setBackground('#f8d43b');
  pwAdd_(sh, PW_SCREENS.map(([name, opens, key]) => [name, '', false, opens, key]));
  pwSync_(sh, readState_().s);
  sh.setFrozenRows(1);
  [230, 160, 140, 400].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.hideColumns(5);
  // Sheets asks "are you sure?" before anyone changes a name or the hidden key by accident
  sh.protect().setDescription('Only change passwords here. Names come from Admin.').setWarningOnly(true).setUnprotectedRanges([sh.getRange('B2:C')]);
  return sh;
}

// Adds rows that share a key, right under the others with that key.
function pwAdd_(sh, list) {
  if (!list.length) return;
  const same = pwRows_(sh).filter(r => r.key === list[0][4]), last = sh.getLastRow(), at = same.length ? same[same.length - 1].row : last;
  if (at < last) sh.insertRowsAfter(at, list.length);
  sh.getRange(at + 1, 2, list.length, 1).setNumberFormat('@');   // keeps a password like 0123 as typed
  sh.getRange(at + 1, 1, list.length, 5).setValues(list);
  sh.getRange(at + 1, 3, list.length, 1).insertCheckboxes();
}

// Gives everyone on the board a row. Returns how many were added. People who left keep theirs; delete those rows by hand.
function pwSync_(sh, s) {
  let n = 0;
  if (!pwRows_(sh).some(r => r.key === 'screen:gm')) pwAdd_(sh, PW_SCREENS.filter(x => x[2] === 'screen:gm').map(([name, opens, key]) => [name, '', false, opens, key]));
  if (s) PW_PEOPLE.forEach(([key, list, opens]) => {
    const have = new Set(pwRows_(sh).map(r => pwKey_(r.key, r.name))), add = [];
    (s[list] || []).forEach(x => {
      const k = pwKey_(key, x.n);
      if (String(x.n || '').trim() && !have.has(k)) { have.add(k); add.push([x.n, '', false, opens, key]); }
    });
    pwAdd_(sh, add);
    n += add.length;
  });
  return n;
}

// After a save: a renamed person keeps their password, a new person gets a row.
function pwPeople_(prev, s) {
  const names = x => JSON.stringify(PW_PEOPLE.map(p => ((x && x[p[1]]) || []).map(y => y.n)));
  if (names(prev) === names(s)) return;
  const sh = SpreadsheetApp.getActive().getSheetByName('Passwords');
  if (!sh) return;
  const rows = pwRows_(sh);
  if (prev && s.seq >= prev.seq) PW_PEOPLE.forEach(([key, list]) => {   // seq starts over on "Reset everything": those are not renames
    const a = prev[list] || [], b = s[list] || [], now = new Set(b.map(x => x.n));
    if (a.length === b.length) a.forEach((x, i) => {
      const r = x.n !== b[i].n && !now.has(x.n) && rows.find(q => pwKey_(q.key, q.name) === pwKey_(key, x.n));
      if (r) sh.getRange(r.row, 1).setValue(b[i].n);
    });
  });
  pwSync_(sh, s);
  cache_().remove('pw');
}

// { 'screen:desk|': '...', 'sales|ann seller': '', ... }
function passwords_() {
  const c = cache_().get('pw');
  if (c != null) return JSON.parse(c);
  let sh = SpreadsheetApp.getActive().getSheetByName('Passwords');
  if (!sh) {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try { sh = passwordSheet_(); } finally { lock.releaseLock(); }
  }
  const o = {};
  pwRows_(sh).forEach(r => { if (r.key) o[r.key.indexOf('screen:') === 0 ? r.key : pwKey_(r.key, r.name)] = r.pw; });
  if (!('screen:gm' in o)) o['screen:gm'] = '';   // a tab made before the GM view existed: falls back to the PIN, never open
  PW_SCREENS.forEach(([name, , key]) => {   // a deleted row must not unlock a screen
    if (!(key in o)) throw new Error('The Passwords tab is missing the row "' + name + '". Delete the tab and it is made again.');
  });
  cache_().put('pw', JSON.stringify(o), 120);
  return o;
}

// What a device remembers instead of the password. It stops working when the password changes.
function token_(scr, pw) {
  const key = props_().getProperty('BOARD_KEY') || FALLBACK_KEY;
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key + '|' + scr + '|' + pw, Utilities.Charset.UTF_8));
}

// Changes when any password changes, so open screens know to check again. A broken tab must not stop live updates.
function pwRev_() {
  try { return token_('all', JSON.stringify(passwords_())).slice(0, 10); } catch (e) { return ''; }
}

// A screen asks to open. p.scr = screen, p.who = person, p.tok = what the device remembers, p.pw = what someone just typed.
function gate_(p) {
  const all = passwords_(), scr = String(p.scr || ''), shared = all['screen:' + scr], role = PW_ROLE[scr];
  if (shared === undefined) return out_({ status: 400 });
  // passwords that work here: [password, whose]. The desk is one shared screen, so any desk manager's opens it.
  let ok;
  if (scr === 'desk') ok = [[shared, '']].concat(Object.keys(all).filter(k => k.indexOf('desk|') === 0).map(k => [all[k], k.slice(5)]));
  else if (scr === 'gm') ok = [[shared || all['screen:admin'] || String((readState_().s || {}).pin || ''), '']];
  else ok = [[(role && all[pwKey_(role, p.who)]) || shared, '']];
  ok = ok.filter(x => x[0]);
  if (!ok.length) return out_(scr === 'admin' ? { status: 200, open: false, pin: true } : { status: 200, open: true, tok: '' });
  if (p.pw === undefined) return out_({ status: 200, open: ok.some(x => token_(scr, x[0]) === p.tok) });
  const c = cache_(), k = 'tries:' + token_(scr, JSON.stringify(ok)), n = +(c.get(k) || 0);
  if (n >= PW_TRIES) return out_({ status: 429 });
  const typed = String(p.pw).trim(), hit = ok.find(x => x[0] === typed);
  if (!hit) { c.put(k, String(n + 1), 600); return out_({ status: 401 }); }
  c.remove(k);
  return out_({ status: 200, open: true, tok: token_(scr, typed), who: hit[1] });
}

/* The Sheet's own buttons: a "Floor tool kit" menu, and the tick boxes (which also work in the phone app). */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Floor tool kit')
    .addItem('Open passwords', 'openPasswords')
    .addItem('New passwords for everyone…', 'newPasswordsForEveryone')
    .addItem('Passwords for people who have none', 'fillBlankPasswords')
    .addItem('Add missing people from the board', 'addMissingPeople')
    .addToUi();
}
function openPasswords() { const sh = passwordSheet_(); SpreadsheetApp.getActive().setActiveSheet(sh); return sh; }
function newPasswordsForEveryone() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('New passwords for everyone?', 'Every person gets a new password, and their devices ask for it within seconds. The shared screen passwords stay the same.', ui.ButtonSet.YES_NO) === ui.Button.YES) pwFill_(() => true);
}
function fillBlankPasswords() { pwFill_(r => !r.pw); }
function addMissingPeople() { const n = pwSync_(openPasswords(), readState_().s); pwSay_(n ? n + ' added.' : 'Everyone is already here.'); }
const pwSay_ = t => SpreadsheetApp.getActive().toast(t, 'Passwords');
function pwFill_(want) {
  const sh = openPasswords();
  pwSync_(sh, readState_().s);
  const rows = pwRows_(sh);
  let n = 0;
  sh.getRange(2, 2, rows.length, 1).setValues(rows.map(r => {
    if (r.key.indexOf('screen:') === 0 || !r.key || !want(r)) return [r.pw];
    n++;
    return [pwNew_()];
  }));
  cache_().remove('pw');
  pwSay_(n + ' new password' + (n === 1 ? '' : 's') + '.');
}
function onEdit(e) {
  const sh = e && e.range.getSheet();
  if (!sh || sh.getName() !== 'Passwords') return;
  for (let r = Math.max(2, e.range.getRow()); r <= e.range.getLastRow(); r++) {
    if (e.range.getColumn() > 3 || e.range.getLastColumn() < 3 || sh.getRange(r, 3).getValue() !== true) continue;
    sh.getRange(r, 2, 1, 2).setValues([[pwNew_(), false]]);
  }
  cache_().remove('pw');   // counts right away instead of after two minutes
}

/* ---------- big text in cells ---------- */

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function readBig_(name) {
  const sh = sheet_(name), n = sh.getLastRow();
  if (!n) return '';
  return sh.getRange(1, 1, n, 1).getValues().map(r => String(r[0])).join('');
}

function writeBig_(name, txt) {
  const sh = sheet_(name), rows = [];
  for (let i = 0; i < txt.length; i += CHUNK) rows.push([txt.slice(i, i + CHUNK)]);
  if (!rows.length) rows.push(['']);
  sh.getRange('A:A').clearContent();
  const r = sh.getRange(1, 1, rows.length, 1);
  r.setNumberFormat('@');
  r.setValues(rows);
}

/* ---------- deliveries log (for reports in the Sheet) ---------- */

function logDeliveries_(s) {
  if (!s || !Array.isArray(s.td) || !s.td.length) return;
  let seen = [];
  try { seen = JSON.parse(props_().getProperty('logged') || '[]'); } catch (e) {}
  const set = new Set(seen), rows = [];
  s.td.slice().reverse().forEach(x => {
    const k = (s.day || '') + ':' + x.id;
    if (set.has(k)) return;
    set.add(k); seen.push(k);
    const m = Array.isArray(s.m) && s.m[x.m] ? s.m[x.m].n : '';
    rows.push([
      s.day || '', new Date(x.a || Date.now()), x.id, x.h ? 'Guest' : x.c, m,
      x.t === 'c' ? 'Cash' : 'Finance', x.o === 'd' ? 'Deal done' : 'Left finance',
      x.n || '', x.s || '', x.s2 || '', x.v || '', x.tm || '', srcText_(x.src, x.bbf)
    ]);
  });
  if (!rows.length) return;
  const sh = sheet_('Deliveries');
  if (!sh.getLastRow()) {
    sh.appendRow(['Day', 'Finished at', 'Deal #', 'Customer', 'Finance manager', 'Cash or finance',
      'Result', 'Minutes with finance', 'Salesperson', 'Split with', 'Vehicle', 'Team', 'How they came in']);
    sh.setFrozenRows(1);
  } else if (sh.getLastColumn() < 13) sh.getRange(1, 13).setValue('How they came in');
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  props_().setProperty('logged', JSON.stringify(seen.filter(k => k.startsWith((s.day || '') + ':')).slice(-300)));
}

/* ---------- guest log ---------- */

const GSRC = { fresh: 'Fresh up', internet: 'Internet lead', phone: 'Phone up', back: 'Be-back', walk: 'Fresh up', appt: 'Internet lead' };
const srcText_ = (src, bbf) => src === 'back' ? 'Be-back' + (GSRC[bbf] ? ' (first came in as ' + GSRC[bbf].toLowerCase() + ')' : '') : (GSRC[src] || '');
const GWHY = { car: 'A specific car', shop: 'Shopping around', trade: 'Trading in', pay: 'Payment / numbers', other: 'Something else' };
const GSTEP = ['Greeted', 'Needs', 'Car picked', 'Test drive', 'Trade to appraisal', 'Numbers to desk', 'Manager T.O.', 'Said yes'];
const GLEFT = { back: 'Coming back', look: 'Just looking', pay: 'Payment', credit: 'Credit', else: 'Bought elsewhere', other: 'Other' };

// A guest is logged once: when they go to finance or leave, or if they drop off the board (new day) still on the lot.
/* everything the guest sheet collected, one column each (names only: no phone or email is ever on the sheet) */
const AMMO_HEAD = ['Reason', 'What they saw', 'Heard about us', 'Car in mind', 'Use', 'Must-haves', 'Timeframe', 'Cars looked at', 'Drove',
  'Trade', 'Trade miles', 'Trade condition', 'Payoff', 'Trade payment', 'Trade worth (their number)', 'Paying by', 'Monthly range',
  'Target payment', 'Down', 'Cash budget', 'Credit (their words)', 'Credit app', 'Decision-maker', 'Decision-maker was', 'Buys today',
  'What would stop them', 'Objections', 'Their words', 'How it was handled', 'Did it land', 'Visit score', 'Missed', 'Follow up by',
  'Appointment', 'Desk wait minutes', 'Trade grade (customer)', 'Answered on their phone', 'Who they dealt with before'];
const VCHK = ['Name', 'Reason', 'Needs', 'Car', 'Test drive', 'Trade asked', 'Budget', 'Commitment', 'Decision-maker', 'Next step', 'Logged'];
function ammo_(g) {
  const f = g.f || {}, j = v => Array.isArray(v) ? v.join(', ') : (v == null ? '' : String(v)), ts = g.ts || {};
  const done = [!!g.fn, !!((f.here || []).length || (f.bbwhy || []).length), !!(f.use || (f.must || []).length), !!(g.sk || f.ymm),
    !!ts[3], !!f.hastrade, !!(f.mo || f.mor || f.pay === 'Cash'), !!f.today, !!f.who,
    g.st === 'fin' || !!ts[7] || !!(f.appt || f.fu), !!f.dc];
  return [j(g.src === 'back' ? f.bbwhy : f.here), j(f.saw), j(f.heard) + (f.heardx ? ' (' + f.heardx + ')' : ''), j(f.ymm), j(f.use), j(f.must), j(f.tf),
    (f.shown || []).map(x => x.x + (x.r ? ' (' + x.r + ')' : '')).join('; '), ts[3] ? 'Yes' : 'No',
    f.hastrade === 'Yes' ? (f.tymm || 'Yes') : j(f.hastrade), j(f.tmi), j(f.cond), [f.owe, f.oweamt].filter(Boolean).join(' '), j(f.tpay), j(f.twant),
    j(f.pay), j(f.mor), j(f.mo), j(f.down), j(f.total), j(f.credit), j(f.capp), j(f.who), j(f.whohere), j(f.today), j(f.stop),
    j(f.objs), j(f.objx), j(f.handled), j(f.beat), done.filter(Boolean).length + '/' + done.length,
    VCHK.filter((_, k) => !done[k]).join(', '), j(f.fu), j(f.appt), g.rn ? Math.round((g.rw || 0) / g.rn / 60000) : '',
    f.tg ? ['ext', 'int', 'tires'].filter(k => f.tg[k]).map(k => k + ' ' + f.tg[k] + '/5').concat(['lights', 'acc', 'smoke', 'keys'].filter(k => f.tg[k]).map(k => k + ': ' + f.tg[k])).join(', ') + (f.tg.note ? ' · ' + f.tg.note : '') : '',
    g.cfAt ? 'Yes' : '', j(f.prev)];
}
function logGuests_(prev, s) {
  const now = (s && s.g) || {}, before = (prev && prev.g) || {};
  let seen = [];
  try { seen = JSON.parse(props_().getProperty('gLogged') || '[]'); } catch (e) {}
  const set = new Set(seen), rows = [];
  const add = (g, day, result) => {
    const k = day + ':' + g.id;
    if (set.has(k)) return;
    set.add(k); seen.push(k);
    const end = g.end || g.up || Date.now();
    rows.push([day, new Date(g.at), ((g.fn || '') + ' ' + (g.ln || '')).trim(), g.sp || '', srcText_(g.src, (g.f || {}).bbf), GWHY[g.why] || '',
      g.sk || '', g.temp || '', GSTEP[g.step] || '', result, g.st === 'gone' ? (GLEFT[g.left] || '') : '',
      Math.round((end - g.at) / 60000), g.calls || 0, (g.notes || []).map(n => n.x).join(' / ')].concat(ammo_(g)));
  };
  Object.values(now).forEach(g => { if (g.st !== 'lot') add(g, s.day || '', g.st === 'fin' ? 'Sent to finance' : 'Left'); });
  Object.values(before).forEach(g => { if (!now[g.id]) add(g, (prev && prev.day) || '', g.st === 'fin' ? 'Sent to finance' : g.st === 'gone' ? 'Left' : 'Still on the lot at day end'); });
  if (!rows.length) return;
  const sh = sheet_('Guests');
  const head = ['Day', 'Started', 'Guest', 'Salesperson', 'Came in', 'Here for', 'Stock', 'Temperature', 'Furthest step',
      'Result', 'Left because', 'Minutes on the lot', 'Desk calls', 'Notes'].concat(AMMO_HEAD);
  if (!sh.getLastRow()) { sh.appendRow(head); sh.setFrozenRows(1); }
  else if (sh.getLastColumn() < head.length) sh.getRange(1, 1, 1, head.length).setValues([head]);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  const keep = [s.day || '', (prev && prev.day) || ''];
  props_().setProperty('gLogged', JSON.stringify(seen.filter(k => keep.some(d => d && k.startsWith(d + ':'))).slice(-250)));
}

/* ---------- inventory ---------- */

function invMeta_() {
  let m = {};
  try { m = JSON.parse(props_().getProperty('invMeta') || '{}'); } catch (e) {}
  m.app = props_().getProperty('algApp') || '';
  m.idx = props_().getProperty('algIdx') || '';
  m.key = props_().getProperty('algKey') ? 1 : 0;
  return m;
}

function writeInv_(csv, src, err) {
  if (csv) writeBig_('Inventory', csv);
  const n = csv ? Math.max(0, csv.trim().split('\n').length - 1) : invMeta_().n || 0;
  props_().setProperty('invMeta', JSON.stringify({ n: n, src: src, at: Date.now(), busy: 0, err: err || '' }));
  props_().setProperty('invV', String(Date.now()));
}

// Pulls the vehicle list from the dealer website's Algolia search.
function pullWebsite_() {
  const app = props_().getProperty('algApp'), key = props_().getProperty('algKey'), idx = props_().getProperty('algIdx');
  if (!app || !key || !idx) { writeInv_('', 'website', 'Website connection is not set up (app ID, key and index).'); return; }
  const pick = (h, names) => { for (const n of names) if (h[n] != null && h[n] !== '') return String(Array.isArray(h[n]) ? h[n][0] : h[n]); return ''; };
  const esc = x => /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
  const lines = ['stock,year,make,model,trim,color,miles,price,vin'];
  try {
    for (let page = 0; page < 20; page++) {
      const res = UrlFetchApp.fetch('https://' + app + '-dsn.algolia.net/1/indexes/' + encodeURIComponent(idx) + '/query', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { 'X-Algolia-Application-Id': app, 'X-Algolia-API-Key': key },
        payload: JSON.stringify({ params: 'query=&hitsPerPage=1000&page=' + page })
      });
      if (res.getResponseCode() !== 200) throw new Error('The website search answered ' + res.getResponseCode());
      const j = JSON.parse(res.getContentText());
      (j.hits || []).forEach(h => {
        const sk = pick(h, ['stock', 'stock_number', 'stockNumber', 'stocknumber']);
        if (!sk) return;
        lines.push([sk, pick(h, ['year']), pick(h, ['make']), pick(h, ['model']), pick(h, ['trim']),
          pick(h, ['ext_color', 'exterior_color', 'color']), pick(h, ['miles', 'mileage', 'odometer']),
          pick(h, ['our_price', 'price', 'msrp']), pick(h, ['vin'])].map(esc).join(','));
      });
      if (page + 1 >= (j.nbPages || 1)) break;
    }
    if (lines.length < 2) throw new Error('The website search returned no vehicles with a stock number.');
    writeInv_(lines.join('\n') + '\n', 'website');
  } catch (e) {
    writeInv_('', 'website', String(e.message || e));
  }
}

// Optional: Triggers > Add trigger > refreshInventory, time-driven, every hour.
function refreshInventory() { pullWebsite_(); }

// Run once from the editor to make a random key and see it in the log.
function makeKey() {
  const k = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  props_().setProperty('BOARD_KEY', k);
  console.log('BOARD_KEY set to: ' + k);
}

// Run once after you deploy (Deploy > New deployment > Web app). It prints the setup link
// for your first screen. After that, Admin > Screen links gives a link for every screen.
const PAGE_URL = 'https://akrandall91.github.io/floor-tool-kit/';
function setupLink() {
  const k = props_().getProperty('BOARD_KEY') || FALLBACK_KEY;
  if (!k) { console.log('Run makeKey first.'); return; }
  const u = ScriptApp.getService().getUrl();
  const c = Utilities.base64EncodeWebSafe(JSON.stringify({ u: u, k: k })).replace(/=+$/, '');
  console.log('Open this on your computer. It connects it and opens Admin:\n' + PAGE_URL + 'admin.html?c=' + c);
}
