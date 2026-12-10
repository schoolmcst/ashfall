/* ================================================================== THE MENU BOARD (1.2.178): the GAME MODE and PLAYLIST
   screens as one three-column board (owner: "make a game mode menu like this but with our own spin").
   Left: categories - FEATURED, PINNED, CLASSICS, ASHFALL ORIGINALS, RANKED, SOLO, THE FULL MENU (1.2.179 split).
   Middle: the modes of that category (the old cards, restyled into rows; the old click handlers are kept, so every
   earlier wrapper - p73 HIGH NOON card, p74 pins - still works). Right: the "strain label" for the highlighted mode
   (map picture, badge, description, players, rules, STRENGTH pips PACE / TEAMWORK / CHAOS, your record in it).
   Search box (/ to focus), Q/E or LB/RB = category, F = pin, Enter/A = pick, Esc/B = back.
   The layout is built once inside the existing #modes / #playlist panels; mmRefresh runs after every render. */
var MM = { cat: {}, hi: {}, q: '', key: '' };
const MM_CATS = [
  { id: 'feat',  n: 'FEATURED',          t: 'HOT BOX · EVENTS · WEEKLY', c: '#ff8a3d' },
  { id: 'pin',   n: 'PINNED',            t: 'YOUR FAVOURITES',            c: '#ffffff' },
  { id: 'core',  n: 'CLASSICS',          t: 'THE MODES YOU KNOW',         c: '#7dff9a' },
  { id: 'side',  n: 'PARTY MODES',       t: 'SIDE MODES · SILLY RULES',   c: '#4fd1c5' },
  { id: 'orig',  n: 'ASHFALL ORIGINALS', t: 'ONLY IN THIS GAME',          c: '#c48bff' },
  { id: 'rnk',   n: 'RANKED',          t: 'EVERY ROUND COUNTS',         c: '#ff5d73' },
  { id: 'solo',  n: 'SOLO',            t: 'JUST YOU',                   c: '#8ab4ff' },
  { id: 'all',   n: 'THE FULL MENU',   t: 'EVERY MODE',                 c: '#b9d8c2' },
];
// CLASSICS = only the full standard modes (TDM, FFA, S&D, HARDPOINT, CTF, TURF WAR = domination, BAGGED UP = kill confirmed);
// PARTY MODES = the side modes (prop hunt, gun game, one in the chamber, headshots, knives, sharpshooter, CONTACT HIGH, BACK ALLEY 2v2); ASHFALL ORIGINALS = modes made for this game; FEATURED = HOT BOX, HIGH NOON, the mode of the week, a live event
const MM_OF = { tdm: 'core', ffa: 'core', hp: 'core', dom: 'core', kc: 'core', ctf: 'core', snd: 'core',
  gf: 'side', gun: 'side', oic: 'side', hso: 'side', kf: 'side', ss: 'side', inf: 'side', ph: 'side',
  ru: 'orig', pp: 'orig', plug: 'orig', heist: 'orig', grow: 'orig', hk: 'orig',
  hbx: 'feat', noon: 'feat', f_week: 'feat', f_event: 'feat', surv: 'solo' };
// STRENGTH: pace, teamwork, chaos (1-5 leaves)
const MM_STR = { tdm: [4, 3, 3], hbx: [5, 2, 5], ffa: [4, 1, 4], gun: [4, 1, 4], hp: [3, 5, 3], ctf: [3, 5, 3], kc: [4, 4, 3], dom: [3, 4, 3],
  ru: [3, 4, 3], pp: [4, 2, 4], ph: [2, 3, 4], oic: [3, 1, 3], hso: [3, 1, 2], kf: [5, 1, 5], plug: [3, 5, 3], heist: [3, 5, 3], grow: [2, 4, 3],
  inf: [4, 3, 5], gf: [2, 5, 2], snd: [2, 5, 2], ss: [4, 2, 4], hk: [4, 3, 4], surv: [3, 1, 4], noon: [2, 1, 2] };
const MM_NEW = ['hbx'];
const mmBase = k => { if (k === 'noon' || /^f_/.test(k)) return k; const d = MODES[k]; if (!d) return k; if (d.online) { const s = k.replace(/^[or]/, ''); return MM_OF[s] || MODES[s] ? s : (d.base || s); } return k; };
function mmCatOf(k) { if (/^r/.test(k) && MODES[k] && MODES[k].online) return 'rnk'; return MM_OF[mmBase(k)] || 'orig'; }
const mmKey = b => b.dataset.mode || b.dataset.pl || (b.dataset.noon !== undefined ? 'noon' : b.dataset.mmf ? 'f_' + b.dataset.mmf : '');
const mmGrid = id => $(id === 'modes' ? 'modeGrid' : 'plGrid');
function mmPins() { return Array.isArray(S.pinModes) ? S.pinModes : (S.pinModes = []); }
function mmIn(cat, k) { if (cat === 'all') return true; if (cat === 'pin') return mmPins().includes(k); return mmCatOf(k) === cat; }
function mmMatch(b, k) { const q = MM.q.trim().toUpperCase(); if (!q) return true; const d = MODES[k]; return ((d ? d.name + ' ' + d.short : '') + ' ' + b.textContent).toUpperCase().includes(q); }

