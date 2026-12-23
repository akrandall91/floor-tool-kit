/**
 * DC Dialer memory (AKRD). A second file in the Showroom OS script, next to Code.gs.
 * The dialer sends each touch, what came back, and where the customer is. It keeps:
 *   Dial Touches    - one row per text, email or call, updated when a reply comes in
 *   Dial Customers  - one row per customer: last true engagement next to last interaction, the last message sent and how many times, stage, track, engagement, when the next touch is due, what was sent, what's next
 *   Dial Scoreboard - test results, then engagement (within 48 hours), showed-up and bought rates, rebuilt from Dial Touches after each sync
 *   Dial Assignments - which version each customer has in each test. The Sheet picks it; don't edit it by hand
 *   Dial Test ...   - the same tabs for the dialer's test mode, so tests never mix with real numbers
 * "Showed up" and "Bought" come from matching names with the Guests and Deliveries tabs.
 *
 * Setup: add this file, add the one marked line to handle_ in Code.gs, deploy a new version, run makeDialerCode.
 * The dialer has its own key. It opens these tabs only, never the board or the passwords.
 */
const DT_HEAD = ['Id', 'When', 'Customer', 'Stage', 'Channel', 'Kind', 'Situation', 'Version', 'Message type', 'Step sent', 'Message', 'Edited',
  'Outcome', 'Hours to reply', 'Reply type', 'Their words', 'Moved to', 'Showed up', 'Bought', 'Car', 'Track', 'Engagement', 'Try', 'Gap before it', 'True engagement', 'Way closer',
  'Test', 'Test version', 'Assigned by', 'Sender', 'Result at 48h', 'Late reply', 'Opted out', 'Move we asked for', 'Move they made'];   // only ever add at the far right
const DC_HEAD = ['Customer', 'Last true engagement', 'What it was', 'What they said', 'Last interaction', 'What that was', 'Tries since they engaged', 'Last message we sent', 'Times we sent it', 'Car', 'Stage', 'Track', 'Engagement', 'Whose turn', 'Ways closer not tried yet', 'Next touch due', 'Why then', 'Track read from', 'Sure?', 'You changed it from', 'Next step', 'Last reply was', 'Sent so far', 'How they want to buy', 'Days since last touch', 'Touches', 'Replies', 'Updated',
  'Their last move', 'Next move we need', 'You said you would', 'They said they would', 'Offered, no yes yet'];
const DS_HEAD = ['Group', 'What', 'Settled', 'Truly engaged', 'Engagement rate', 'Showed up', 'Bought', 'Moved ahead', 'Light reply only', 'Enough to trust?', 'Waiting', 'Needs check', 'Time unknown', 'Opted out', 'Appointments', 'Made the move'];
const DA_HEAD = ['Test', 'Customer', 'Version', 'Assigned at'];
const DIAL_MIN = 30;     // fewer settled sends than this is "too early". 30 or more is still a pattern, not a test
const DIAL_TARGET = 82;  // customers per version before a test shows a result
const DIAL_WIN = 48 * 3600e3;   // a win is a true engagement within 48 hours of the message
const DIAL_DAYS = 14;    // a visit or a deal is credited to the last touch in the 14 days before it

