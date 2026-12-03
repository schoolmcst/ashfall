/* ================================================================== THE VAULT COLLECTION (1.2.134, the owner: "start making 5000
   different cosmetics, expanding upon some of the rarer items in the game"). Exactly 5000 new items, every one a VARIANT of an
   EPIC or LEGENDARY item that is already in the game (its "line"): the same pattern, shape or finish and its effects, with a new
   palette and mood from 24 styles (NOCTURNE, INFRARED, TOXIC, ARCTIC, PRISM, ECLIPSE, BLOOM, ABYSSAL, PURPLE HAZE, TRICHOME,
   OG KUSH, MOLTEN, GHOST, CHROMA, VENOM, SPECTRAL, HASH, NEON, BLOOD MOON, AURORA, ROSIN, SATIVA, STATIC, SUNSET).
   cosm4Make(COSM) runs from progress.js right after cosm3Make (hoisted; it uses no top-level const of this file; `var COS4` has no
   initializer so it is not reset when this file runs). Ids are 'v4_<base id>_<style>' and the rarity comes from a hash of the id,
   so they never change between versions (saves stay valid). Lines: camos, finishes, charms and banners with r >= 2 that are not
   secret / prime / grind / gold or diamond / level / prestige / trophy / grow / pack-master rewards (stickers are never in boxes).
   Order: style 0 for every line, then style 1 ... until 5000 (legendary lines first in each round), so every line gets ~9.
   Rarity: legendary lines give 55% LEGENDARY / 30% EPIC / 15% RARE; epic lines 12% / 50% / 30% / 8% COMMON. Animated looks
   (pulse/scroll/twinkle) stay on legendary variants only. Gold rule: a variant whose colours land on gold hues gets no metal.
   They are in BOX_POOL (boxes, bulk cases, STASH PACKS, the shop). Shop tab VAULT (SH_TABS): every line with its variants. */