function mmDress(id) {
  const el = $(id); if (!el) return null; const pan = el.querySelector('.panel'); if (!pan) return null;
  if (!pan._mm) {
    pan._mm = 1; pan.classList.add('mm'); pan.dataset.mm = id;
    const grid = mmGrid(id); grid.removeAttribute('style'); grid.classList.add('mm-list');
    const cols = document.createElement('div'); cols.className = 'mm-cols';
    const cats = document.createElement('div'); cats.className = 'mm-cats';
    const info = document.createElement('div'); info.className = 'mm-info';
    const mid = document.createElement('div'); mid.className = 'mm-mid';
    const bulk = document.createElement('div'); bulk.className = 'mm-bulk';
    grid.before(cols); cols.append(cats, mid, info); mid.append(bulk, grid);
    bulk.addEventListener('click', e => { const b = e.target.closest('[data-mmbulk]'); if (b) mmBulk(id, b.dataset.mmbulk); });
    const h = pan.querySelector('h2'); const sr = document.createElement('label'); sr.className = 'mm-q';
    sr.innerHTML = `<input type="text" spellcheck="false" placeholder="SEARCH MODES" aria-label="Search modes"><i>/</i>`; h.after(sr);
    const inp = sr.querySelector('input'); inp.oninput = () => { MM.q = inp.value; mmRefresh(id); };
    inp.onkeydown = e => { if (e.key === 'Escape' && inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; MM.q = ''; mmRefresh(id); }
      if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); const f = [...grid.children].find(b => b.style.display !== 'none'); if (f) f.focus(); } };
    const foot = document.createElement('div'); foot.className = 'cod-foot mm-foot'; pan.appendChild(foot);
    const acts = pan.querySelector('.actions'); if (acts) { acts.classList.add('mm-acts'); foot.appendChild(acts); }
    const hint = document.createElement('div'); hint.className = 'mm-hint'; foot.prepend(hint);
    cats.addEventListener('mouseover', e => { const b = e.target.closest('[data-mmc]'); if (b) mmSetCat(id, b.dataset.mmc); });
    cats.addEventListener('focusin', e => { const b = e.target.closest('[data-mmc]'); if (b) mmSetCat(id, b.dataset.mmc); });
    cats.addEventListener('click', e => { const b = e.target.closest('[data-mmc]'); if (!b) return; mmSetCat(id, b.dataset.mmc); const f = [...grid.children].find(x => x.style.display !== 'none'); if (f && document.body.classList.contains('padnav')) f.focus(); });
    const hov = e => { const b = e.target.closest('.mode-card'); if (b && b.parentElement === grid && MM.hi[id] !== mmKey(b)) { MM.hi[id] = mmKey(b); mmInfo(id); } };
    grid.addEventListener('mouseover', hov); grid.addEventListener('focusin', hov);
    info.addEventListener('click', e => { const g = e.target.closest('[data-mmgo]'); if (!g) return; const b = mmRow(id, g.dataset.mmgo); if (b) b.click(); });
    info.addEventListener('click', e => { const g = e.target.closest('[data-mmplay]'); if (!g) return; const k = g.dataset.mmplay; try { sfx.ui(); } catch (er) {} LOBBY.mode = k; saveLobby(); quickPlay([k]); });
    // GAME MODE screen: the lobby only plays modes on your playlist, so a picked online mode joins it (at the front)
    if (id === 'modes') grid.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b) return; const k = b.dataset.mode;
      if (MODES[k] && MODES[k].online && !playlist().includes(k)) { LOBBY.playlist = [k, ...playlist().filter(x => x !== k)]; } }, true);
  }
  return pan;
}
function mmRow(id, k) { const g = mmGrid(id); return g ? [...g.children].find(b => mmKey(b) === k) : null; }
function mmSetCat(id, c) { if (MM.cat[id] === c) return; MM.cat[id] = c; sfx.ui && sfx.ui(); mmRefresh(id); }
function mmCycle(id, d) {
  const g = mmGrid(id), keys = [...g.children].map(mmKey).filter(Boolean);
  const L = MM_CATS.filter(c => keys.some(k => mmIn(c.id, k))).map(c => c.id);
  const i = L.indexOf(MM.cat[id]); MM.cat[id] = L[(i + d + L.length) % L.length]; MM.q = ''; const inp = $(id).querySelector('.mm-q input'); if (inp) inp.value = '';
  try { sfx.ui(); } catch (e) {} mmRefresh(id);
  const f = [...g.children].find(x => x.style.display !== 'none'); if (f) f.focus();
}
function mmOpen(id) {
  // land on the category of the selected mode
  const g = mmGrid(id); if (!g) return; MM.q = ''; const inp = $(id).querySelector('.mm-q input'); if (inp) inp.value = '';
  const on = g.querySelector('.on'), k = on ? mmKey(on) : '';
  if (id === 'playlist') { MM.cat[id] = 'feat'; MM.hi[id] = ''; return; }   // the playlist opens on FEATURED
  MM.cat[id] = k ? (mmPins().includes(k) ? 'pin' : mmCatOf(k)) : 'core'; MM.hi[id] = k;
}
function mmRefresh(id) {
  const pan = mmDress(id); if (!pan) return; const g = mmGrid(id), rows = [...g.children], keys = rows.map(mmKey);
  const searching = !!MM.q.trim();
  const present = MM_CATS.filter(c => keys.some(k => k && mmIn(c.id, k)));
  if (!present.some(c => c.id === MM.cat[id])) MM.cat[id] = (present.find(c => c.id !== 'pin') || present[0] || { id: 'all' }).id;
  const cat = searching ? 'all' : MM.cat[id];
  // left column
  const cats = pan.querySelector('.mm-cats');
  const ch = present.map(c => { const n = keys.filter(k => k && mmIn(c.id, k)).length;
    return `<button class="mm-cat${c.id === cat ? ' on' : ''}" data-mmc="${c.id}" style="--mc:${c.c}"><b>${c.n}</b><small>${c.t}</small><em>${n}</em></button>`; }).join('');
  if (cats._h !== ch) { const had = cats.contains(document.activeElement) ? document.activeElement.dataset.mmc : null; cats._h = ch; cats.innerHTML = ch; if (had) { const b = cats.querySelector(`[data-mmc="${had}"]`); if (b) b.focus(); } }
  // middle column: show/hide the old cards, add the row extras
  const cc = MM_CATS.find(c => c.id === cat) || MM_CATS[0];
  pan.style.setProperty('--mc', cc.c);
  let shown = 0;
  for (const b of rows) {
    const k = mmKey(b); if (!k) continue; const vis = mmIn(cat, k) && mmMatch(b, k); b.style.display = vis ? '' : 'none'; if (vis) shown++;
    b.style.setProperty('--rc', (MM_CATS.find(c => c.id === mmCatOf(k)) || cc).c);
    let x = b.querySelector('.mm-x'); if (!x) { x = document.createElement('small'); x.className = 'mm-x'; b.appendChild(x); }
    x.textContent = mmSize(k);
    const nb = b.querySelector(':scope>b'); if (nb && /^ONLINE /.test(nb.textContent)) nb.textContent = nb.textContent.replace(/^ONLINE /, '');
    b.classList.toggle('mm-new', MM_NEW.includes(mmBase(k)));
    if (id === 'modes' && MODES[k]) {   // pin star on the game mode screen too (the playlist has p74's)
      let s = b.querySelector('.p74pin'); if (!s) { s = document.createElement('span'); s.className = 'p74pin'; s.title = 'Pin this mode';
        s.onclick = ev => { ev.stopPropagation(); ev.preventDefault(); mmPin(id, k); }; b.appendChild(s); }
      const on = mmPins().includes(k); s.classList.toggle('on', on); if (s._on !== on) { s._on = on; s.textContent = on ? '★' : '☆'; }
    }
  }
  let em = g.querySelector('.mm-empty'); if (!shown) { if (!em) { em = document.createElement('div'); em.className = 'mm-empty'; g.appendChild(em); } em.textContent = searching ? `NOTHING ON THE MENU MATCHES "${MM.q.trim().toUpperCase()}"` : 'NOTHING HERE YET'; } else if (em) em.remove();
  // playlist: ADD ALL / REMOVE ALL for the category shown
  const bulk = pan.querySelector('.mm-bulk');
  if (bulk) { const L = mmBulkKeys(id, cat), inn = L.filter(k => playlist().includes(k)).length;
    const bh = id === 'playlist' && L.length > 1 ? `<span><b style="color:${cc.c}">${searching ? 'SEARCH' : cc.n}</b> · ${inn} OF ${L.length} IN YOUR PLAYLIST</span><button class="mini" data-mmbulk="add"${inn === L.length ? ' disabled' : ''}>ADD ALL</button><button class="mini" data-mmbulk="clr"${!inn ? ' disabled' : ''}>REMOVE ALL</button>` : '';
    if (bulk._h !== bh) { bulk._h = bh; bulk.innerHTML = bh; } bulk.style.display = bh ? '' : 'none'; }
  // hint bar
  const pad = document.body.classList.contains('padnav'), hint = pan.querySelector('.mm-hint');
  const H = pad ? [['A', id === 'modes' ? 'PICK' : 'ADD / REMOVE'], ['B', 'BACK'], ['LB RB', 'CATEGORY']] : [['ENTER', id === 'modes' ? 'PICK' : 'ADD / REMOVE'], ['ESC', 'BACK'], ['Q E', 'CATEGORY'], ['F', 'PIN'], ['/', 'SEARCH']];
  const hh = H.map(([a, t]) => `<span><i>${a}</i>${t}</span>`).join('') + (id === 'playlist' ? `<span class="mm-cnt">${playlist().length} IN YOUR PLAYLIST</span>` : '');
  if (hint._h !== hh) { hint._h = hh; hint.innerHTML = hh; }
  if (!mmRow(id, MM.hi[id]) || mmRow(id, MM.hi[id]).style.display === 'none') { const f = rows.find(b => b.style.display !== 'none' && b.classList.contains('on')) || rows.find(b => mmKey(b) && b.style.display !== 'none'); MM.hi[id] = f ? mmKey(f) : ''; }
  mmInfo(id);
}
function mmBulkKeys(id, cat) { const g = mmGrid(id); return [...g.children].filter(b => b.dataset.pl && b.style.display !== 'none' && MODES[b.dataset.pl]).map(b => b.dataset.pl); }
function mmBulk(id, how) {
  const cat = MM.q.trim() ? 'all' : MM.cat[id], keys = mmBulkKeys(id, cat); if (!keys.length) return;
  let L = playlist().slice();
  if (how === 'add') { for (const k of keys) if (!L.includes(k)) L.push(k); }
  else { const keep = L.filter(k => !keys.includes(k)); if (!keep.length) { L = [keys[0]]; try { toast2('YOUR PLAYLIST NEEDS ONE MODE · KEPT ' + shortName(keys[0])); } catch (e) {} } else L = keep; }
  LOBBY.playlist = L; LOBBY.mode = L[0]; saveLobby(); try { sfx.ui(); } catch (e) {} renderPlaylist();
}
// FEATURED extras on the playlist: this week's featured mode (offline, 2x XP) and a live seasonal event
function mmFeatCards() {
  const g = $('plGrid'); if (!g) return; const mk = (id, html, fn) => { let b = g.querySelector(`[data-mmf="${id}"]`); if (!b) { b = document.createElement('button'); b.className = 'mode-card pl-card mm-fc'; b.dataset.mmf = id; b.onclick = fn; g.prepend(b); } if (b._h !== html) { b._h = html; b.innerHTML = html; } return b; };
  try { const ev = typeof evActive === 'function' ? evActive() : null;
    if (ev) { const b = mk('event', `<i>EVT</i><b>${ev.name}</b><p>${ev.sub}</p><span>SEASONAL EVENT · ON NOW · EVERY MODE COUNTS</span><em>CALENDAR ▸</em>`, () => { try { sfx.ui(); } catch (e) {} if (typeof openEvCal === 'function') openEvCal(); }); b.dataset.mmnote = 'LIVE NOW · PLAY ANY MODE IN YOUR PLAYLIST TO TAKE PART'; b.dataset.mmgo = 'SEE THE EVENTS CALENDAR'; b.dataset.mmsz = 'EVERY MODE'; }
    else { const o = g.querySelector('[data-mmf="event"]'); if (o) o.remove(); } } catch (e) {}
  try { if (typeof featNow === 'function') { const f = featNow(), d = MODES[f.mode];
    const b = mk('week', `<i>WK</i><b>${f.name}</b><p>${f.sub}. A twist on ${d ? d.name : f.mode} for this week only, against bots.</p><span>MODE OF THE WEEK · OFFLINE · 2X XP</span><em>PLAY NOW ▸</em>`, () => { try { featPlay(); } catch (e) { reportError(e); } });
    b.dataset.mmnote = 'THIS WEEK ONLY · CHANGES EVERY MONDAY'; b.dataset.mmgo = 'PLAY IT NOW'; b.dataset.mmsz = d ? (d.teams ? 'TEAMS' : 'FREE-FOR-ALL') : ''; b.dataset.mmb = f.mode; } } catch (e) {}
  const n = g.querySelector('[data-noon]'); if (n) { n.dataset.mmnote = 'PLAY IT RIGHT NOW · NOT PART OF THE PLAYLIST'; n.dataset.mmgo = 'PLAY HIGH NOON'; }
}
function mmSize(k) {
  if (/^f_/.test(k)) { const b = mmRow('playlist', k); return b ? b.dataset.mmsz || '' : ''; }
  if (k === 'noon') return '1 V 1';
  const d = MODES[k]; if (!d) return '';
  if (k === 'surv') return 'SOLO';
  if (d.online) return d.teams ? `${d.perTeam} V ${d.perTeam}` : `${d.players || 12} PLAYERS`;
  const c = matchCfg(k); return d.teams ? `${c.perTeam} V ${c.perTeam}` : `${c.players} PLAYERS`;
}
function mmPin(id, k) { const P = mmPins(), i = P.indexOf(k); if (i >= 0) P.splice(i, 1); else P.push(k); try { saveSettings(); } catch (e) {} try { sfx.ui(); } catch (e) {} if (id === 'playlist') renderPlaylist(); else mmRefresh(id); }
function mmPicFor(k) {
  if (typeof MAPSHOTS === 'undefined') return '';
  const b = mmBase(k), prefer = { hbx: (typeof HBX_MAPS !== 'undefined' ? HBX_MAPS : []), snd: ['stackyard'], ph: ['greenhouse'], heist: ['docks'], surv: ['ruins'] }[b] || [];
  for (const m of prefer) if (MAPSHOTS[m]) return [].concat(MAPSHOTS[m])[0];
  if (prefer.length) return '';   // its own maps have no picture: the label art alone (never another map's picture)
  const L = Object.keys(MAPSHOTS); if (!L.length) return ''; let h = 7; for (const ch of b) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return [].concat(MAPSHOTS[L[h % L.length]])[0];
}
function mmLeaves(n, c) { let s = ''; for (let i = 0; i < 5; i++) s += `<i class="${i < n ? 'on' : ''}">${typeof priIcon === 'function' ? priIcon('leaf', 14) : '•'}</i>`; return s; }
function mmInfo(id) {
  const pan = mmDress(id); if (!pan) return; const info = pan.querySelector('.mm-info'), k = MM.hi[id], b = mmRow(id, k);
  if (!k || !b) { if (info._k !== '') { info._k = ''; info.innerHTML = '<div class="mm-none">PICK A MODE</div>'; } return; }
  const d = MODES[k], cat = MM_CATS.find(c => c.id === mmCatOf(k)), str = MM_STR[mmBase(k)] || MM_STR[b.dataset.mmb] || [3, 3, 3];
  const name = d ? (d.name.replace(/^ONLINE /, '')) : (b.querySelector('b') || b).textContent;
  const desc = d ? d.desc : (b.querySelector('p') || { textContent: '' }).textContent;
  const rules = d ? modeRules(k) : (b.querySelector('span') || { textContent: '' }).textContent;
  const st = d && typeof careerOf === 'function' ? (careerOf(!!d.online).modes || {})[k] : null;
  const inPl = id === 'playlist' && b.classList.contains('on'), chosen = id === 'modes' && b.classList.contains('on');
  const sig = [id, k, inPl, chosen, mmPins().includes(k), st ? st.played : 0, document.body.classList.contains('padnav')].join('|');
  if (info._k === sig) return; const fresh = !info._k || info._k.split('|')[1] !== k; info._k = sig;
  const pic = mmPicFor(k), online = d && d.online;
  const rec = st && (st.played || st.kills) ? `<div class="mm-rec"><span><b>${st.played}</b>PLAYED</span><span><b>${st.wins}</b>WON</span><span><b>${k === 'surv' ? st.best : st.kills}</b>${k === 'surv' ? 'BEST WAVE' : 'KILLS'}</span><span><b>${st.deaths ? (st.kills / st.deaths).toFixed(2) : st.kills}</b>K/D</span></div>`
    : `<div class="mm-rec mm-fresh">${b.dataset.mmnote || 'NEVER PLAYED · A FRESH STRAIN FOR YOU'}</div>`;
  const go = b.dataset.mmgo ? b.dataset.mmgo : id === 'modes' ? (chosen ? 'SELECTED · BACK TO THE LOBBY' : 'PICK THIS MODE') : (inPl ? 'IN YOUR PLAYLIST · REMOVE' : 'ADD TO YOUR PLAYLIST');
  info.innerHTML = `<div class="mm-pic${fresh ? ' mm-in' : ''}" style="--mc:${cat.c}">${pic ? `<img src="${pic}" alt="">` : ''}<div class="mm-lab"><i>${d ? d.icon : (b.querySelector('i') || { textContent: '1V1' }).textContent}</i><span>${cat.n}</span></div>${MM_NEW.includes(mmBase(k)) ? '<em class="mm-nw">NEW</em>' : ''}${mmPins().includes(k) ? '<em class="mm-pn">PINNED</em>' : ''}</div>` +
    `<div class="mm-body${fresh ? ' mm-in' : ''}"><h3>${name}</h3><div class="mm-tag" style="color:${cat.c}">${online ? (/^r/.test(k) ? 'RANKED · REAL PLAYERS' : 'ONLINE · REAL PLAYERS + BOTS') : k === 'f_event' ? 'SEASONAL EVENT' : 'OFFLINE · VS BOTS'}</div>` +
    `<p>${desc}</p>` +
    `<div class="mm-facts"><div><small>PLAYERS</small><b>${mmSize(k)}</b></div><div><small>RULES</small><b>${rules}</b></div></div>` +
    `<div class="mm-str">${[['PACE', str[0]], ['TEAMWORK', str[1]], ['CHAOS', str[2]]].map(([l, n]) => `<div><small>${l}</small><span>${mmLeaves(n)}</span></div>`).join('')}</div>` +
    rec + `<button class="btn primary mm-go" data-mmgo="${k}">${go}</button>` + (id === 'playlist' && d && d.online && NET.app && !QP.busy && !(typeof partyWaiting === 'function' && partyWaiting()) ? `<button class="btn mm-play" data-mmplay="${k}">PLAY ONLY THIS NOW</button>` : '') + `</div>`;
}