function dial_(p) {
  const key = PropertiesService.getScriptProperties().getProperty('DIAL_KEY');
  if (!key || p.k !== key) return out_({ status: 403 });
  if (['dial/push', 'dial/assign', 'dial/choose'].indexOf(p.a) < 0) return out_({ status: 404 });
  const lock = LockService.getDocumentLock();   // not the board's lock, so the floor screens never wait on this
  if (!lock.tryLock(20000)) return out_({ status: 503 });
  try {
    if (p.a === 'dial/assign') return dialAssign_(p);
    if (p.a === 'dial/choose') return dialChoose_(p);
    const pre = p.test ? 'Dial Test ' : 'Dial ';
    const T = Array.isArray(p.t) ? p.t.slice(0, 100) : [], C = Array.isArray(p.c) ? p.c.slice(0, 100) : [];
    const ts = dialTab_(pre + 'Touches', DT_HEAD), cs = dialTab_(pre + 'Customers', DC_HEAD);
    const was = {};
    if (T.length) dialRows_(ts, DT_HEAD.length).forEach(r => { was[r[0]] = String(r[30] || ''); });
    const nn = v => v == null ? null : v;
    if (T.length) dialUpsert_(ts, DT_HEAD.length, T.filter(t => t && t.id && t.n && +t.ts).map(t => [t.id, new Date(+t.ts), t.n, t.stage, t.ch, t.kind, t.sit, t.ver, t.type, t.step, t.msg, t.ed,
      t.out, t.hrs, t.rt, t.rw, t.mv, null, null, t.car, t.trk, t.heat, t.try, t.gap, t.eng, t.way,
      nn(t.tst), nn(t.tv), nn(t.by), nn(t.snd), /^Engaged/.test(was[t.id] || '') && !/^Engaged/.test(t.res || '') ? null : nn(t.res), nn(t.late), nn(t.opt), nn(t.ask), nn(t.made)]));
    if (C.length) dialUpsert_(cs, DC_HEAD.length, C.filter(c => c && c.n).map(c => [c.n, dialDate_(c.te), c.tew || 'Never', c.tes, dialDate_(c.li), c.liw, c.tries, c.lm, c.rep || (c.lm ? 1 : ''), c.car, c.stage, c.trk, c.heat, c.st, c.ways, c.due, c.plan, c.why, c.sure ? 'Yes' : 'No', c.was, c.next, c.lr, c.sent, c.path, c.lt, c.nt, c.nr, new Date(+c.up || Date.now()), nn(c.lmv), nn(c.nmv), nn(c.you), nn(c.they), nn(c.off)]));
    if (!p.last) return out_({ status: 200 });
    const rows = dialRows_(ts, DT_HEAD.length);
    if (!p.test) dialVisits_(ts, rows);
    dialStale_(ts, rows);
    const st = dialStats_(rows, dialPicks_(pre));
    dialBoard_(pre + 'Scoreboard', st);
    const since = Date.now() - 30 * 864e5;
    const recent = rows.filter(r => (+new Date(r[1]) > since || (r[26] && !/^(Engaged|No engagement)/.test(r[30]))) && String(r[0])[0] === 't').slice(-300)
      .map(r => ({ id: r[0], ts: +new Date(r[1]), n: r[2], stage: r[3], ch: r[4], kind: r[5], sit: r[6], ver: r[7], type: r[8], step: r[9], msg: r[10], ed: r[11], out: r[12], hrs: r[13], rt: r[14], rw: r[15], mv: r[16], car: r[19], trk: r[20], heat: r[21], try: r[22], gap: r[23], eng: r[24], way: r[25], tst: r[26], tv: r[27], by: r[28], snd: r[29], res: r[30], late: r[31], opt: r[32], ask: r[33], made: r[34] }));
    return out_({ status: 200, st: st.lite, recent: recent });
  } catch (err) {
    console.error(err);
    return out_({ status: 500, err: String(err && err.message || err).slice(0, 200) });
  } finally { lock.releaseLock(); }
}

const dialDate_ = t => +t ? new Date(+t) : '';
function dialTab_(name, head) {
  const sh = sheet_(name);
  /* a new tab has 26 columns. Make room before touching anything wider, and label columns added since the tab was made */
  if (sh.getMaxColumns() < head.length) sh.insertColumnsAfter(sh.getMaxColumns(), head.length - sh.getMaxColumns());
  if (sh.getLastRow()) {
    const h = sh.getRange(1, 1, 1, head.length).getValues()[0];
    head.forEach((x, i) => { if (h[i] === '') sh.getRange(1, i + 1, 1, 1).setValues([[x]]).setFontWeight('bold'); });
  }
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
  if (fresh.length) dialRoom_(sh, fresh.length);
  if (fresh.length) sh.getRange(sh.getLastRow() + 1, 1, fresh.length, w).setValues(fresh);
}

const dialRoom_ = (sh, n) => { const need = sh.getLastRow() + n - sh.getMaxRows(); if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need); };

/* ---------- tests ----------
   Dial Assignments holds one row per customer per test. The Sheet picks the version, under a lock, so every device agrees.
   No phone numbers here, so two customers with the same name count as one. */
