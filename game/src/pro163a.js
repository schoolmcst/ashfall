/* ================================================================== pro163a: LOOK (1.2.163, items 1-8 of the owner's "20 more things to look professional")
   1  ONE FONT SYSTEM: :root --fh (headings: Bahnschrift Condensed) and --fb (body: Bahnschrift) in head.html; the leftover
      Rajdhani / system-ui / Arial pieces use them; a fixed type scale for panel titles, kickers, hints and stat numbers.
   2  ONE ICON SET: PRI_ICONS = line icons drawn for the game (24 grid, 2 px stroke, round ends). priIcon(name, px) gives
      an inline SVG; the emoji / text symbols (🔒 ✹ ★ ☆ ⚡ ✔ ◎) on menus, toasts and the kill feed are swapped for them.
   3  SPACING: one set of spacing tokens (--sp1..4) for panels, rows, action bars, headers and grids.
   4  BUTTON STATES: hover / pressed / disabled / focused for every button the same way (mouse and pad), and the few plain
      browser buttons get the game look.
   5  SCREEN TRANSITIONS: going deeper slides the new screen in from the right, BACK slides in from the left (content only,
      so the 3D rooms and fixed overlays never move).
   6  NUMBERS: thousands separators on any standalone number of 5+ digits on menus (12,500 DZ), K/D always 2 places.
   7  TEXT: hints start with a capital, long button/tile text ends in "…" and shows the full text on hover, doubled spaces
      squeezed.
   8  EMPTY STATES + LOADING: "nothing here yet" panels (icon, line, next step) in empty lists, and a shimmer on gun
      pictures that are still being drawn.
   window.PRA_GET for tests. */
const PRA = { dir: 1, swaps: 0, nums: 0, empties: 0, trunc: 0 };