// hooks: dress the screens when they open and after every re-render
{ const _ss = showScreen; showScreen = function (id) {
  const r = _ss.apply(this, arguments);
  try { if (id === 'modes' || id === 'playlist') { if (mmDress(id)) { mmOpen(id); mmRefresh(id); } } } catch (e) { reportError(e); }
  return r;
}; }
{ const _rp = renderPlaylist; renderPlaylist = function () { const r = _rp.apply(this, arguments); try { mmFeatCards(); } catch (e) {} try { if (curScreen === 'playlist' && $('playlist').querySelector('.panel')._mm) mmRefresh('playlist'); } catch (e) { reportError(e); } return r; }; }
{ const _mt = menuTab; menuTab = function (d) { if (curScreen === 'modes' || curScreen === 'playlist') { mmCycle(curScreen, d); return; } return _mt.apply(this, arguments); }; }
window.addEventListener('keydown', e => {
  if (curScreen !== 'modes' && curScreen !== 'playlist') return; const id = curScreen, a = document.activeElement, typing = a && a.tagName === 'INPUT';
  if (e.key === '/' && !typing) { e.preventDefault(); const i = $(id).querySelector('.mm-q input'); if (i) i.focus(); return; }
  if (typing) return;
  if (e.code === 'KeyQ' || e.code === 'KeyE') { e.preventDefault(); mmCycle(id, e.code === 'KeyE' ? 1 : -1); }
  else if (e.code === 'KeyF' && MM.hi[id] && MODES[MM.hi[id]]) { e.preventDefault(); mmPin(id, MM.hi[id]); }
}, true);
setInterval(() => { try { if ((curScreen === 'modes' || curScreen === 'playlist') && $(curScreen).querySelector('.panel')._mm) mmRefresh(curScreen); } catch (e) {} }, 600);