const dialKey_ = s => String(s || '').toLowerCase().replace(/[^\p{L}\d ]/gu, '').replace(/\s+/g, ' ').trim();
const DIAL_PICK = '(your pick for everyone)';
function dialPicks_(pre) {
  const o = {};
  dialRows_(dialTab_(pre + 'Assignments', DA_HEAD), 4).forEach(r => { if (r[1] === DIAL_PICK) o[r[0]] = String(r[2]); });
  return o;
}
const dialShuffle_ = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
function dialAssign_(p) {
  const pre = p.test ? 'Dial Test ' : 'Dial ', name = String(p.name || '').slice(0, 120), arms = Math.min(6, Math.max(2, +p.arms || 2));
  if (!name || !Array.isArray(p.n)) return out_({ status: 400 });
  const sh = dialTab_(pre + 'Assignments', DA_HEAD), rows = dialRows_(sh, 4).filter(r => r[0] === name), have = {}, v = {}, count = Array(arms).fill(0), L = i => String.fromCharCode(65 + i);
  const pk = rows.filter(r => r[1] === DIAL_PICK)[0];
  rows.forEach(r => { if (r[1] === DIAL_PICK) return; have[dialKey_(r[1])] = String(r[2]); const i = String(r[2]).charCodeAt(0) - 65; if (count[i] != null) count[i]++; });
  const fresh = [];
  p.n.slice(0, 500).forEach(n => { const k = dialKey_(n); if (!k) return; if (have[k]) v[k] = have[k]; else if (fresh.every(f => f.k !== k)) fresh.push({ k: k, n: String(n).slice(0, 120) }); });
  if (pk) return out_({ status: 200, v: v, pick: String(pk[2]) });
  /* every version gets an equal share of the batch; leftovers go to whichever is behind, ties by coin flip; then the order is shuffled */
  const deal = [], each = Math.floor(fresh.length / arms);
  for (let i = 0; i < arms; i++) for (let j = 0; j < each; j++) { deal.push(i); count[i]++; }
  while (deal.length < fresh.length) { const lo = Math.min.apply(null, count), c = dialShuffle_(count.map((x, i) => i).filter(i => count[i] === lo))[0]; deal.push(c); count[c]++; }
  dialShuffle_(deal);
  if (fresh.length) {
    dialRoom_(sh, fresh.length);
    sh.getRange(sh.getLastRow() + 1, 1, fresh.length, 4).setValues(fresh.map((f, i) => { v[f.k] = L(deal[i]); return [name, dialCell_(f.n), L(deal[i]), new Date()]; }));
  }
  return out_({ status: 200, v: v });
}
/* your call, once a test has reached its target */
function dialChoose_(p) {
  const pre = p.test ? 'Dial Test ' : 'Dial ', rows = dialRows_(dialTab_(pre + 'Touches', DT_HEAD), DT_HEAD.length), picks = dialPicks_(pre), t = dialStats_(rows, picks).tests[p.name];
  if (!t || !t.ready || !t.v[p.v]) return out_({ status: 409, err: 'That test has not reached its target yet.' });
  if (!t.pick) { const sh = dialTab_(pre + 'Assignments', DA_HEAD); dialRoom_(sh, 1); sh.getRange(sh.getLastRow() + 1, 1, 1, 4).setValues([[p.name, DIAL_PICK, p.v, new Date()]]); }
  const st = dialStats_(rows, dialPicks_(pre));
  dialBoard_(pre + 'Scoreboard', st);
  return out_({ status: 200, st: st.lite });
}
/* 48 hours are up and nobody has re-read the card: that is not a "no" */
function dialStale_(ts, rows) {
  const now = Date.now();
  rows.forEach((r, i) => { if (/^Waiting/.test(r[30]) && now - new Date(r[1]) > DIAL_WIN) { r[30] = String(r[30]).replace('Waiting', 'Needs check'); ts.getRange(i + 2, 31, 1, 1).setValues([[r[30]]]); } });
}
/* the one definition of a win, for tests and for patterns: 1 = truly engaged within 48 hours, 0 = settled without it, null = not known yet.
   Rows from before v40 have no result, so theirs comes from "True engagement" and "Hours to reply". */
