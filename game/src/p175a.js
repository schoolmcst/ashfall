/* ================================================================== 1.2.173 ONLINE + SOCIAL (items 1-7 of the owner's third 50)
   1 LOOKING FOR CREW: post "need 2 for squads" from the SOCIAL box; friends see it with a JOIN button (15 minutes).
   2 CHALLENGE A FRIEND: 1V1 on a friend row sends a duel invite; they get a toast, ACCEPT puts both in a private FFA
     (no bots, first to 10) that starts by itself once both are in.
   3 YOUR EMBLEM: draw a 16x16 pixel emblem (3 colours); it shows on your player card, next to your name on the
     scoreboard and online on everyone's scoreboard.
   4 COMMENDS: on the results screen give players FRIENDLY / SKILLED / TEAMWORK; online they count on their card,
     offline the bots commend you when you played well.
   5 READY CHECK in private matches: READY button, ticks on the player list; when everyone is ready it starts in 5 s.
   6 REMATCH vote on the results of a private match: a majority keeps the same map for the next one.
   7 FRIEND ACTIVITY: your mastery camos, prestige, level milestones and trophies go on your card; the SOCIAL box lists
     what your friends did. */
const P75 = { cards: {}, chSeen: {}, rdy: false, rdyT: 0, rm: 0, cmOut: [], cmDone: {}, cmGot: {}, duel: null, embC: {}, snapT: 0 };
const P75_LFM = ['QUICK PLAY', 'SQUADS', 'ZOMBIES', 'LAST TOKE', 'HORDE CO-OP', 'PRIVATE MATCH'];
const P75_CM = [['f', 'FRIENDLY', '#7dff9a'], ['s', 'SKILLED', '#ffd04a'], ['t', 'TEAMWORK', '#5ac8ff']];
if (!PROG.cmd) PROG.cmd = { f: 0, s: 0, t: 0 };
if (!Array.isArray(PROG.feed)) PROG.feed = [];
(function () {
  const st = document.createElement('style');
  st.textContent = `.p75emb{width:30px;height:30px;image-rendering:pixelated;vertical-align:middle;margin-right:6px;border:1px solid rgba(125,255,154,.35);background:rgba(0,0,0,.4)}
.p75embs{width:16px;height:16px;image-rendering:pixelated;vertical-align:-3px;margin-right:4px}
.p75cmc{font:700 10px var(--fb,sans-serif);letter-spacing:1px;color:#ffd04a;margin-left:6px;white-space:nowrap}
.p75box{margin:6px 0;padding:6px 8px;background:rgba(10,24,14,.7);border-left:3px solid #7dff9a;font:600 11px var(--fb,sans-serif)}
.p75box h5{margin:0 0 4px;font:700 11px var(--fh,sans-serif);letter-spacing:2px;color:#7dff9a}.p75box .r{display:flex;gap:6px;align-items:center;padding:2px 0}.p75box .r span{flex:1}.p75box small{opacity:.6}
#p75Emb{position:fixed;inset:0;z-index:340;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center}
#p75Emb .in{background:#0b130e;border-left:4px solid #7dff9a;padding:18px 20px;color:#e8ffe9;font:600 13px var(--fb,sans-serif);display:flex;gap:18px}
#p75Emb h3{margin:0 0 10px;font:700 20px var(--fh,sans-serif);letter-spacing:3px}
#p75Emb .gd{display:grid;grid-template-columns:repeat(16,22px);grid-template-rows:repeat(16,22px);gap:1px;background:#1a2a1e;border:1px solid #2a4a32;cursor:crosshair;user-select:none}
#p75Emb .gd i{display:block;background:#050805}#p75Emb .side{display:flex;flex-direction:column;gap:8px;min-width:180px}
#p75Emb .pal{display:flex;gap:6px}#p75Emb .pal b{width:34px;height:34px;border:2px solid #333;cursor:pointer;display:grid;place-items:center;font-size:10px}#p75Emb .pal b.on{border-color:#fff}
#p75Emb input[type=color]{width:100%;height:28px;border:0;background:none}
#p75Cm{margin-top:10px;padding:8px 10px;background:rgba(10,20,12,.85);border-left:3px solid #ffd04a}#p75Cm h5{margin:0 0 6px;font:700 12px var(--fh,sans-serif);letter-spacing:3px;color:#ffd04a}
#p75Cm .r{display:flex;gap:4px;align-items:center;padding:2px 0;font:600 12px var(--fb,sans-serif)}#p75Cm .r span{flex:1}#p75Cm button{font:700 10px var(--fb,sans-serif);letter-spacing:1px;padding:3px 7px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.18);color:#dfe;cursor:pointer}
#p75Cm button.on{background:#ffd04a;color:#000}#p75Cm button:disabled{opacity:.35}
#p75Rm{margin-left:8px}#p75Rdy.on{background:#7dff9a!important;color:#000!important}.pl-p .p75t{color:#7dff9a;font-weight:700;margin-left:4px}.pl-p .p75x{opacity:.35;margin-left:4px}`;
  document.head.appendChild(st);
})();