var COS4;
function cosm4Make(COSM) {
  const H = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const toHsl = n => { const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s * 100, l * 100]; };
  const fromHsl = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return (Math.round(f(h + 1 / 3) * 255) << 16) | (Math.round(f(h) * 255) << 8) | Math.round(f(h - 1 / 3) * 255); };
  // [key, word, colour fn (h, s, l, i, n, seed) -> [h, s, l], animation for legendary]
  const ST = [
    ['noct', 'NOCTURNE', (h, s, l) => [h, s * 0.6, l * 0.42 + 3], 'pulse'],
    ['infra', 'INFRARED', (h, s, l, i) => [352 + i * 11, 92, 10 + l * 0.55], 'scroll'],
    ['toxic', 'TOXIC', (h, s, l, i) => [92 + i * 9, 92, 12 + l * 0.5], 'pulse'],
    ['arctic', 'ARCTIC', (h, s, l, i) => [192 + i * 7, 48, 52 + l * 0.45], 'twinkle'],
    ['prism', 'PRISM', (h, s, l, i, n, k) => [k * 360 + i / Math.max(1, n) * 300, 88, 38 + l * 0.3], 'scroll'],
    ['eclipse', 'ECLIPSE', (h, s, l, i, n) => i === n - 1 ? [h, 95, 58] : [h, 18, 4 + l * 0.12], 'pulse'],
    ['bloom', 'BLOOM', (h, s, l, i) => [318 + i * 12, 72, 55 + l * 0.32], 'twinkle'],
    ['abyss', 'ABYSSAL', (h, s, l, i) => [208 + i * 8, 72, 5 + l * 0.35], 'pulse'],
    ['haze', 'PURPLE HAZE', (h, s, l, i) => [272 + i * 11, 62, 14 + l * 0.6], 'scroll'],
    ['trich', 'TRICHOME', (h, s, l, i) => [100 + i * 25, 14, 76 + l * 0.22], 'twinkle'],
    ['og', 'OG KUSH', (h, s, l, i) => [112 + i * 7, 56, 9 + l * 0.5], 'pulse'],
    ['molten', 'MOLTEN', (h, s, l, i) => [2 + i * 7, 96, 7 + l * 0.6], 'scroll'],
    ['ghost', 'GHOST', (h, s, l) => [h, s * 0.22, 68 + l * 0.28], 'twinkle'],
    ['chroma', 'CHROMA', (h, s, l) => [h + 180, Math.min(100, s * 1.4 + 22), l], 'scroll'],
    ['venom', 'VENOM', (h, s, l, i) => i % 2 ? [286, 80, 22 + l * 0.4] : [98, 88, 22 + l * 0.35], 'pulse'],
    ['spectral', 'SPECTRAL', (h, s, l, i) => [252 + i * 16, 86, 40 + l * 0.32], 'twinkle'],
    ['hash', 'HASH', (h, s, l, i) => [24 + i * 3, 48, 7 + l * 0.38], 'pulse'],
    ['neon', 'NEON', (h, s, l, i) => [300 + i * 47, 100, 50 + l * 0.1], 'pulse'],
    ['blood', 'BLOOD MOON', (h, s, l, i) => [354 + i * 3, 86, 5 + l * 0.45], 'pulse'],
    ['aurora', 'AURORA', (h, s, l, i) => [138 + i * 42, 82, 40 + l * 0.25], 'scroll'],
    ['rosin', 'ROSIN', (h, s, l, i) => [34 + i * 4, 78, 30 + l * 0.4], 'twinkle'],
    ['sativa', 'SATIVA', (h, s, l, i) => [78 + i * 16, 70, 36 + l * 0.32], 'scroll'],
    ['static', 'STATIC', (h, s, l) => [h, 0, l], 'twinkle'],
    ['sunset', 'SUNSET', (h, s, l, i) => [338 + i * 24, 86, 46 + l * 0.12], 'scroll']];
  const BAD = /GOLD|DIAMOND|ICE COLD|PRIME|MASTER/;
  const lines = COSM.filter(c => c.r >= 2 && c.r <= 3 && /^(camo|skin|charm|banner)$/.test(c.kind) && c.g && Array.isArray(c.g.c) && !c.secret && !c.universal && !c.grind && !c.lvl && !c.pres && !c.ach && !c.grow && !c.fin && !c.free
    && !c.g.prime && !/^(mgold|mpave|mswirl)$/.test(c.g.t) && !/^g_/.test(c.id) && !BAD.test(c.name) && !c.g.pat);
  lines.sort((a, b) => b.r - a.r);   // stable: legendary lines first, then COSM order
  const used = new Set(COSM.map(c => c.id)), names = new Set(COSM.map(c => c.name)), out = [], WANT = 5000;
  const recol = (v, f, i, n, k) => { if (typeof v === 'number') { const [h, s, l] = toHsl(v); return fromHsl(...f(h, s, l, i, n, k)); }
    if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) { const [h, s, l] = toHsl(parseInt(v.slice(1), 16)); return '#' + fromHsl(...f(h, s, l, i, n, k)).toString(16).padStart(6, '0'); } return v; };
  const goldish = n => { const [h, s, l] = toHsl(n); return h >= 18 && h <= 62 && s > 35 && l > 25; };
  for (let si = 0; si < ST.length && out.length < WANT; si++) {
    const [key, word, f, anim] = ST[si];
    for (const b of lines) { if (out.length >= WANT) break;
      const id = 'v4_' + b.id + '_' + key; if (used.has(id)) continue; const k = H(id), x = H(id + 'r');
      const r = b.r === 3 ? (x < 0.55 ? 3 : x < 0.85 ? 2 : 1) : (x < 0.12 ? 3 : x < 0.62 ? 2 : x < 0.92 ? 1 : 0);
      const g = JSON.parse(JSON.stringify(b.g)), n = g.c.length; g.c = g.c.map((v, i) => recol(v, f, i, n, k));
      for (const ck of ['line', 'nebula']) if (typeof g[ck] === 'number') g[ck] = recol(g[ck], f, n - 1, n, k);
      if (typeof g.glow === 'number' && g.glow > 1) g.glow = recol(g.glow, f, n - 1, n, k);
      if (Array.isArray(g.em)) g.em = g.em.map((v, i) => recol(v, f, i, g.em.length, k));
      let m = b.m ? Object.assign({}, b.m) : null;
      if (r === 3) { m = Object.assign(m || {}, { anim: (m && m.anim) || anim, emis: Math.max((m && m.emis) || 0, 1.5) }); if (b.kind === 'camo' && g.glowIdx == null) g.glowIdx = n - 1; }
      else if (m) { delete m.anim; if (r <= 1) delete m.emis; if (!Object.keys(m).length) m = null; }
      if (r <= 1) { delete g.glowIdx; delete g.glowLine; if (b.kind === 'charm') { delete g.spin; delete g.glowEyes; } }
      const nums = g.c.filter(v => typeof v === 'number');
      if (nums.some(goldish)) { if (m && m.metal > 0.4) m.metal = 0.25; if (b.kind === 'charm') delete g.metal; }   // gold is only the weapon-grind reward
      if (b.kind === 'charm' && /^(coin|crown)$/.test(g.t)) delete g.metal;
      let nm = b.name + ' ' + word; for (const sfx2 of [' II', ' III', ' IV', ' V']) { if (!names.has(nm)) break; nm = b.name + ' ' + word + sfx2; } names.add(nm);
      const it = { id, name: nm, kind: b.kind, r, g, c4: 1, ln: b.id }; if (m) it.m = m;
      used.add(id); COSM.push(it); out.push(it); }
  }
  const byLine = {}; for (const it of out) (byLine[it.ln] || (byLine[it.ln] = [])).push(it);
  COS4 = { items: out, lines: lines.filter(b => byLine[b.id]).map(b => b.id), byLine, styles: ST.map(s => s[1]) };
  return out;
}

