// LOCKER SORTING: default order = mastery, camo challenges, GREEN SPROUT, primes/secrets, then legendary down; a SORT select
// changes it; group headers; the shinier mastery camos are MeshPhysicalMaterial with a clear coat
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG, w = t => new Promise(r => setTimeout(r, t)), o = {}, gun = 'kv47';
    const now = Date.now(); let t = 0;
    for (const id of ['g_gold', 'g_diamond', 'g_nova', 'g_m0', 'g_m3', 'g_m7', 'gs_sprout']) P.owned[id + '@' + gun] = now - (t += 1000);
    const pool = A.COSM.filter(c => c.kind === 'camo' || c.kind === 'skin');
    const prime = pool.find(c => c.universal), sec = pool.find(c => c.secret && !c.universal), byR = r => pool.filter(c => c.r === r && !c.secret && !c.grind && !c.sprout).slice(0, 3);
    if (prime) P.owned[prime.id] = 1; if (sec) P.owned[sec.id + '@' + gun] = 1;
    for (const r of [0, 1, 2, 3]) for (const c of byR(r)) P.owned[c.id] = now + r * 10;   // commons newest of these
    o.prime = prime && prime.id; o.sec = sec && sec.id;
    const S = window.LKS_GET; o.list = S().list(gun); o.groups = o.list.map(id => S().group(A.COS[id])[0]);
    // the locker grid in the default order
    A.openLocker(); await w(200); const L = A.LK; L.view = 'gun'; L.gun = gun; L.tab = 'camo'; L.sel = null; window.SPR_LOCKER(); await w(150);
    o.heads = [...document.querySelectorAll('#lkGrid .lks-h')].map(h => h.textContent);
    o.tiles = [...document.querySelectorAll('#lkGrid [data-lk]')].map(b => b.dataset.lk).filter(Boolean);
    o.sel = !!document.getElementById('lksSel');
    // NAME A-Z through the select
    const s = document.getElementById('lksSel'); s.value = 'az'; s.onchange(); await w(100);
    const names = [...document.querySelectorAll('#lkGrid [data-lk]')].map(b => b.dataset.lk).filter(Boolean).map(id => A.COS[id].name);
    o.azOk = names.every((n, i) => !i || names[i - 1].localeCompare(n) <= 0); o.azHeads = document.querySelectorAll('#lkGrid .lks-h').length; o.saved = P.lkSort;
    const s2 = document.getElementById('lksSel'); s2.value = 'ra'; s2.onchange(); await w(100);
    const rs = [...document.querySelectorAll('#lkGrid [data-lk]')].map(b => b.dataset.lk).filter(Boolean).map(id => A.COS[id].r); o.raOk = rs.every((x, i) => !i || rs[i - 1] <= x);
    const s3 = document.getElementById('lksSel'); s3.value = 'def'; s3.onchange(); await w(100);
    // search hides empty headers
    const q = document.getElementById('lk3q'); if (q) { q.value = 'NOVA'; q.oninput(); await w(50); o.visHeads = [...document.querySelectorAll('#lkGrid .lks-h')].filter(h => h.style.display !== 'none').map(h => h.textContent); q.value = ''; q.oninput(); }
    // shinier mastery: physical material with a clear coat, low roughness
    o.mats = ['g_gold', 'g_diamond', 'g_nova', 'gs_sprout'].map(id => { const m = window.LKS_GET().mat(id); return m ? [id, m.isMeshPhysicalMaterial, m.clearcoat, +m.roughness.toFixed(2), +m.envMapIntensity.toFixed(2)] : [id, 'none']; });
    return o; });
  console.log(JSON.stringify(r));
  await p.screenshot({ path: path.join(out, 'lksort.png') });
  const bad = [];
  const g = r.groups; if (g.some((x, i) => i && g[i - 1] > x)) bad.push('groups not in order ' + g);
  if (r.list.slice(0, 3).join() !== 'g_nova,g_diamond,g_gold') bad.push('mastery first ' + r.list.slice(0, 3));
  if (r.list.slice(3, 6).join() !== 'g_m7,g_m3,g_m0') bad.push('grind next ' + r.list.slice(3, 6));
  if (r.list[6] !== 'gs_sprout') bad.push('sprout ' + r.list[6]);
  if (r.prime && r.list[7] !== r.prime) bad.push('prime ' + r.list[7]);
  if (r.tiles.join() !== r.list.join()) bad.push('grid order');
  if (r.heads.slice(0, 4).join() !== 'MASTERY,CAMO CHALLENGES,GREEN SPROUT,PRIME & SECRET' || !r.sel) bad.push('heads ' + r.heads);
  if (!r.azOk || r.azHeads || r.saved !== 'az' || !r.raOk) bad.push('sorts ' + [r.azOk, r.azHeads, r.saved, r.raOk]);
  if (r.visHeads && r.visHeads.join() !== 'MASTERY') bad.push('search heads ' + r.visHeads);
  for (const m of r.mats) if (m[0] === 'g_gold' ? m[3] > 0.15 : (m[1] !== true || !(m[2] > 0))) bad.push('mat ' + m);
  if (bad.length) throw new Error(bad.join(' | '));
};