/* ---------- 3 emblem */
const p75EmbOk = e => !!(e && typeof e.p === 'string' && e.p.length === 256 && Array.isArray(e.c) && /[123]/.test(e.p));
function p75EmbUrl(e) {
  if (!p75EmbOk(e)) return '';
  const key = e.p + e.c.join(''); if (P75.embC[key]) return P75.embC[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d');
  for (let i = 0; i < 256; i++) { const v = +e.p[i]; if (!v) continue; g.fillStyle = e.c[v - 1] || '#fff'; g.fillRect((i % 16) * 2, (i >> 4) * 2, 2, 2); }
  const u = cv.toDataURL(); const ks = Object.keys(P75.embC); if (ks.length > 40) delete P75.embC[ks[0]]; return (P75.embC[key] = u);
}
// online form: three colours then 2 bits a pixel in hex
function p75EmbPack(e) {
  if (!p75EmbOk(e)) return undefined; let h = '';
  for (let i = 0; i < 256; i += 2) h += ((+e.p[i]) * 4 + (+e.p[i + 1])).toString(16);
  return e.c.map(c => String(c).replace('#', '').slice(0, 6)).join('') + h;
}
function p75EmbUnpack(s) {
  if (typeof s !== 'string' || s.length !== 146 || !/^[0-9a-f]+$/i.test(s)) return null;
  const c = [0, 1, 2].map(i => '#' + s.slice(i * 6, i * 6 + 6)); let p = '';
  for (let i = 18; i < 146; i++) { const v = parseInt(s[i], 16); p += (v >> 2) + '' + (v & 3); }
  return { p, c };
}
const P75_LEAF = (() => {   // the default emblem: a leaf
  const rows = ['0000000110000000', '0000000110000000', '0000001111000000', '0100001111000010', '0110011111100110', '0011011111101100', '0011111111111100', '0001111111111000',
    '0000111111110000', '1110011111100111', '0111111111111110', '0001111111111000', '0000011221100000', '0000000220000000', '0000000220000000', '0000000220000000'];
  return { p: rows.join(''), c: ['#4fd36a', '#8a5a2a', '#ffd04a'] };
})();
function p75EmbOpen() {
  const old = document.getElementById('p75Emb'); if (old) old.remove();
  const e = p75EmbOk(PROG.emb) ? { p: PROG.emb.p, c: PROG.emb.c.slice() } : { p: '0'.repeat(256), c: ['#7dff9a', '#ffffff', '#e8423a'] };
  let pen = 1, down = false; const px = e.p.split('');
  const d = document.createElement('div'); d.id = 'p75Emb';
  d.innerHTML = `<div class="in"><div><h3>YOUR EMBLEM</h3><div class="gd">${px.map((v, i) => `<i data-i="${i}"></i>`).join('')}</div></div>
<div class="side"><div style="letter-spacing:2px;color:#7dff9a">PAINT</div><div class="pal">${['', ...e.c].map((c, i) => `<b data-k="${i}" style="background:${i ? c : '#050805'}">${i ? '' : 'ERASE'}</b>`).join('')}</div>
${[0, 1, 2].map(i => `<label>COLOUR ${i + 1}<input type="color" data-c="${i}" value="${e.c[i]}"></label>`).join('')}
<button class="btn" data-e="leaf">USE THE LEAF</button><button class="btn" data-e="clear">CLEAR</button><div style="flex:1"></div>
<div style="display:flex;align-items:center;gap:8px"><img class="p75emb" id="p75EmbPv" style="width:64px;height:64px"><small>Shows on your card and the scoreboard</small></div>
<button class="btn primary" data-e="save">SAVE</button><button class="btn" data-e="close">CANCEL</button></div></div>`;
  document.body.appendChild(d);
  const cells = [...d.querySelectorAll('.gd i')];
  const paint = () => { cells.forEach((c, i) => { const v = +px[i]; c.style.background = v ? e.c[v - 1] : '#050805'; }); const pv = d.querySelector('#p75EmbPv'); const u = p75EmbUrl({ p: px.join(''), c: e.c }); pv.src = u || ''; pv.style.visibility = u ? '' : 'hidden'; };
  const set = el => { const i = el && el.dataset && el.dataset.i; if (i === undefined) return; px[+i] = String(pen); paint(); };
  const gd = d.querySelector('.gd');
  gd.onpointerdown = ev => { down = true; set(ev.target); }; gd.onpointerover = ev => { if (down) set(ev.target); }; window.addEventListener('pointerup', () => { down = false; }, { once: false });
  d.querySelectorAll('.pal b').forEach(b => b.onclick = () => { pen = +b.dataset.k; d.querySelectorAll('.pal b').forEach(x => x.classList.toggle('on', x === b)); });
  d.querySelector('.pal b[data-k="1"]').classList.add('on');
  d.querySelectorAll('[data-c]').forEach(inp => { inp.onkeydown = ev => ev.stopPropagation(); inp.oninput = () => { e.c[+inp.dataset.c] = inp.value; d.querySelector(`.pal b[data-k="${+inp.dataset.c + 1}"]`).style.background = inp.value; paint(); }; });
  d.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
    const k = b.dataset.e; try { sfx.ui(); } catch (er) {}
    if (k === 'leaf') { P75_LEAF.p.split('').forEach((v, i) => { px[i] = v; }); P75_LEAF.c.forEach((c, i) => { e.c[i] = c; d.querySelector(`[data-c="${i}"]`).value = c; d.querySelector(`.pal b[data-k="${i + 1}"]`).style.background = c; }); paint(); }
    else if (k === 'clear') { px.fill('0'); paint(); }
    else if (k === 'save') { const ne = { p: px.join(''), c: e.c.slice() }; PROG.emb = p75EmbOk(ne) ? ne : null; saveProg(); d.remove(); toast2(PROG.emb ? 'EMBLEM SAVED' : 'EMBLEM REMOVED'); try { if (typeof renderMenuCard === 'function') renderMenuCard(); } catch (er) {} }
    else d.remove();
  });
  paint();
}
window.P75_EMB = p75EmbOpen;
{ const _pc = playerCard; playerCard = function (st) {
  let h = _pc.apply(this, arguments); const u = p75EmbUrl(PROG.emb);
  const n = (PROG.cmd.f | 0) + (PROG.cmd.s | 0) + (PROG.cmd.t | 0);
  if (u) h = `<img class="p75emb" src="${u}" title="YOUR EMBLEM">` + h;
  if (n) h += `<span class="p75cmc" title="FRIENDLY ${PROG.cmd.f | 0} · SKILLED ${PROG.cmd.s | 0} · TEAMWORK ${PROG.cmd.t | 0}">★ ${n} COMMEND${n === 1 ? '' : 'S'}</span>`;
  return h;
}; }
{ const _nh = nameHtml; nameHtml = function (en) {
  const h = _nh.apply(this, arguments); let u = '';
  try { u = en && en.isPlayer ? p75EmbUrl(PROG.emb) : en && en.p75eb ? p75EmbUrl(en.p75eb) : ''; } catch (e) {}
  return u ? `<img class="p75embs" src="${u}">` + h : h;
}; }