/* ----------------------------------------------------------------- shop: the VAULT tab */
SH_TABS.splice(SH_TABS.findIndex(t => t[0] === 'all'), 0, ['vault', 'THE VAULT']);
const V4 = { line: null, n: 48 };
function v4Html() {
  if (!COS4) return '';
  const q = (SHOP.q || '').trim().toUpperCase();
  if (V4.line && COS4.byLine[V4.line]) { const b = COS[V4.line], L = COS4.byLine[V4.line].filter(c => SHOP.rf == null || c.r === SHOP.rf).slice().sort((a, c) => c.r - a.r || a.name.localeCompare(c.name));
    return `<div class="sh-row-h"><button class="sh-b ghost" data-act="rw-v4-back">&lsaquo; ALL LINES</button><b style="color:${RAR[b.r].col}">${b.name} LINE</b><small>THE ORIGINAL + ${L.length} VAULT VARIANTS · ${L.filter(c => PROG.owned[c.id]).length} OWNED</small></div>
<div class="v4-orig">${shCard(b)}</div><div class="sh-grid">${L.map(c => shCard(c)).join('')}</div>`; }
  let lines = COS4.lines.map(id => COS[id]).filter(b => !q || b.name.includes(q) || COS4.byLine[b.id].some(c => c.name.includes(q)));
  if (SHOP.rf != null) lines = lines.filter(b => COS4.byLine[b.id].some(c => c.r === SHOP.rf));
  const show = lines.slice(0, V4.n), tot = COS4.items.length, own = COS4.items.filter(c => PROG.owned[c.id]).length;
  return `<div class="sh-row-h"><b class="hot">THE VAULT</b><small>${tot.toLocaleString()} VARIANTS OF THE RAREST ITEMS · ${COS4.lines.length} LINES · ${own} OWNED · IN BOXES, BULK CASES, STASH PACKS AND HERE</small></div>
<div class="v4-grid">${show.map(b => { const L = COS4.byLine[b.id], o = L.filter(c => PROG.owned[c.id]).length, top = L.filter(c => c.r === 3).length;
    return `<button class="v4-l" data-act="rw-v4-line-${b.id}" style="--rc:${RAR[b.r].col}"><span class="v4-sw">${[0, 3, 6, 9].map(i => L[Math.min(L.length - 1, i + (b.id.length % 2))]).map(c => `<img src="${swatchUrl(c.id)}" alt="" loading="lazy">`).join('')}</span><b>${b.name}</b><small>${L.length} VARIANTS · ${top} LEGENDARY · ${o}/${L.length} OWNED</small></button>`; }).join('')}</div>
${lines.length > show.length ? `<button class="sh-b ghost sh-more" data-act="rw-v4-more">SHOW MORE LINES · ${lines.length - show.length} LEFT</button>` : ''}`;
}
{ const _v4R = shRender; shRender = function () { const r = _v4R.apply(this, arguments); try { if (SHOP.tab === 'vault') { const host = $('shMain'); host.innerHTML = shFilterBar() + v4Html(); host.style.display = '';
  const q = $('shQ'); if (q) q.oninput = () => { SHOP.q = q.value; V4.n = 48; const pos = q.selectionStart; shRender(); const q2 = $('shQ'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } };
  for (const s of host.querySelectorAll('[data-shf="RARITY"]')) s.onchange = () => { SHOP.rf = s.value === '' ? null : +s.value; shRender(); }; } } catch (e) { reportError(e); } return r; }; }
{ const _v4A = lockerAct; lockerAct = function (act) { const m = /^rw-v4-line-(.+)$/.exec(act || ''); if (m) { V4.line = m[1]; try { sfx.ui(); } catch (e) {} renderRewards(); focusFirst('#shMain .sh-c button'); return true; }
  if (act === 'rw-v4-back') { V4.line = null; renderRewards(); focusFirst('#shMain .v4-l'); return true; } if (act === 'rw-v4-more') { V4.n += 48; renderRewards(); return true; }
  if (/^rw-sh-tab-/.test(act || '')) V4.line = null; return _v4A.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `.v4-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}.v4-l{display:flex;flex-direction:column;gap:5px;align-items:flex-start;text-align:left;padding:10px;border:1px solid rgba(255,255,255,.08);border-top:3px solid var(--rc);border-radius:6px;background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(0,0,0,.25));color:inherit;cursor:pointer;font:inherit}
.v4-l:hover,.v4-l:focus-visible{border-color:var(--rc);outline:none;box-shadow:0 0 16px color-mix(in srgb,var(--rc) 35%,transparent)}.v4-sw{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;width:100%}.v4-sw img{width:100%;aspect-ratio:1;border-radius:3px;display:block}.v4-l b{font-size:13px;letter-spacing:.08em;color:var(--rc)}.v4-l small{font-size:10px;letter-spacing:.06em;opacity:.75}
.v4-orig{max-width:260px;margin-bottom:6px}`; document.head.appendChild(st); }
window.V4_GET = () => ({ COS4, V4 });
