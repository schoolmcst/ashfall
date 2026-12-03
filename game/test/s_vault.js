// THE VAULT: 5000 variants of the rare items (cosm4.js). Count, ids, rarities, pool, every swatch draws, charms build, gold rule, shop tab, pictures
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, { COS4 } = window.V4_GET(), L = COS4.items, o = {};
    o.n = L.length; o.unique = new Set(L.map(c => c.id)).size; o.inCOS = L.filter(c => A.COS[c.id] === c).length; const pool = new Set(A.BOX_POOL.map(c => c.id)); o.inPool = L.filter(c => pool.has(c.id)).length;
    o.byR = [0, 1, 2, 3].map(r => L.filter(c => c.r === r).length); o.byKind = {}; for (const c of L) o.byKind[c.kind] = (o.byKind[c.kind] || 0) + 1; o.lines = COS4.lines.length; o.dupNames = L.length - new Set(L.map(c => c.name)).size;
    o.minPer = Math.min(...COS4.lines.map(l => COS4.byLine[l].length)); o.maxPer = Math.max(...COS4.lines.map(l => COS4.byLine[l].length));
    o.badR = L.filter(c => c.r < 0 || c.r > 3).length; o.animLow = L.filter(c => c.r < 3 && c.m && c.m.anim).length;
    const hsl = n => { const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s * 100, l * 100]; };
    o.goldMetal = L.filter(c => c.g.c.some(v => typeof v === 'number' && (([h, s, l]) => h >= 18 && h <= 62 && s > 35 && l > 25)(hsl(v))) && ((c.m && c.m.metal > 0.4) || c.g.metal)).length;
    o.sample = L.filter((c, i) => i % 700 === 0).map(c => c.id + ' = ' + c.name + ' r' + c.r);
    let bad = 0, t0 = performance.now(); for (const c of L) { try { const u = A.swatchUrl(c.id); if (!u || u.length < 200) bad++; } catch (e) { bad++; } } o.swatchBad = bad; o.swatchMs = Math.round(performance.now() - t0);
    let cb = 0; for (const c of L.filter(c => c.kind === 'charm').slice(0, 120)) { try { if (!A.charmBuild(c.id)) cb++; } catch (e) { cb++; } } o.charmBad = cb;
    // shop: the VAULT tab, a line, buy one
    A.PROG.dz = 1e7; A.openRewards(); await new Promise(r => setTimeout(r, 200)); document.querySelector('[data-act="rw-sh-tab-vault"]').click(); await new Promise(r => setTimeout(r, 300));
    o.lineTiles = document.querySelectorAll('.v4-l').length; const ln = document.querySelector('.v4-l'); o.firstLine = ln && ln.dataset.act; return o; });
  console.log(JSON.stringify(r, null, 1));
  if (r.n !== 5000 || r.unique !== 5000 || r.inCOS !== 5000 || r.inPool !== 5000) throw new Error('count');
  if (r.badR || r.animLow || r.goldMetal || r.swatchBad || r.charmBad || r.minPer < 3 || r.dupNames || !r.lineTiles) throw new Error('bad ' + JSON.stringify(r));
  await p.waitForTimeout(800); await p.screenshot({ path: path.join(out, 'vault_tab.png') });
  await p.evaluate(a => document.querySelector(`[data-act="${a}"]`).click(), r.firstLine); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, 'vault_line.png') });
  const b = await p.evaluate(async () => { const A = window.__A, bt = document.querySelector('#shMain .sh-grid [data-act^="rw-sh-qb-"]'); if (!bt) return 'no buy'; const id = bt.dataset.act.slice(9); bt.click(); await new Promise(r => setTimeout(r, 100)); const b2 = document.querySelector(`[data-act="rw-sh-qb-${id}"]`); if (b2) b2.click(); await new Promise(r => setTimeout(r, 100)); return A.PROG.owned[id] ? 'ok ' + id : 'not owned ' + id; });
  console.log('buy', b); if (!/^ok/.test(b)) throw new Error(b);
  // a swatch wall: one variant of many lines
  const wall = await p.evaluate(() => { const { COS4 } = window.V4_GET(); const ids = []; for (let i = 0; i < COS4.lines.length && ids.length < 84; i += 3) { const L = COS4.byLine[COS4.lines[i]]; ids.push(L[i % L.length].id); } return ids.map(id => [window.__A.swatchUrl(id), window.__A.COS[id].name, window.__A.RAR[window.__A.COS[id].r].col]); });
  await p.setContent(`<body style="margin:0;background:#0d0f14;font:600 9px Arial;color:#ddd;display:grid;grid-template-columns:repeat(14,1fr);gap:6px;padding:10px">${wall.map(([u, n, c]) => `<div style="text-align:center;border-top:3px solid ${c};background:#161a22;padding:4px;border-radius:4px"><img src="${u}" style="width:100%;border-radius:3px"><div>${n}</div></div>`).join('')}</body>`);
  await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'vault_wall.png'), fullPage: true });
};