/* ---------- 1 + 7 the friend card */
{ const _mc = socMyCard; socMyCard = function () {
  const c = _mc.apply(this, arguments);
  if (P75.lf && Date.now() - P75.lf.t < 15 * 60000) c.lf = [P75.lf.m, P75.lf.n];
  c.af = PROG.feed.slice(-5);
  c.cm = [PROG.cmd.f | 0, PROG.cmd.s | 0, PROG.cmd.t | 0];
  const eb = p75EmbPack(PROG.emb); if (eb) c.eb = eb;
  return c;
}; }
{ const _sp = socPeek; socPeek = async function (code) {
  const r = await _sp.apply(this, arguments);
  try { if (r && r.card && r.card.card) P75.cards[cleanFcode(code)] = { card: r.card.card, t: Date.now() }; } catch (e) {}
  return r;
}; }
function p75FriendCard(f) { const o = P75.cards[f.c]; return o && f.on ? o.card : null; }
const p75Ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 60 ? 'JUST NOW' : s < 3600 ? Math.floor(s / 60) + 'M AGO' : s < 86400 ? Math.floor(s / 3600) + 'H AGO' : Math.floor(s / 86400) + 'D AGO'; };
function p75SocialExtra() {
  const lf = P75.lf && Date.now() - P75.lf.t < 15 * 60000 ? P75.lf : null;
  const posts = FRIENDS.map(f => { const c = p75FriendCard(f); return c && Array.isArray(c.lf) ? { f, m: String(c.lf[0]).slice(0, 20), n: clamp(+c.lf[1] | 0, 1, 5) } : null; }).filter(Boolean);
  let h = `<div class="p75box"><h5>LOOKING FOR CREW</h5>` +
    `<div class="r"><span>${lf ? `YOU: NEED ${lf.n} FOR ${lf.m}` : 'Tell friends you want players'}</span>${lf ? '<button class="mini" data-p75lf="off">STOP</button>' : ''}<button class="mini" data-p75lf="m">${P75_LFM[P75.lfm | 0]}</button><button class="mini" data-p75lf="n">NEED ${P75.lfn || 2}</button>${lf ? '' : '<button class="mini fr-join" data-p75lf="post">POST</button>'}</div>` +
    posts.map(p => `<div class="r"><span><b>${p.f.n}</b> needs ${p.n} for ${p.m}</span><button class="mini fr-join" data-p75lfj="${p.f.c}">JOIN</button></div>`).join('') + `</div>`;
  const acts = [];
  for (const f of FRIENDS) { const o = P75.cards[f.c]; if (o && Array.isArray(o.card.af)) for (const a of o.card.af.slice(-5)) if (Array.isArray(a) && +a[0] > 0) acts.push([+a[0], f.n, String(a[1]).slice(0, 60)]); }
  acts.sort((a, b) => b[0] - a[0]);
  if (acts.length) h += `<div class="p75box"><h5>FRIEND ACTIVITY</h5>${acts.slice(0, 6).map(a => `<div class="r"><span><b>${a[1]}</b> ${a[2]}</span><small>${p75Ago(a[0])}</small></div>`).join('')}</div>`;
  h += `<div class="p75box"><div class="r"><span>YOUR EMBLEM</span>${p75EmbUrl(PROG.emb) ? `<img class="p75embs" src="${p75EmbUrl(PROG.emb)}">` : ''}<button class="mini" data-p75emb="1">EDIT EMBLEM</button></div></div>`;
  return h;
}
{ const _sh = socialHtml; socialHtml = function () {
  let h = _sh.apply(this, arguments);
  h = h.replace(/(<button class="mini fr-inv" data-fi="(\d+)" (disabled)? ?[^>]*>[^<]*<\/button>)/g, (m, all, i, dis) => all + `<button class="mini fr-inv" data-p75ch="${i}" ${dis || ''} title="Challenge them to a 1v1">1V1</button>`);
  return p75SocialExtra() + h;
}; }
{ const _pw = partyWire; partyWire = function () {
  _pw.apply(this, arguments);
  for (const b of document.querySelectorAll('[data-p75ch]')) b.onclick = () => { sfx.ui(); p75Challenge(FRIENDS[+b.dataset.p75ch].c); };
  for (const b of document.querySelectorAll('[data-p75lfj]')) b.onclick = () => { sfx.ui(); partyJoin(b.dataset.p75lfj); };
  for (const b of document.querySelectorAll('[data-p75emb]')) b.onclick = () => { sfx.ui(); p75EmbOpen(); };
  for (const b of document.querySelectorAll('[data-p75lf]')) b.onclick = () => { sfx.ui(); p75Lf(b.dataset.p75lf); };
}; }
function p75Lf(k) {
  if (k === 'm') P75.lfm = ((P75.lfm | 0) + 1) % P75_LFM.length;
  else if (k === 'n') P75.lfn = (P75.lfn || 2) % 5 + 1;
  else if (k === 'post') { P75.lf = { m: P75_LFM[P75.lfm | 0], n: P75.lfn || 2, t: Date.now() }; toast2('POSTED: NEED ' + P75.lf.n + ' FOR ' + P75.lf.m); }
  else if (k === 'off') P75.lf = null;
  if (P75.lf && k !== 'off' && k !== 'post') P75.lf = { m: P75_LFM[P75.lfm | 0], n: P75.lfn || 2, t: P75.lf.t };
  try { partyRender(); } catch (e) {}
}

