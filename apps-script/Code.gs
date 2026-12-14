/**
 * Impex floor tool kit: the website version's back end.
 *
 * The screens on GitHub Pages read and write the board through this script.
 * Everything is stored in the Google Sheet this script is attached to:
 *   Board       - the live board (one cell per 45,000 characters, don't edit by hand)
 *   Inventory   - the vehicle list as CSV text (from a CSV upload or the website pull)
 *   Deliveries  - one row per finished customer, added automatically, for reports
 *   Passwords   - one password per screen. Type them in column B; blank = no password
 *   Guests      - one row per guest visit (walk-in, phone-up, be-back) once they go to finance or leave
 *
 * Setup (once): see apps-script/SETUP.md.
 */

// A long random password the screens send with every request. Set it in
// Project Settings > Script properties as BOARD_KEY (preferred), or here.
const FALLBACK_KEY = '';

// Salespeople to start with when the Sheet is empty: [name, units this month].
// Keep real names here (in your Google account), not in the public page.
const SEED_ROSTER = [];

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
          if (!st.s) o.seed = SEED_ROSTER;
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
    try { logDeliveries_(p.s); } catch (e) { console.error(e); }
    try { logGuests_(prev, p.s); } catch (e) { console.error(e); }
    return out_({ status: 200, v: nv, now: now });
  } finally {
    lock.releaseLock();
  }
}

function pinOk_(pin) {
  const s = readState_().s;
  return !!s && String(pin || '') === String(s.pin || '');
}

/* ---------- screen passwords (the Passwords tab) ---------- */

// [what it says in the Sheet, name the screens send]
const PW_ROWS = [['Desk', 'desk'], ['Guest sheet and deliveries', 'guests'], ['Finance manager phones', 'manager'],
  ['Finance office screens', 'office'], ['Customer TV', 'tv'], ['Sales board', 'board'], ['Fairness, Admin and Demo', 'admin']];
const PW_TRIES = 15;          // wrong tries per screen before a 10-minute wait

function passwordSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('Passwords');
  if (sh) return sh;
  sh = ss.insertSheet('Passwords');
  sh.getRange('B:B').setNumberFormat('@');   // keeps a password like 0123 as typed
  sh.getRange(1, 1, PW_ROWS.length + 1, 3).setValues([['Screen', 'Password', 'Notes']].concat(PW_ROWS.map(r =>
    [r[0], '', r[1] === 'admin' ? 'Blank = the PIN from Admin' : 'Blank = no password'])));
  sh.setFrozenRows(1);
  sh.setColumnWidths(1, 3, 220);
  return sh;
}

// { desk: '...', guests: '', ... }
function passwords_() {
  const c = cache_().get('pw');
  if (c != null) return JSON.parse(c);
  const sh = passwordSheet_(), o = {};
  const rows = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 2).getDisplayValues();
  PW_ROWS.forEach(([label, scr]) => {
    const r = rows.find(x => x[0].trim().toLowerCase() === label.toLowerCase());
    if (!r) throw new Error('The Passwords tab has no row called "' + label + '"');   // a renamed row must not unlock a screen
    o[scr] = r[1].trim();
  });
  cache_().put('pw', JSON.stringify(o), 120);
  return o;
}

// What a screen remembers instead of the password. It stops working when the password changes.
function token_(scr, pw) {
  const key = props_().getProperty('BOARD_KEY') || FALLBACK_KEY;
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key + '|' + scr + '|' + pw, Utilities.Charset.UTF_8));
}

// Changes when any password changes, so open screens know to check again. A broken tab must not stop live updates.
function pwRev_() {
  try { return token_('all', JSON.stringify(passwords_())).slice(0, 10); } catch (e) { return ''; }
}

// A screen asks to open. p.scr = screen, p.tok = what it remembers, p.pw = what someone just typed.
function gate_(p) {
  const all = passwords_(), scr = String(p.scr || '');
  if (!(scr in all)) return out_({ status: 400 });
  const pw = all[scr];
  if (!pw) return out_(scr === 'admin' ? { status: 200, open: false, pin: true } : { status: 200, open: true, tok: '' });
  const tok = token_(scr, pw);
  if (p.pw === undefined) return out_({ status: 200, open: p.tok === tok });
  const c = cache_(), k = 'tries:' + scr, n = +(c.get(k) || 0);
  if (n >= PW_TRIES) return out_({ status: 429 });
  if (String(p.pw).trim() !== pw) { c.put(k, String(n + 1), 600); return out_({ status: 401 }); }
  c.remove(k);
  return out_({ status: 200, open: true, tok: tok });
}

// Adds "Floor tool kit" to the Sheet's menu bar.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Floor tool kit').addItem('Set passwords', 'setPasswords').addToUi();
}
function setPasswords() { SpreadsheetApp.getActive().setActiveSheet(passwordSheet_()); }
// A changed password counts right away instead of after two minutes.
function onEdit(e) { if (e && e.range.getSheet().getName() === 'Passwords') cache_().remove('pw'); }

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
      x.n || '', x.s || '', x.s2 || '', x.v || '', x.tm || ''
    ]);
  });
  if (!rows.length) return;
  const sh = sheet_('Deliveries');
  if (!sh.getLastRow()) {
    sh.appendRow(['Day', 'Finished at', 'Deal #', 'Customer', 'Finance manager', 'Cash or finance',
      'Result', 'Minutes with finance', 'Salesperson', 'Split with', 'Vehicle', 'Team']);
    sh.setFrozenRows(1);
  }
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  props_().setProperty('logged', JSON.stringify(seen.filter(k => k.startsWith((s.day || '') + ':')).slice(-300)));
}

/* ---------- guest log ---------- */

const GSRC = { walk: 'Walk-in', phone: 'Phone-up', appt: 'Appointment', back: 'Be-back' };
const GWHY = { car: 'A specific car', shop: 'Shopping around', trade: 'Trading in', pay: 'Payment / numbers', other: 'Something else' };
const GSTEP = ['Greeted', 'Needs', 'Picked a car', 'Test drive', 'Trade walk', 'Numbers', 'Manager T.O.', 'Said yes'];
const GLEFT = { back: 'Coming back', look: 'Just looking', pay: 'Payment', credit: 'Credit', else: 'Bought elsewhere', other: 'Other' };

// A guest is logged once: when they go to finance or leave, or if they drop off the board (new day) still on the lot.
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
    rows.push([day, new Date(g.at), ((g.fn || '') + ' ' + (g.ln || '')).trim(), g.sp || '', GSRC[g.src] || '', GWHY[g.why] || '',
      g.sk || '', g.temp || '', GSTEP[g.step] || '', result, g.st === 'gone' ? (GLEFT[g.left] || '') : '',
      Math.round((end - g.at) / 60000), g.calls || 0, (g.notes || []).map(n => n.x).join(' / ')]);
  };
  Object.values(now).forEach(g => { if (g.st !== 'lot') add(g, s.day || '', g.st === 'fin' ? 'Sent to finance' : 'Left'); });
  Object.values(before).forEach(g => { if (!now[g.id]) add(g, (prev && prev.day) || '', g.st === 'fin' ? 'Sent to finance' : g.st === 'gone' ? 'Left' : 'Still on the lot at day end'); });
  if (!rows.length) return;
  const sh = sheet_('Guests');
  if (!sh.getLastRow()) {
    sh.appendRow(['Day', 'Started', 'Guest', 'Salesperson', 'Came in', 'Here for', 'Stock', 'Temperature', 'Furthest step',
      'Result', 'Left because', 'Minutes on the lot', 'Desk calls', 'Notes']);
    sh.setFrozenRows(1);
  }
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
