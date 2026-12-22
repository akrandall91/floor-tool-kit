/**
 * DC Dialer memory (AKRD). A second file in the Showroom OS script, next to Code.gs.
 * The dialer sends each touch, what came back, and where the customer is. It keeps:
 *   Dial Touches    - one row per text, email or call, updated when a reply comes in
 *   Dial Customers  - one row per customer: last true engagement next to last interaction, the last message sent and how many times, stage, track, engagement, when the next touch is due, what was sent, what's next
 *   Dial Scoreboard - engagement, showed-up and bought rates, rebuilt from Dial Touches after each sync
 *   Dial Test ...   - the same tabs for the dialer's test mode, so tests never mix with real numbers
 * "Showed up" and "Bought" come from matching names with the Guests and Deliveries tabs.
 *
 * Setup: add this file, add the one marked line to handle_ in Code.gs, deploy a new version, run makeDialerCode.
 * The dialer has its own key. It opens these tabs only, never the board or the passwords.
 */
const DT_HEAD = ['Id', 'When', 'Customer', 'Stage', 'Channel', 'Kind', 'Situation', 'Version', 'Message type', 'Step sent', 'Message', 'Edited',
  'Outcome', 'Hours to reply', 'Reply type', 'Their words', 'Moved to', 'Showed up', 'Bought', 'Car', 'Track', 'Engagement', 'Try', 'Gap before it', 'True engagement', 'Way closer'];
const DC_HEAD = ['Customer', 'Last true engagement', 'What it was', 'What they said', 'Last interaction', 'What that was', 'Tries since they engaged', 'Last message we sent', 'Times we sent it', 'Car', 'Stage', 'Track', 'Engagement', 'Whose turn', 'Ways closer not tried yet', 'Next touch due', 'Why then', 'Track read from', 'Sure?', 'You changed it from', 'Next step', 'Last reply was', 'Sent so far', 'How they want to buy', 'Days since last touch', 'Touches', 'Replies', 'Updated'];
const DS_HEAD = ['Group', 'What', 'Settled', 'Truly engaged', 'Engagement rate', 'Showed up', 'Bought', 'Moved ahead', 'Light reply only', 'Enough to trust?'];
const DIAL_MIN = 5;      // fewer settled sends than this is "too early"
const DIAL_DAYS = 14;    // a visit or a deal is credited to the last touch in the 14 days before it

function dial_(p) {
  const key = PropertiesService.getScriptProperties().getProperty('DIAL_KEY');
  if (!key || p.k !== key) return out_({ status: 403 });
  if (p.a !== 'dial/push') return out_({ status: 404 });
  const lock = LockService.getDocumentLock();   // not the board's lock, so the floor screens never wait on this
  if (!lock.tryLock(20000)) return out_({ status: 503 });
  try {
    const pre = p.test ? 'Dial Test ' : 'Dial ';
    const T = Array.isArray(p.t) ? p.t.slice(0, 100) : [], C = Array.isArray(p.c) ? p.c.slice(0, 100) : [];
    const ts = dialTab_(pre + 'Touches', DT_HEAD), cs = dialTab_(pre + 'Customers', DC_HEAD);
    if (T.length) dialUpsert_(ts, DT_HEAD.length, T.filter(t => t && t.id && t.n && +t.ts).map(t => [t.id, new Date(+t.ts), t.n, t.stage, t.ch, t.kind, t.sit, t.ver, t.type, t.step, t.msg, t.ed,
      t.out, t.hrs, t.rt, t.rw, t.mv, null, null, t.car, t.trk, t.heat, t.try, t.gap, t.eng, t.way]));
    if (C.length) dialUpsert_(cs, DC_HEAD.length, C.filter(c => c && c.n).map(c => [c.n, dialDate_(c.te), c.tew || 'Never', c.tes, dialDate_(c.li), c.liw, c.tries, c.lm, c.rep || (c.lm ? 1 : ''), c.car, c.stage, c.trk, c.heat, c.st, c.ways, c.due, c.plan, c.why, c.sure ? 'Yes' : 'No', c.was, c.next, c.lr, c.sent, c.path, c.lt, c.nt, c.nr, new Date(+c.up || Date.now())]));
    if (!p.last) return out_({ status: 200 });
    const rows = dialRows_(ts, DT_HEAD.length);
    if (!p.test) dialVisits_(ts, rows);
    const st = dialStats_(rows);
    dialBoard_(pre + 'Scoreboard', st);
    const since = Date.now() - 30 * 864e5;
    const recent = rows.filter(r => +new Date(r[1]) > since && String(r[0])[0] === 't').slice(-300)
      .map(r => ({ id: r[0], ts: +new Date(r[1]), n: r[2], stage: r[3], ch: r[4], kind: r[5], sit: r[6], ver: r[7], type: r[8], step: r[9], msg: r[10], ed: r[11], out: r[12], hrs: r[13], rt: r[14], rw: r[15], mv: r[16], car: r[19], trk: r[20], heat: r[21], try: r[22], gap: r[23], eng: r[24], way: r[25] }));
    return out_({ status: 200, st: st.lite, recent: recent });
  } finally { lock.releaseLock(); }
}