/* ---------- 2 challenge a friend */
async function p75Challenge(code) {
  code = cleanFcode(code); if (code.length !== 6 || P75.duel) return;
  const f = FRIENDS.find(x => x.c === code), room = 'duel' + Math.random().toString(36).slice(2, 8);
  P75.duel = { room, code, t: performance.now(), host: true };
  toast2('1V1 CHALLENGE SENT TO ' + (f ? f.n : code));
  p75DuelGo(room, true);
  const r = await socPeek(code, { ch: room });
  if (!r) { toast2((f ? f.n : code) + ' IS NOT ONLINE'); return; }
  for (let i = 0; i < 300; i++) { await new Promise(res => setTimeout(res, 100)); if (r.room.closed || !P75.duel || P75.duel.room !== room) break; if (NET.priv && NET.priv.started) break; }
  r.room.leave();
}
function p75DuelGo(room, host) {
  const old = Object.assign({}, PRIVCFG);
  if (host) PRIVCFG = privClean({ md: 'ffa', mp: 'random', b: 0, tl: 10, sc: 10 });
  if (!host) P75.duel = { room, t: performance.now(), host: false };
  try { leaveGame(); } catch (e) {}
  NET.code = room; LOBBY.mode = 'offa';
  try { netGo('code'); } finally { if (host) { PRIVCFG = old; privSave(); } }
}
function p75ChallengeToast(code, n, room) {
  const t = document.createElement('div'); t.className = 'fr-toast';
  t.innerHTML = `<b>1V1 CHALLENGE</b><span>${n} challenges you to a duel · first to 10</span><div><button class="mini" data-ch="1">ACCEPT</button><button class="mini" data-ch="0">NOT NOW</button></div>`;
  for (const b of t.querySelectorAll('[data-ch]')) b.onclick = () => { if (b.dataset.ch === '1') { try { sfx.streak(); } catch (e) {} p75DuelGo(room, false); } t.remove(); };
  document.body.appendChild(t); try { sfx.ui(); } catch (e) {} setTimeout(() => t.remove(), 30000);
}
window.P75_CHTOAST = p75ChallengeToast;