/* ---------- 2 icons */
const PRI_ICONS = {
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><path d="M12 15v2"/>',
  boom: '<path d="M12 2l2 6 6-3-3 6 5 2-6 2 2 6-6-3-4 5 0-6-6-1 5-4-3-5 6 2z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  starO: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="none"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  head: '<circle cx="12" cy="10" r="6"/><path d="M8 21v-3h8v3"/><path d="M9.5 10h.01M14.5 10h.01"/>',
  frag: '<circle cx="12" cy="14" r="6"/><path d="M10 8V6h4v2M14 6l3-2"/>',
  knife: '<path d="M3 21l7-7M10 14l10-10c1 3 0 7-4 9l-3 1z"/>',
  smoke: '<path d="M6 15a4 4 0 0 1 1-8 5 5 0 0 1 9 1 3.5 3.5 0 0 1 1 7z"/><path d="M8 19h8"/>',
  flame: '<path d="M12 22c-4 0-7-3-7-7 0-4 4-6 4-11 3 2 5 4 5 7 1-1 2-2 2-4 2 2 3 5 3 8 0 4-3 7-7 7z"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l6-6"/>',
  shield: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>',
  heal: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 7v10M7 12h10"/>',
  plate: '<path d="M6 3h12v8c0 5-3 8-6 10-3-2-6-5-6-10z"/><path d="M9 8h6"/>',
  gun: '<path d="M2 9h15l2-2h3v4h-4l-1 2h-5l-1 3H8l1-3H2z"/>',
  ping: '<path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  cup: '<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 14v4M8 21h8"/>',
  clip: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  friends: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 4 2.4 4 6"/>',
  build: '<path d="M14 4l6 6-3 3-6-6zM11 7L3 15v6h6l8-8"/>',
  leaf: '<path d="M12 22V12M12 12C7 12 3 8 3 3c5 0 9 4 9 9zM12 12c5 0 9-4 9-9-5 0-9 4-9 9zM12 12c-2-3-2-7 0-10 2 3 2 7 0 10z"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10v4M18 10v4"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  skull: '<path d="M12 2a8 8 0 0 0-8 8c0 3 1.5 5 3 6v4h10v-4c1.5-1 3-3 3-6a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/><path d="M10 20v-2M14 20v-2"/>',
  drone: '<rect x="8" y="10" width="8" height="5" rx="1"/><path d="M4 7h5M15 7h5M6.5 7v3M17.5 7v3"/>',
  strike: '<path d="M12 2v13M8 11l4 4 4-4"/><path d="M5 21h14M7 18l-2 3M17 18l2 3"/>',
  sensor: '<circle cx="12" cy="16" r="3"/><path d="M7 11a7 7 0 0 1 10 0M4 8a11 11 0 0 1 16 0"/>',
  decoy: '<circle cx="12" cy="6" r="3"/><path d="M8 22v-7l-2-3 3-3h6l3 3-2 3v7" stroke-dasharray="3 2.5"/>',
  empty: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h8" stroke-dasharray="2 3"/>'
};
function priIcon(n, px) { const d = PRI_ICONS[n] || PRI_ICONS.empty, f = n === 'star' || n === 'boom' || n === 'bolt' ? 'currentColor' : 'none'; return `<svg class="pri" viewBox="0 0 24 24" width="${px || 14}" height="${px || 14}" fill="${f}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; }
const PRI_GLYPH = { '🔒': 'lock', '✹': 'boom', '★': 'star', '☆': 'starO', '⚡': 'bolt', '✔': 'check', '◎': 'target' };
const PRI_RE = /🔒|✹|★|☆|⚡|✔|◎/;
const PRI_SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1, SELECT: 1, CANVAS: 1, SVG: 1, svg: 1, CODE: 1 };
// one text pass: icons (2), numbers (6), doubled spaces (7)
const PRA_NUM = /(^|[^\d.,:#\-\/A-Za-z_])(\d{5,})(?![\d.,:%A-Za-z_\-])/g;
function praPass(root) {
  if (!root || !root.isConnected) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => { let p = n.parentNode; for (let i = 0; i < 6 && p && p !== root; i++, p = p.parentNode) if (PRI_SKIP[p.nodeName] || p.isContentEditable || p.dataset && p.dataset.raw !== undefined || p.id === 'err') return NodeFilter.FILTER_REJECT; return NodeFilter.FILTER_ACCEPT; } });
  const hits = []; let n; while ((n = w.nextNode())) hits.push(n);
  for (const t of hits) {
    let s = t.nodeValue; if (!s || s.length < 1) continue;
    let o = s;
    if (/\d{5}/.test(s)) o = o.replace(PRA_NUM, (m, a, d) => { PRA.nums++; return a + Number(d).toLocaleString('en-US'); });
    if (/\S {2,}\S/.test(o) && !/[·|]/.test(o)) o = o.replace(/(\S) {2,}(?=\S)/g, '$1 ');
    if (PRI_RE.test(o) && t.parentNode && t.parentNode.nodeName !== 'TITLE') {
      const span = document.createElement('span'); span.className = 'pri-w';
      span.innerHTML = o.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(new RegExp(PRI_RE.source, 'g'), g => { PRA.swaps++; return priIcon(PRI_GLYPH[g], 13); });
      t.parentNode.replaceChild(span, t); continue;
    }
    if (o !== s) t.nodeValue = o;
  }
}

/* ---------- 7 truncation guard: full text on hover */
function praTrunc(root) {
  for (const el of root.querySelectorAll('button, .btn, .cod-tile b, .lo-card b, .sh-c .nm, .cod-tab')) {
    if (el.title || !el.offsetWidth) continue;
    if (el.scrollWidth > el.clientWidth + 2 && el.textContent.trim().length > 3) { el.title = el.textContent.trim().replace(/\s+/g, ' '); el.classList.add('pra-tr'); PRA.trunc++; }
  }
}

/* ---------- 8 empty states */
const PRA_EMPTY = [
  // [selector of the list, icon, title, line] - shown when the list is visible and has no children
  ['#lbBody', 'cup', 'NO SCORES YET', 'Finish a match to put yourself on the board.'],
  ['#lkGrid', 'box', 'NOTHING HERE', 'Nothing matches this filter. Clear the search or open a pack in the SHOP.'],
  ['#wkList', 'check', 'ALL DONE', 'New challenges arrive with the next week.']
];
function praEmpty() {
  for (const [sel, ic, t, l] of PRA_EMPTY) {
    const el = document.querySelector(sel); if (!el || !el.offsetParent) continue;
    const real = [...el.children].filter(c => !c.classList.contains('pra-empty'));
    const has = el.querySelector(':scope > .pra-empty');
    if (!real.length && !(el.textContent || '').trim().replace(t, '').length && !has) { const d = document.createElement('div'); d.className = 'pra-empty'; d.innerHTML = `${priIcon(ic, 34)}<b>${t}</b><span>${l}</span>`; el.appendChild(d); PRA.empties++; }
    else if (real.length && has) has.remove();
  }
  // the replay screen's own empty text gets the same look
  const rp = $('rpEmpty'); if (rp && !rp.querySelector('svg.pri')) { rp.classList.add('pra-empty'); rp.insertAdjacentHTML('afterbegin', priIcon('clip', 34) + '<b>NO REPLAY YET</b>'); }
}

/* ---------- 5 transitions (direction) */
const _praBack = goBack;
goBack = function () { PRA.dir = -1; try { return _praBack.apply(this, arguments); } finally { setTimeout(() => { PRA.dir = 1; }, 0); } };
const PRA_NOSLIDE = { menu: 1, lobby: 1 };
const _praShow = showScreen;
showScreen = function (id) {
  const prev = curScreen, r = _praShow.apply(this, arguments);
  try {
    if (id && id !== prev && !PRA_NOSLIDE[id]) {
      const el = $(id), inner = el && (el.querySelector(':scope > .panel') || el.querySelector(':scope > .cod-main') || el.querySelector(':scope > .rw-body') || el.firstElementChild);
      if (inner) { inner.classList.remove('pra-in', 'pra-back'); void inner.offsetWidth; inner.classList.add(PRA.dir < 0 ? 'pra-back' : 'pra-in'); PRA.lastAnim = { id, dir: PRA.dir }; }
    }
    if (id) setTimeout(() => { try { const el = $(id); if (el) { praPass(el); praTrunc(el); } praEmpty(); } catch (e) {} }, 60);
  } catch (e) {}
  return r;
};

/* ---------- 2 kill feed icons (feedLine is called by name) */
const _praFeed = feedLine;
feedLine = function (html, cls) { if (typeof html === 'string' && PRI_RE.test(html)) html = html.replace(new RegExp(PRI_RE.source, 'g'), g => priIcon(PRI_GLYPH[g], 13)); return _praFeed.call(this, html, cls); };

// the pass keeps running on the shown screen (lists redraw themselves) and on toasts
setInterval(() => {
  try {
    if (curScreen) { const el = $(curScreen); if (el && !el.classList.contains('hide')) { praPass(el); praTrunc(el); } praEmpty(); }
    const ts = $('p7Toasts'); if (ts && ts.children.length) praPass(ts);
    for (const o of document.querySelectorAll('.app-notes,#bkOv,#pkOv,#p11Lv')) praPass(o);
  } catch (e) {}
}, 700);

(() => { const s = document.createElement('style'); s.textContent = `
:root{--sp1:4px;--sp2:8px;--sp3:14px;--sp4:22px;--fs-k:10px;--fs-h:clamp(22px,2vw,30px);--fs-b:13px}
/* 1 type scale */
.panel h2,.cod-title b{font-family:var(--fh);font-weight:700}
.panel h2{font-size:var(--fs-h);letter-spacing:.22em;margin:0 0 var(--sp3)}
.cod-title small,.panel h3{font-family:var(--fh);letter-spacing:.32em}
.hint,.setrow .hint,span.hint{font-family:var(--fb);font-size:12px;line-height:1.4}
#feed,#pop,#banner,#msg,.pg-toast,#tacTop,#tacHp,#tacAmmo,.kc-card,#p7Tip,.s6,#esBan{font-family:var(--fh)}
.lo-rsvg text{font-family:var(--fb)}
/* 7 hints start with a capital */
span.hint::first-letter,.setrow .hint::first-letter{text-transform:uppercase}
.pra-tr{text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
/* 2 icons */
svg.pri{display:inline-block;vertical-align:-2px;flex:0 0 auto}
.pri-w{display:inline}
#feed svg.pri{vertical-align:-2px;margin:0 2px}
/* 3 spacing */
.screen .panel{padding:var(--sp4) calc(var(--sp4) + 6px)}
.screen .panel .actions{display:flex;gap:var(--sp2);align-items:center;margin-top:var(--sp3);padding-top:var(--sp3)}
.setrow{padding:var(--sp2) var(--sp3)}
.cod-top{column-gap:var(--sp4)}
.cod-main{gap:var(--sp3)}
/* 4 button states */
button,.btn,.cod-tile,.cod-tab,.lo-opt,.sh-b{transition:background .12s,color .12s,transform .08s,opacity .12s,filter .12s,box-shadow .12s}
button:not(:disabled):active,.btn:not(:disabled):active,.cod-tile:active,.sh-b:active{transform:translateY(1px) scale(.985);filter:brightness(.9)}
button:disabled,.btn:disabled,.btn.dis,button[aria-disabled="true"]{opacity:.42;cursor:not-allowed;filter:grayscale(.6)}
button:disabled:hover,.btn:disabled:hover{background:transparent}
button:focus-visible,.btn:focus-visible,.cod-tile:focus-visible,.cod-tab:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
body.mthm button:focus-visible,body.mdLob button:focus-visible{outline-color:#7dff9a}
.screen button:not([class]):not([data-act]):not([data-mc]){font:600 13px/1 var(--fh);letter-spacing:.18em;color:var(--ink);background:rgba(255,255,255,.06);border:1px solid var(--line);padding:8px 14px;cursor:pointer}
.screen button:not([class]):not([data-act]):not([data-mc]):hover{background:rgba(255,255,255,.14);color:#fff}
/* 5 transitions */
.pra-in{animation:praIn .26s cubic-bezier(.2,.8,.2,1)}
.pra-back{animation:praBack .26s cubic-bezier(.2,.8,.2,1)}
@keyframes praIn{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}
@keyframes praBack{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}
/* 8 empty + loading */
.pra-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:34px 20px;margin:10px auto;max-width:420px;text-align:center;color:var(--dim);border:1px dashed rgba(255,255,255,.14);background:rgba(0,0,0,.25);grid-column:1/-1}
.pra-empty svg{opacity:.7}.pra-empty b{font:700 16px/1 var(--fh);letter-spacing:.28em;color:#fff}.pra-empty span{font:13px/1.4 var(--fb);max-width:320px}
img[data-pk]:not([src]),img[data-pk][src=""],.l3-card img:not([src]){background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.12) 50%,rgba(255,255,255,.04) 70%) 0 0/200% 100%;animation:praSh 1.2s linear infinite;min-height:24px}
@keyframes praSh{to{background-position:-200% 0}}
.pra-spin{width:22px;height:22px;border:2px solid rgba(255,255,255,.15);border-top-color:var(--accent);border-radius:50%;animation:praSp .8s linear infinite;display:inline-block}
@keyframes praSp{to{transform:rotate(360deg)}}
`; document.head.appendChild(s); })();
window.PRA_GET = () => PRA;