(() => {
  const s = document.createElement('style');
  s.textContent = `
.panel.mm{width:min(1320px,96vw);height:min(800px,90vh);display:flex;flex-direction:column;position:relative;padding:0;overflow:hidden;background:linear-gradient(180deg,rgba(6,14,9,.94),rgba(3,8,5,.96))}
.panel.mm h2{margin:0;padding:18px 26px 12px;text-align:left}
.panel.mm .pl-count{display:none}
.mm-q{position:absolute;right:26px;top:18px;display:flex;align-items:center;gap:8px;border:1px solid rgba(140,255,180,.25);background:rgba(0,0,0,.45);padding:0 10px;height:34px;width:260px}
.mm-q input{flex:1;background:none;border:0;outline:0;color:#e6f4ea;font:inherit;font-size:13px;letter-spacing:.18em;min-width:0}
.mm-q input::placeholder{color:#6f8a77}.mm-q i{font-style:normal;font-size:11px;color:#06140b;background:#c9d8cd;border-radius:9px;padding:1px 7px}
.mm-q:focus-within{border-color:var(--mc,#7dff9a);box-shadow:0 0 0 1px var(--mc,#7dff9a)}
.mm-cols{flex:1;min-height:0;display:grid;grid-template-columns:240px minmax(0,1fr) minmax(330px,410px);gap:0;border-top:1px solid rgba(140,255,180,.14)}
.mm-mid{display:flex;flex-direction:column;min-height:0;min-width:0}
.panel.mm .mm-mid .mm-list{flex:1;min-height:0}
.mm-bulk{display:flex;align-items:center;gap:8px;padding:10px 14px 0;font-size:11px;letter-spacing:.16em;color:#9fb7a6}
.mm-bulk span{flex:1}.panel.mm .mm-bulk .mini{font-size:10px;letter-spacing:.16em;padding:6px 12px;width:auto;min-width:0;max-width:none;height:auto;white-space:nowrap;overflow:visible}.mm-bulk .mini[disabled]{opacity:.35;pointer-events:none}
.panel.mm .mm-list .mode-card.mm-fc>em,.panel.mm .mm-list .mode-card.p73noon>em{color:#ff8a3d}
.mm-cats{display:flex;flex-direction:column;gap:2px;padding:12px 0;border-right:1px solid rgba(140,255,180,.12);overflow:auto;background:rgba(0,0,0,.25)}
.mm-cat{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:1fr auto;padding:10px 16px 10px 22px;position:relative;color:#9fb7a6;border-left:3px solid transparent;transition:background .15s,color .15s}
.mm-cat b{font-size:15px;letter-spacing:.14em;font-weight:700}.mm-cat small{grid-column:1;font-size:10px;letter-spacing:.16em;opacity:.65;margin-top:2px}
.mm-cat em{grid-row:1/3;grid-column:2;align-self:center;font-style:normal;font-size:11px;opacity:.6;font-variant-numeric:tabular-nums}
.mm-cat:hover,.mm-cat:focus-visible{background:rgba(255,255,255,.05);color:#e6f4ea}
.mm-cat.on{color:#e6f4ea;border-left-color:var(--mc);background:linear-gradient(90deg,color-mix(in srgb,var(--mc) 22%,transparent),transparent)}
.mm-cat.on b{color:var(--mc)}
.panel.mm .mm-list{display:flex!important;flex-direction:column;gap:3px;padding:12px 14px;overflow:auto;grid-template-columns:none}
.panel.mm .mm-list .mode-card{min-height:0;flex:0 0 auto;flex-direction:row;align-items:center;gap:12px;padding:11px 14px;border:1px solid transparent;border-left:3px solid transparent;background:rgba(255,255,255,.035);transition:background .12s,border-color .12s,transform .12s}
.panel.mm .mm-list .mode-card>p,.panel.mm .mm-list .mode-card>span:not(.p74pin){display:none}
.panel.mm .mm-list .mode-card>i{font-size:10px;padding:2px 6px;min-width:34px;text-align:center;color:var(--rc);border-color:color-mix(in srgb,var(--rc) 55%,transparent);align-self:center}
.panel.mm .mm-list .mode-card>b{font-size:15px;letter-spacing:.16em;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.panel.mm .mm-list .mode-card .mm-x{font-size:11px;letter-spacing:.16em;color:#7f9a87;white-space:nowrap}
.panel.mm .mm-list .mode-card>em{position:static;order:5;font-size:10px;white-space:nowrap}
.panel.mm .mm-list .mode-card .p74pin{position:static;order:6;margin:0;display:inline-flex;align-items:center;opacity:.45;cursor:pointer;font-size:14px}
.panel.mm .mm-list .mode-card .p74pin.on{opacity:1;color:#fff}
.panel.mm .mm-list .mode-card.mm-new>b::after{content:'NEW';font-size:9px;letter-spacing:.2em;margin-left:10px;padding:2px 6px;background:#ff8a3d;color:#160800;vertical-align:2px}
.panel.mm .mm-list .mode-card:hover,.panel.mm .mm-list .mode-card:focus{outline:0;background:linear-gradient(90deg,color-mix(in srgb,var(--rc) 30%,transparent),color-mix(in srgb,var(--rc) 6%,transparent));border-left-color:var(--rc);transform:translateX(3px)}
.panel.mm .mm-list .mode-card:hover>b,.panel.mm .mm-list .mode-card:focus>b{color:#fff}
.panel.mm .mm-list .mode-card.on{border-color:color-mix(in srgb,var(--rc) 45%,transparent);border-left-color:var(--rc);background:color-mix(in srgb,var(--rc) 12%,rgba(0,0,0,.3))}
.panel.mm .mm-list .mode-card.on>b::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--rc);margin-right:9px;vertical-align:2px;box-shadow:0 0 8px var(--rc)}
.mm-empty{padding:40px 10px;text-align:center;color:#6f8a77;letter-spacing:.2em;font-size:12px}
.mm-info{border-left:1px solid rgba(140,255,180,.12);overflow:auto;display:flex;flex-direction:column;background:rgba(0,0,0,.3)}
.mm-none{margin:auto;color:#6f8a77;letter-spacing:.2em}
.mm-pic{position:relative;aspect-ratio:16/6.4;overflow:hidden;flex:0 0 auto;background:repeating-linear-gradient(135deg,rgba(255,255,255,.035) 0 10px,transparent 10px 22px),radial-gradient(circle at 70% 30%,color-mix(in srgb,var(--mc) 35%,#08130c),#030805 70%)}
.mm-pic img{width:100%;height:100%;object-fit:cover;display:block;filter:saturate(.85) contrast(1.05)}
.mm-pic::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 35%,rgba(3,8,5,.95)),linear-gradient(90deg,color-mix(in srgb,var(--mc) 18%,transparent),transparent 60%)}
.mm-lab{position:absolute;left:18px;bottom:14px;z-index:2;display:flex;align-items:center;gap:10px}
.mm-lab i{font-style:normal;font-weight:800;font-size:22px;letter-spacing:.06em;color:#050b07;background:var(--mc);padding:8px 10px;clip-path:polygon(0 0,100% 0,100% 72%,82% 100%,0 100%);min-width:44px;text-align:center}
.mm-lab span{font-size:11px;letter-spacing:.28em;color:var(--mc);text-shadow:0 1px 4px #000}
.mm-nw,.mm-pn{position:absolute;top:12px;z-index:2;font-style:normal;font-size:10px;letter-spacing:.24em;padding:3px 8px}
.mm-nw{right:12px;background:#ff8a3d;color:#160800}.mm-pn{left:12px;background:rgba(0,0,0,.6);color:#fff;border:1px solid rgba(255,255,255,.4)}
.mm-body{padding:12px 20px 16px;display:flex;flex-direction:column;gap:9px}
.mm-body h3{margin:0;font-size:24px;letter-spacing:.12em;color:#f1faf3;line-height:1.1}
.mm-tag{font-size:10px;letter-spacing:.24em;margin-top:-6px}
.mm-body p{margin:0;font-size:13px;line-height:1.5;color:#b3c7b9}
.mm-facts{display:grid;grid-template-columns:auto 1fr;gap:12px;padding:10px 0;border-top:1px solid rgba(140,255,180,.12);border-bottom:1px solid rgba(140,255,180,.12)}
.mm-facts small,.mm-str small{display:block;font-size:9px;letter-spacing:.26em;color:#6f8a77;margin-bottom:3px}
.mm-facts b{font-size:12px;letter-spacing:.12em;color:#e6f4ea;font-weight:600}
.mm-str{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.mm-str span{display:flex;gap:1px}.mm-str span i{font-style:normal;color:rgba(255,255,255,.14);display:inline-flex}.mm-str span i.on{color:var(--mc,#7dff9a);filter:drop-shadow(0 0 3px color-mix(in srgb,var(--mc,#7dff9a) 60%,transparent))}
.mm-body .mm-str span i.on{color:#7dff9a}
.mm-rec{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;font-size:9px;letter-spacing:.2em;color:#6f8a77}
.mm-rec span{background:rgba(255,255,255,.04);padding:7px 8px;text-align:center}.mm-rec b{display:block;font-size:17px;color:#e6f4ea;letter-spacing:.04em;margin-bottom:2px;font-variant-numeric:tabular-nums}
.mm-rec.mm-fresh{display:block;padding:9px 10px;background:rgba(255,255,255,.04);font-size:10px;text-align:center}
.mm-go{margin-top:4px;width:100%}.mm-play{width:100%;margin-top:-2px}
.mm-in{animation:mmIn .28s ease-out}
@keyframes mmIn{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}
.mm-foot{display:flex!important;align-items:center;gap:18px;padding:10px 22px;border-top:1px solid rgba(140,255,180,.14);background:rgba(0,0,0,.5);position:static!important}
.mm-hint{display:flex;gap:18px;align-items:center;flex:1;font-size:12px;letter-spacing:.16em;color:#b3c7b9;flex-wrap:wrap}
.panel.mm .mm-hint span{display:flex;align-items:center;gap:7px;margin-left:0}.mm-hint i{font-style:normal;font-size:11px;color:#06140b;background:#c9d8cd;border-radius:10px;padding:2px 8px}
.panel.mm .mm-hint .mm-cnt{margin-left:auto;color:#7dff9a}
.panel.mm .mm-acts{margin:0!important;padding:0!important;border:0!important;background:none!important}
@media (max-width:1100px){.mm-cols{grid-template-columns:200px minmax(0,1fr) 300px}.mm-q{width:190px}}
`;
  document.head.appendChild(s);
})();
window.MM_GET = () => ({ cat: Object.assign({}, MM.cat), hi: Object.assign({}, MM.hi), q: MM.q });
window.MM_CYCLE = (id, d) => mmCycle(id, d);