/* ---------- 4 commends */
function p75CmHtml() {
  const others = (M.entries || []).filter(en => !en.isPlayer).sort((a, b) => b.score - a.score || b.kills - a.kills).slice(0, 6);
  if (!others.length || M.mode === 'surv' || M.mode === 'zomb' || M.mode === 'range') return '';
  const key = (M.online ? NET.ep : M.p75id) + '|';
  return `<div id="p75Cm"><h5>COMMEND A PLAYER</h5>${others.map(en => { const k = key + en.name, got = P75.cmDone[k]; return `<div class="r"><span>${nameHtml(en)}</span>${P75_CM.map(([c, l]) => `<button data-p75cm="${c}" data-n="${String(en.name).replace(/"/g, '')}" class="${got === c ? 'on' : ''}" ${got && got !== c ? 'disabled' : ''}>${l}</button>`).join('')}</div>`; }).join('')}</div>`;
}
function p75CmWire(box) {
  for (const b of box.querySelectorAll('[data-p75cm]')) b.onclick = () => {
    const k = (M.online ? NET.ep : M.p75id) + '|' + b.dataset.n; if (P75.cmDone[k]) return;
    P75.cmDone[k] = b.dataset.p75cm; try { sfx.ui(); } catch (e) {}
    if (M.online) { P75.cmOut.push([b.dataset.n, b.dataset.p75cm, NET.ep, Date.now()]); P75.cmOut = P75.cmOut.slice(-8); }
    toast2('YOU COMMENDED ' + b.dataset.n.toUpperCase() + ': ' + P75_CM.find(x => x[0] === b.dataset.p75cm)[1]);
    p75CmRender();
  };
}
function p75CmRender() {
  const res = $('results'); if (!res) return; let box = $('p75Cm');
  const h = p75CmHtml(); if (!h) { if (box) box.remove(); return; }
  const tmp = document.createElement('div'); tmp.innerHTML = h; const nb = tmp.firstChild;
  if (box) box.replaceWith(nb); else { const at = $('resMine'); (at && at.parentNode ? at.parentNode : (res.querySelector('.res-body') || res)).appendChild(nb); }
  p75CmWire(nb);
}
function p75GotCommend(from, k) {
  if (!PROG.cmd[k] && PROG.cmd[k] !== 0) return;
  PROG.cmd[k] = (PROG.cmd[k] | 0) + 1; saveProg();
  toast2(String(from).toUpperCase() + ' COMMENDED YOU: ' + P75_CM.find(x => x[0] === k)[1]);
}
// offline: the bots commend you when you played well
function p75BotCommends(won) {
  if (M.online || !M.entries || M.mode === 'surv' || M.mode === 'zomb' || M.mode === 'range' || M.mode === 'camp') return [];
  const me = M.me || {}, bots = M.entries.filter(en => !en.isPlayer), out = [];
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  if (!bots.length) return out;
  const top = M.entries.slice().sort((a, b) => b.score - a.score)[0] === me;
  if ((MS.kills >= 12 || top) && Math.random() < 0.8) out.push([pick(bots).name, 's']);
  const mates = bots.filter(en => M.def.teams && en.team === M.myTeam);
  if (won > 0 && mates.length && Math.random() < 0.6) out.push([pick(mates).name, 't']);
  if (Math.random() < 0.25) out.push([pick(bots).name, 'f']);
  return out;
}
{ const _sr = showResults; showResults = function (winner, won) {
  M.p75id = (M.p75id || 0) + 1;
  const r = _sr.apply(this, arguments);
  try { p75CmRender(); p75RmRender(); } catch (e) {}
  try { const got = p75BotCommends(won); got.forEach((g, i) => setTimeout(() => p75GotCommend(g[0], g[1]), 1500 + i * 1300)); P75.lastBot = got; } catch (e) {}
  return r;
}; }

