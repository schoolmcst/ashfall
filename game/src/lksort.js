/* ================================================================== LOCKER SORTING (1.2.137)
   Owner: "your skins are organized and you can sort them, but the default way: the very top has mastery and the camo grind
   camos, then green sprout if it is on that gun, then primes and any other rare skin, then the rest from legendary down".
   gunItems is wrapped: LK.sort (saved as PROG.lkSort) picks the order; DEFAULT puts the tiles in groups (lkGroup) and the
   grid gets a small header above each group. A SORT select sits in the locker filter bar (next to search / rarity / NEW).
   Sorts: DEFAULT, RARITY HIGH-LOW, RARITY LOW-HIGH, NEWEST (time it was got), NAME A-Z, NAME Z-A. */
const LKS_MAST = ['g_nova', 'g_diamond', 'g_gold'];
const LKS_SORTS = [['def', 'DEFAULT'], ['rd', 'RARITY: HIGH TO LOW'], ['ra', 'RARITY: LOW TO HIGH'], ['new', 'NEWEST FIRST'], ['az', 'NAME A-Z'], ['za', 'NAME Z-A']];
const LKS_GROUPS = ['MASTERY', 'CAMO CHALLENGES', 'GREEN SPROUT', 'PRIME & SECRET', 'LEGENDARY', 'EPIC', 'RARE', 'COMMON'];
// which group an item goes in on the DEFAULT sort, and its place inside it
function lkGroup(c) {
  const mi = LKS_MAST.indexOf(c.id); if (mi >= 0) return [0, mi];
  if (c.grind) return [1, -(c.tier | 0)];                      // the camo challenges, the hardest first
  if (c.sprout) return [2, 0];
  if (c.r >= 4) return [3, -c.r];                               // primes, then secrets
  return [4 + (3 - Math.max(0, Math.min(3, c.r))), 0];          // legendary .. common
}
function lkGot(c, gun) { const o = PROG.owned || {}; const v = o[c.id] || (gun && o[c.id + '@' + gun]) || 0; return typeof v === 'number' ? v : 0; }
function lkSortList(list, gun) {
  const k = LK.sort || PROG.lkSort || 'def', nm = (a, b) => a.name.localeCompare(b.name);
  const f = {
    def: (a, b) => { const A = lkGroup(a), B = lkGroup(b); return (A[0] - B[0]) || (A[1] - B[1]) || nm(a, b); },
    rd: (a, b) => (b.r - a.r) || nm(a, b), ra: (a, b) => (a.r - b.r) || nm(a, b),
    new: (a, b) => (lkGot(b, gun) - lkGot(a, gun)) || (b.r - a.r) || nm(a, b),
    az: nm, za: (a, b) => nm(b, a),
  }[k] || null;
  return f ? list.slice().sort(f) : list;
}
{ const _gi = gunItems; gunItems = function (gunId, tab) { const r = _gi.apply(this, arguments); try { return lkSortList(r, gunId); } catch (e) { return r; } }; }
// the SORT select + the group headers
{ const _rl = renderLocker; renderLocker = function () {
  const r = _rl.apply(this, arguments);
  try {
    if (LK.view !== 'gun' || LK.tab === 'grind') return r;
    const k = LK.sort || PROG.lkSort || 'def', bar = document.querySelector('#lkFilters .lk3') || $('lkFilters');
    if (bar && !$('lksSel')) {
      bar.insertAdjacentHTML('afterbegin', `<label class="lks">SORT <select id="lksSel">${LKS_SORTS.map(([v, n]) => `<option value="${v}"${v === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`);
      const s = $('lksSel'); s.onchange = () => { LK.sort = PROG.lkSort = s.value; try { saveProg(); } catch (e) {} sfx.ui(); renderLocker(); }; s.onkeydown = ev => ev.stopPropagation();
    }
    const grid = $('lkGrid'); if (!grid) return r;
    if (k === 'def' || k === 'rd' || k === 'ra') { let last = -1;
      for (const t of [...grid.querySelectorAll('[data-lk]')]) { const c = COS[t.dataset.lk]; if (!c) continue;
        const g = k === 'def' ? lkGroup(c)[0] : (c.r >= 4 ? 3 : 4 + (3 - c.r));
        if (g !== last) { last = g; t.insertAdjacentHTML('beforebegin', `<div class="lks-h" data-lksh="${g}">${LKS_GROUPS[g]}</div>`); } } }
    lksHeads();
  } catch (e) { reportError(e); }
  return r;
}; }
// a header hides when the search / rarity filter hides every tile under it
function lksHeads() { const grid = $('lkGrid'); if (!grid) return; let h = null, any = false;
  const end = () => { if (h) h.style.display = any ? '' : 'none'; };
  for (const el of grid.children) { if (el.classList.contains('lks-h')) { end(); h = el; any = false; } else if (el.dataset && el.dataset.lk && el.style.display !== 'none') any = true; }
  end(); }
{ const _lf = lk3Filter; lk3Filter = function () { const r = _lf.apply(this, arguments); try { lksHeads(); } catch (e) {} return r; }; }
window.LKS_GET = () => ({ sort: LK.sort || PROG.lkSort || 'def', group: lkGroup, list: (gun, tab) => gunItems(gun, tab || 'camo').map(c => c.id), mat: id => cosmMat(id), shEquip: id => shEquip(COS[id]), pkEquip: (id, gun) => { PK3.cur = { it: COS[id], gun }; pk3Equip(); }, act: a => lockerAct(a), all: (id, gun) => equipCamoAll(id, gun) });
(() => { const st = document.createElement('style'); st.textContent = `
.lks{display:inline-flex;align-items:center;gap:6px;font-size:11px;letter-spacing:.15em;opacity:.9;margin-right:6px}
.lks select{background:rgba(0,0,0,.45);color:#fff;border:1px solid rgba(255,255,255,.2);font:inherit;font-size:11px;padding:3px 6px;letter-spacing:.05em}
.lks-h{grid-column:1/-1;font-size:11px;letter-spacing:.3em;color:#cfd6dc;padding:8px 2px 2px;border-bottom:1px solid rgba(255,255,255,.12);margin-top:4px}
.lks-h[data-lksh="0"]{color:#ffd84a}.lks-h[data-lksh="1"]{color:#9fd0ff}.lks-h[data-lksh="2"]{color:#2cf28c}.lks-h[data-lksh="3"]{color:#ff4a6a}
.lks-h[data-lksh="4"]{color:#f2b84b}.lks-h[data-lksh="5"]{color:#b46cff}.lks-h[data-lksh="6"]{color:#4aa3ff}.lks-h[data-lksh="7"]{color:#a7b0b6}`; document.head.appendChild(st); })();