function dialWon_(r) {
  const s = String(r[30] || '');
  if (s) return /^Engaged/.test(s) ? 1 : /^No engagement/.test(s) ? 0 : null;
  if (r[24] === 'Yes') return r[4] === 'Call' ? 1 : r[13] === '' ? null : +r[13] <= 48 ? 1 : 0;
  return r[24] === 'No' || r[12] === 'No reply' ? 0 : null;
}
/* did they make the move we asked for, or a bigger one? */
const DIAL_MOVES = ['Nothing yet', 'Replied', 'Gave a detail', 'Sent something', 'Picked a time', 'Showed up'];
const dialMade_ = r => { const n = String(r[33]), need = /^Any reply|^Get back/.test(n) ? 1 : /^Give one/.test(n) ? 2 : /^(Send|Fill)/.test(n) ? 3 : /^Pick a time/.test(n) ? 4 : 5; return DIAL_MOVES.indexOf(String(r[34])) >= need; };
/* only what this dialer sent counts. Rows from before v40 have no sender: ids starting with t came from the dialer, h from past texts */
const dialMine_ = r => r[29] ? /^Me/.test(r[29]) : String(r[0])[0] === 't';
/* Fisher's exact test: how often luck alone gives a gap this big */
function dialLuck_(a, n, b, m) {
  const lf = [0]; for (let i = 1; i <= n + m; i++) lf[i] = lf[i - 1] + Math.log(i);
  const c = (x, y) => lf[x] - lf[y] - lf[x - y], k = a + b, pr = x => Math.exp(c(n, x) + c(m, k - x) - c(n + m, k)), p0 = pr(a);
  let s = 0; for (let x = Math.max(0, k - m); x <= Math.min(n, k); x++) { const q = pr(x); if (q <= p0 * 1.0000001) s += q; }
  return Math.min(1, s);
}
function dialTests_(rows, picks) {
  const T = {}, seen = {}, by = {};
  rows.forEach(r => { const k = dialKey_(r[2]); (by[k] = by[k] || []).push(r); });
  rows.filter(r => r[26] && dialMine_(r)).sort((a, b) => new Date(a[1]) - new Date(b[1])).forEach(r => {
    const name = r[26], k = dialKey_(r[2]), t = T[name] = T[name] || { v: {}, skip: 0, target: DIAL_TARGET };
    if (seen[name + '|' + k]) return;          // one customer counts once: the first test message they got
    seen[name + '|' + k] = 1;
    if (r[28] !== 'Dialer') { if (r[28] === 'You') t.skip++; return; }
    const z = t.v[r[27]] = t.v[r[27]] || { n: 0, settled: 0, win: 0, uset: 0, uwin: 0, wait: 0, check: 0, unk: 0, late: 0, oc: 0, stop: 0, appt: 0, show: 0, buy: 0 };
    const w = dialWon_(r), s = String(r[30]), at = +new Date(r[1]), mine = by[k].filter(q => +new Date(q[1]) >= at);
    z.n++;
    if (w !== null) { z.settled++; z.win += w; if (r[11] === 'No') { z.uset++; z.uwin += w; } }
    if (/^Waiting/.test(s)) z.wait++;
    if (/^Needs check/.test(s)) z.check++;
    if (/^Time unknown/.test(s)) z.unk++;
    if (/other contact/.test(s)) z.oc++;
    if (/^Yes/.test(r[31])) z.late++;
    if (r[32] === 'Yes') z.stop++;
    if (r[16] === 'Appointment') z.appt++;
    if (mine.some(q => q[17])) z.show++;
    if (mine.some(q => q[18])) z.buy++;
  });
  Object.keys(picks || {}).forEach(n => { T[n] = T[n] || { v: {}, skip: 0, target: DIAL_TARGET }; T[n].pick = picks[n]; });
  Object.keys(T).forEach(n => {
    const t = T[n], A = Object.keys(t.v).sort();
    ['A', 'B'].forEach(x => { if (!t.v[x] && !t.pick) t.v[x] = { n: 0, settled: 0, win: 0 }; });
    const bad = A.filter(x => t.v[x].stop >= 3 && t.v[x].stop / t.v[x].n > 0.05);
    if (bad.length) t.alert = n + ': ' + bad.map(x => 'version ' + x + ' has ' + t.v[x].stop + ' STOPs from ' + t.v[x].n + ' texts').join(', ') + '. Consider stopping it.';
    t.ready = A.length > 1 && Object.keys(t.v).every(x => t.v[x].settled >= DIAL_TARGET);
    if (t.ready) {
      const pc = x => x + ' engaged ' + t.v[x].win + ' of ' + t.v[x].settled + ' (' + Math.round(100 * t.v[x].win / t.v[x].settled) + '%)';
      const luck = A.length === 2 ? dialLuck_(t.v[A[0]].win, t.v[A[0]].settled, t.v[A[1]].win, t.v[A[1]].settled) : null;
      t.note = A.map(pc).join(', ') + '. ' + (luck === null ? '' : luck < 0.05 ? 'A gap this big is unlikely to be luck.' : 'Too close to call: this gap could be luck.');
    }
  });
  return T;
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

function dialStats_(rows, picks) {
  const G = { next: {}, way: {}, trk: {}, tch: {}, tty: {}, gap: {}, cad: {}, spd: {}, sit: {}, step: {}, type: {}, ch: {}, hr: {}, day: {} };
  const tz = Session.getScriptTimeZone();
  const tried = {};
  /* a text and an email sent together are one try: count it once, as a win if either got them engaged */
  const first = r => { const t = +new Date(r[1]), L = tried[r[2]] = tried[r[2]] || []; if (L.some(x => Math.abs(x - t) < 18e5)) return false; L.push(t); return true; };
  rows.slice().sort((a, b) => (dialWon_(b) || 0) - (dialWon_(a) || 0)).forEach(r => {
    const won = dialWon_(r);
    if (won === null || !dialMine_(r)) return;     // not known yet, or not sent by this dialer
    const add = (g, k) => { if (!k) return; const o = G[g][k] = G[g][k] || [0, 0, 0, 0, 0]; o[0] += won; o[1]++; o[5] = (o[5] || 0) + (r[24] === 'No' ? 1 : 0); o[2] += r[17] ? 1 : 0; o[3] += r[18] ? 1 : 0; o[4] += r[16] ? 1 : 0; };
    const d = new Date(r[1]), H = +Utilities.formatDate(d, tz, 'H');
    add('ch', r[4]);
    const tk = r[20], ans = r[22] === 'Answer', n = +r[22];
    if (r[33] && r[4] !== 'Call') { const nk = r[33] + ' · ' + (r[25] || r[8] || 'other'); add('next', nk); const o = G.next[nk]; o[6] = (o[6] || 0) + (dialMade_(r) ? 1 : 0); }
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
  Object.keys(G).forEach(g => { lite[g] = {}; Object.keys(G[g]).forEach(k => { lite[g][k] = G[g][k].slice(0, 5).concat(G[g][k][6] || 0); }); });
  const tests = dialTests_(rows, picks);
  lite.tests = tests;
  return { G: G, lite: lite, tests: tests };
}

function dialBoard_(name, st) {
  const L = { next: 'Move we needed and what we sent', way: 'Track and way closer', trk: 'Track', tch: 'Track and channel', tty: 'Track and kind of message', cad: 'Which try', gap: 'Days between tries', spd: 'How fast you answer', sit: 'Situation and version', step: 'What to send at each stage', type: 'Kind of message', ch: 'Text, email or call', hr: 'Time of day', day: 'Day of the week' }, out = [];
  Object.keys(L).forEach(g => Object.keys(st.G[g]).map(k => [k, st.G[g][k]])
    .sort((a, b) => (b[1][1] >= DIAL_MIN) - (a[1][1] >= DIAL_MIN) || b[1][0] / b[1][1] - a[1][0] / a[1][1])
    .forEach(x => out.push([L[g], dialCell_(x[0]), x[1][1], x[1][0], x[1][0] / x[1][1], x[1][2], x[1][3], x[1][4], x[1][5] || 0, x[1][1] >= DIAL_MIN ? 'Pattern, not a test' : 'Too early', '', '', '', '', '', g === 'next' ? x[1][6] || 0 : ''])));
  const T = [];
  Object.keys(st.tests).forEach(n => { const t = st.tests[n]; Object.keys(t.v).sort().forEach(x => { const z = t.v[x], u = v => v || 0; T.push(['Test: ' + n, 'Version ' + x, z.settled, z.win, z.settled ? z.win / z.settled : '', u(z.show), u(z.buy), '', '', t.pick ? 'You picked ' + t.pick : t.ready ? t.note : 'Running: ' + z.n + ' of ' + t.target, u(z.wait), u(z.check), u(z.unk), u(z.stop), u(z.appt), '']);
    T.push(['Test: ' + n, 'Version ' + x + ', unedited only', u(z.uset), u(z.uwin), z.uset ? z.uwin / z.uset : '', '', '', '', '', '', '', '', '', '', '', '']); }); });
  out.unshift.apply(out, T);
  const sh = dialTab_(name, DS_HEAD);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, DS_HEAD.length).clearContent();
  if (out.length) dialRoom_(sh, out.length);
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