const dialDate_ = t => +t ? new Date(+t) : '';
function dialTab_(name, head) {
  const sh = sheet_(name);
  if (!sh.getLastRow()) { sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
const dialRows_ = (sh, w) => sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues() : [];
/* plain text only: nothing a message starts with can turn into a formula */
const dialCell_ = v => v == null ? '' : typeof v === 'string' ? (/^[=+\-@]/.test(v) ? "'" + v : v).slice(0, 1000) : v;
/* the first column is the id. A null cell keeps what the Sheet already has. */
function dialUpsert_(sh, w, rows) {
  const old = dialRows_(sh, w), at = {}, fresh = [];
  old.forEach((r, i) => { at[String(r[0])] = i; });
  rows.forEach(r => {
    const k = String(r[0]), i = at[k];
    if (i === undefined) { at[k] = old.length + fresh.length; fresh.push(r.map(dialCell_)); }
    else if (i >= old.length) fresh[i - old.length] = r.map(dialCell_);
    else sh.getRange(i + 2, 1, 1, w).setValues([r.map((v, c) => dialCell_(v === null ? old[i][c] : v))]);
  });
  if (fresh.length) sh.getRange(sh.getLastRow() + 1, 1, fresh.length, w).setValues(fresh);
}

/* cross-reference: did they come in, did they buy? Matched by name, credited to the last touch before it */
const dialName_ = s => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
function dialVisits_(ts, rows) {
  const ss = SpreadsheetApp.getActive(), by = {};
  rows.forEach((r, i) => { const n = dialName_(r[2]); (by[n] = by[n] || []).push(i); });
  let ch = false;
  const credit = (name, when, col) => {
    const w = +new Date(when), L = by[dialName_(name)];
    if (!L || !w) return;
    const hit = L.filter(i => { const t = +new Date(rows[i][1]); return t <= w && w - t < DIAL_DAYS * 864e5; }).sort((a, b) => new Date(rows[b][1]) - new Date(rows[a][1]))[0];
    if (hit !== undefined && !rows[hit][col]) { rows[hit][col] = new Date(w); ch = true; }
  };
  const read = (tab, whenH, nameH, col, ok) => {
    const sh = ss.getSheetByName(tab);
    if (!sh || sh.getLastRow() < 2) return;
    const v = sh.getDataRange().getValues(), h = v[0], a = h.indexOf(whenH), b = h.indexOf(nameH);
    if (a >= 0 && b >= 0) v.slice(1).forEach(r => { if (!ok || ok(r, h)) credit(r[b], r[a], col); });
  };
  read('Guests', 'Started', 'Guest', 17);
  read('Deliveries', 'Finished at', 'Customer', 18, (r, h) => r[h.indexOf('Result')] === 'Deal done');
  if (ch) ts.getRange(2, 18, rows.length, 2).setValues(rows.map(r => [r[17], r[18]]));
}

function dialStats_(rows) {
  const G = { way: {}, trk: {}, tch: {}, tty: {}, gap: {}, cad: {}, spd: {}, sit: {}, step: {}, type: {}, ch: {}, hr: {}, day: {} };
  const tz = Session.getScriptTimeZone();
  const tried = {};
  /* a text and an email sent together are one try: count it once, as a win if either got them engaged */
  const first = r => { const t = +new Date(r[1]), L = tried[r[2]] = tried[r[2]] || []; if (L.some(x => Math.abs(x - t) < 18e5)) return false; L.push(t); return true; };
  rows.slice().sort((a, b) => (b[24] === 'Yes') - (a[24] === 'Yes')).forEach(r => {
    if (r[12] !== 'Replied' && r[12] !== 'No reply') return;     // still waiting: not a win or a loss yet
    const add = (g, k) => { if (!k) return; const o = G[g][k] = G[g][k] || [0, 0, 0, 0, 0]; o[0] += r[24] === 'Yes' ? 1 : 0; o[1]++; o[5] = (o[5] || 0) + (r[24] === 'No' ? 1 : 0); o[2] += r[17] ? 1 : 0; o[3] += r[18] ? 1 : 0; o[4] += r[16] ? 1 : 0; };
    const d = new Date(r[1]), H = +Utilities.formatDate(d, tz, 'H');
    add('ch', r[4]);
    const tk = r[20], ans = r[22] === 'Answer', n = +r[22];
    const one = first(r);
    if (tk && one) add('trk', tk);
    if (tk) { add('tch', tk + ' · ' + r[4]); if (r[25]) add('way', tk + ' · ' + r[25]); }
    if (ans) add('spd', 'Answered ' + String(r[23]).toLowerCase());
    else if (n && one) {
      const part = n <= 2 ? 'tries 1-2' : 'tries 3+', nth = 'Try ' + (n >= 5 ? '5+' : n);
      ['All tracks', tk].filter(Boolean).forEach(t => { add('cad', t + ' · ' + nth); if (r[23]) add('gap', t + ' · ' + part + ' · ' + r[23]); });
    }
    if (r[4] === 'Call') return;
    if (r[6]) add('sit', r[6] + (r[7] ? ' · ' + r[7] : ''));
    if (r[8] && tk) add('tty', tk + ' · ' + r[8]);
    if (r[8]) add('type', r[5] + ' · ' + r[8]);
    if (r[3]) String(r[9] || '').split(', ').filter(Boolean).forEach(s => add('step', r[3] + ' · ' + s));
    add('hr', H < 11 ? 'Before 11 AM' : H < 14 ? '11 AM to 2 PM' : H < 17 ? '2 to 5 PM' : 'After 5 PM');
    add('day', Utilities.formatDate(d, tz, 'EEEE'));
  });
  const lite = {};
  Object.keys(G).forEach(g => { lite[g] = {}; Object.keys(G[g]).forEach(k => { lite[g][k] = G[g][k].slice(0, 5); }); });
  return { G: G, lite: lite };
}

function dialBoard_(name, st) {
  const L = { way: 'Track and way closer', trk: 'Track', tch: 'Track and channel', tty: 'Track and kind of message', cad: 'Which try', gap: 'Days between tries', spd: 'How fast you answer', sit: 'Situation and version', step: 'What to send at each stage', type: 'Kind of message', ch: 'Text, email or call', hr: 'Time of day', day: 'Day of the week' }, out = [];
  Object.keys(L).forEach(g => Object.keys(st.G[g]).map(k => [k, st.G[g][k]])
    .sort((a, b) => (b[1][1] >= DIAL_MIN) - (a[1][1] >= DIAL_MIN) || b[1][0] / b[1][1] - a[1][0] / a[1][1])
    .forEach(x => out.push([L[g], dialCell_(x[0]), x[1][1], x[1][0], x[1][0] / x[1][1], x[1][2], x[1][3], x[1][4], x[1][5] || 0, x[1][1] >= DIAL_MIN ? 'Yes' : 'Too early'])));
  const sh = dialTab_(name, DS_HEAD);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, DS_HEAD.length).clearContent();
  if (out.length) { sh.getRange(2, 1, out.length, DS_HEAD.length).setValues(out); sh.getRange(2, 5, out.length, 1).setNumberFormat('0%'); }
}

// Run once, after deploying. Prints the code to paste in the dialer: Settings > Memory. Running it again replaces the old code.
function makeDialerCode() {
  const u = EXEC_URL || ScriptApp.getService().getUrl();
  if (!/\/exec$/.test(u)) { console.log('Paste the web app address that ends in /exec into EXEC_URL at the top of Code.gs, save, and run this again.'); return; }
  const k = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('DIAL_KEY', k);
  console.log('Paste this whole line in the dialer, Settings > Memory:\nDCD1.' + Utilities.base64EncodeWebSafe(JSON.stringify({ u: u, k: k })).replace(/=+$/, ''));
}