/* ---------- 5 ready check + 6 rematch (presence x5) */
function p75Pres() {
  const o = {};
  if (NET.priv && !NET.priv.pub && !NET.priv.started && P75.rdy) o.rd = 1;
  if (P75.rm) o.rm = P75.rm;
  const cm = P75.cmOut.filter(c => Date.now() - c[3] < 30000).map(c => c.slice(0, 3)); if (cm.length) o.cm = cm;
  const eb = p75EmbPack(PROG.emb); if (eb) o.eb = eb;
  return Object.keys(o).length ? o : undefined;
}
function p75Read(R, pr) {
  const x = pr.x5 || {};
  R.p75rd = !!x.rd; R.p75rm = +x.rm || 0;
  if (R.entry) { const e = x.eb ? p75EmbUnpack(x.eb) : null; R.entry.p75eb = e && p75EmbOk(e) ? e : null; }
  if (Array.isArray(x.cm)) for (const c of x.cm.slice(0, 8)) {
    if (!Array.isArray(c) || cleanNick(c[0]) !== NET.nick || !P75_CM.some(k => k[0] === c[1])) continue;
    const key = cleanNick(R.entry && R.entry.name) + '|' + c[2]; if (P75.cmGot[key]) continue;
    P75.cmGot[key] = 1; p75GotCommend(cleanNick(R.entry && R.entry.name), c[1]);
  }
}
function p75Humans() { const L = []; for (const R of NET.rem.values()) if (!R.isBot) L.push(R); return L; }
function p75ReadyCount() { const h = p75Humans(); return { n: (P75.rdy ? 1 : 0) + h.filter(R => R.p75rd).length, of: 1 + h.length }; }
{ const _rp = renderPlobby; renderPlobby = function (full) {
  _rp.apply(this, arguments);
  if (!NET.priv || NET.priv.pub) return;
  try {
    const rows = [...document.querySelectorAll('#plPlayers .pl-p')], pl = privPlayers();
    rows.forEach((el, i) => { const p = pl[i]; if (!p) return; const R = p.me ? null : [...NET.rem.values()].find(r => !r.isBot && r.entry.name === p.name); const ok = p.me ? P75.rdy : !!(R && R.p75rd); el.insertAdjacentHTML('beforeend', ok ? '<span class="p75t">✔ READY</span>' : '<span class="p75x">NOT READY</span>'); });
    let b = $('p75Rdy'); const sb = $('plStart');
    if (!b && sb) { b = document.createElement('button'); b.id = 'p75Rdy'; b.className = 'btn'; sb.parentNode.insertBefore(b, sb); b.onclick = () => { P75.rdy = !P75.rdy; P75.rdyT = 0; try { sfx.ui(); } catch (e) {} renderPlobby(false); }; }
    if (b) { b.textContent = P75.rdy ? '✔ READY' : 'READY UP'; b.classList.toggle('on', P75.rdy); }
    const c = p75ReadyCount();
    if (sb && privHost() && !NET.priv.started) sb.textContent = P75.rdyT > 0 ? `ALL READY · STARTING IN ${Math.ceil(P75.rdyT)}` : `START MATCH · ${c.n}/${c.of} READY`;
  } catch (e) {}
}; }
function p75ReadyTick(dt) {
  if (!NET.priv || NET.priv.pub || NET.priv.started) { P75.rdy = false; P75.rdyT = 0; return; }
  if (!privHost() || !NET.teamSet) return;
  const c = p75ReadyCount();
  if (c.of >= 2 && c.n >= c.of) { if (!(P75.rdyT > 0)) { P75.rdyT = 5; toast2('EVERYONE IS READY · STARTING IN 5'); } P75.rdyT -= dt; if (P75.rdyT <= 0) { P75.rdyT = 0; privStart(); } }
  else P75.rdyT = 0;
}
// duels start themselves once both players are in
function p75DuelTick() {
  const d = P75.duel; if (!d) return;
  if (performance.now() - d.t > 120000 || (NET.priv && NET.priv.started)) { P75.duel = null; return; }
  if (d.host && NET.priv && !NET.priv.started && privHost() && NET.teamSet && p75Humans().length >= 1) { P75.duel = null; toast2('YOUR OPPONENT IS HERE · FIGHT'); privStart(); }
}
function p75RmCount() { const h = p75Humans(), ep = P75.rm || NET.ep; return { n: (P75.rm ? 1 : 0) + h.filter(R => R.p75rm && (R.p75rm === ep || R.p75rm === NET.ep || R.p75rm === NET.ep - 1)).length, of: 1 + h.length }; }
const p75RmPass = () => { const c = p75RmCount(); return c.n > c.of / 2; };
function p75RmRender() {
  const old = $('p75Rm'); if (!(M.online && NET.priv && !NET.priv.pub)) { if (old) old.remove(); return; }
  let b = old; if (!b) { b = document.createElement('button'); b.id = 'p75Rm'; b.className = 'btn'; const at = $('resLobby'); if (at && at.parentNode) at.parentNode.insertBefore(b, at); b.onclick = () => { P75.rm = P75.rm ? 0 : NET.ep; try { sfx.ui(); } catch (e) {} p75RmRender(); }; }
  const c = p75RmCount(); b.textContent = (P75.rm ? '✔ ' : '') + `REMATCH · ${c.n}/${c.of}`; b.classList.toggle('primary', !!P75.rm);
}
{ const _mw = mvWinner; mvWinner = function () {
  if (M.online && NET.priv && !NET.priv.pub && (P75.rm || p75Humans().some(R => R.p75rm)) && p75RmPass()) { P75.rm = 0; try { toast2('REMATCH · SAME MAP'); } catch (e) {} return curMap; }
  P75.rm = 0; return _mw.apply(this, arguments);
}; }

/* ---------- 7 activity feed (looks for changes every 4 s) */
function p75FeedAdd(s) { PROG.feed.push([Date.now(), s]); PROG.feed = PROG.feed.slice(-12); saveProg(); }
function p75Snap() {
  const m = Object.keys(PROG.owned || {}).filter(k => /^g_(gold|diamond|nova)@/.test(k)).sort();
  return { m, pres: PROG.pres | 0, lv: typeof lvlInfo === 'function' ? lvlInfo(PROG.xp).l : 0, ach: Object.keys(PROG.ach || {}).sort() };
}
function p75FeedScan() {
  const now = p75Snap(), old = PROG.p75snap;
  PROG.p75snap = now;
  if (!old) { saveProg(); return; }
  for (const k of now.m) if (!old.m.includes(k)) { const [cid, gun] = k.split('@'); p75FeedAdd(`unlocked ${(COS[cid] && COS[cid].name) || cid.toUpperCase()} on the ${(ARM[gun] && ARM[gun].name) || gun}`); }
  if (now.pres > old.pres) p75FeedAdd('reached PRESTIGE ' + now.pres);
  else if (Math.floor(now.lv / 10) > Math.floor(old.lv / 10)) p75FeedAdd('reached LEVEL ' + Math.floor(now.lv / 10) * 10);
  for (const k of now.ach) if (!old.ach.includes(k)) { const a = (typeof ACH !== 'undefined' ? ACH : []).find(x => x.id === k); if (a && !a.secret) p75FeedAdd('earned the trophy ' + a.n); }
  if (JSON.stringify(old) !== JSON.stringify(now)) saveProg();
}

/* ---------- ticks */
setInterval(() => {
  try {
    if (SOC.inbox && !SOC.inbox.closed) for (const p of SOC.inbox.peers()) {
      const pi = p.presence; if (p.sameTab || !pi || typeof pi.ch !== 'string' || !/^duel[a-z0-9]{3,8}$/.test(pi.ch)) continue;
      const c = cleanFcode(pi.c); if (c.length !== 6 || !FRIENDS.some(f => f.c === c) || Date.now() - (P75.chSeen[c] || 0) < 40000) continue;
      if (typeof lnBlocked === 'function' && lnBlocked(cleanNick(pi.n), c)) continue;
      P75.chSeen[c] = Date.now(); p75ChallengeToast(c, cleanNick(pi.n), pi.ch);
    }
  } catch (e) {}
  try { if ((P75.snapT -= 0.5) <= 0) { P75.snapT = 4; p75FeedScan(); } } catch (e) {}
  try { p75ReadyTick(0.5); p75DuelTick(); } catch (e) {}
  try { if (curScreen === 'results' && M.online && NET.priv && !NET.priv.pub) p75RmRender(); } catch (e) {}
}, 500);
window.P75_GET = () => P75;
