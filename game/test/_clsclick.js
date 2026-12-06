// the CLASS · PERKS · EQUIPMENT button in WEAPON SELECT with a real mouse click (owner: "can't click the perks tab")
module.exports = async p => {
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  await p.setViewportSize({ width: Number(process.env.W || 1600), height: Number(process.env.H || 900) });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  await X(() => { showScreen('menu'); document.querySelector('.cod-tile.primary').click(); });
  await p.waitForTimeout(2500);
  await X(() => { openLoadout(); });
  await p.waitForTimeout(2500);
  const info = await X(() => { const b = document.querySelector('[data-l3="cls"]'); if (!b) return { none: true, on: $('loadout').classList.contains('l3on') }; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, top: top ? (top.id || top.tagName) + '.' + top.className : null, same: top === b || b.contains(top), on: $('loadout').classList.contains('l3on'), mode: L3.mode }; });
  console.log('before', JSON.stringify(info));
  if (info.none) return 'FAIL no button';
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/cls_before.png' });
  await p.mouse.click(info.x, info.y);
  await p.waitForTimeout(800);
  { const o = await X(() => { const b = document.querySelector('[data-l3="pkold"]'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, L3.mode]; }); console.log('perk page', o && o[2]); if (!o) return 'FAIL CLASS button did not open the perk page'; await p.mouse.click(o[0], o[1]); }
  await p.waitForTimeout(1500);
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(800); console.log('t', i, JSON.stringify(await X(() => ({ kids: $('l3') && [...$('l3').childNodes].map(n => n.nodeType === 1 ? n.tagName + '#' + n.id + '.' + n.className : JSON.stringify(n.nodeValue)).join(' ').slice(0, 300), on: $('loadout').classList.contains('l3on'), l3: $('l3') && getComputedStyle($('l3')).display, mode: L3.mode })))); }
  const after = await X(() => ({ on: $('loadout').classList.contains('l3on'), scr: curScreen, mode: L3.mode }));
  console.log('after', JSON.stringify(after));
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/cls_after.png' });
  const bad = []; if (after.on) bad.push('still on weapon select');
  const l3d = await X(() => getComputedStyle($('l3')).display); if (l3d !== 'none') bad.push('weapon select layer still covers the screen');
  // every class / perk / equipment row must be the element under the mouse
  const rows = await X(() => [...document.querySelectorAll('#loadout [data-lo-r], #loadout [data-lo-k], #loadout [data-lo-e], #loadout .lo-tab, #loadout [data-tab]')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { n: (b.dataset.loR || b.dataset.loK || b.dataset.loE || b.dataset.tab || '') + ':' + b.textContent.trim().slice(0, 14), x, y, ok: !!t && (t === b || b.contains(t)), top: t ? (t.id || t.tagName) + '.' + t.className : '' }; }));
  const blocked = rows.filter(r => !r.ok); console.log('rows', rows.length, 'blocked', JSON.stringify(blocked.slice(0, 5)));
  if (!rows.length) bad.push('no class rows'); if (blocked.length) bad.push(blocked.length + ' rows covered');
  const perk = rows.find(r => /PERK 1/i.test(r.n)) || rows.find(r => r.ok);
  if (perk) { await p.mouse.click(perk.x, perk.y); await p.waitForTimeout(1500); const s2 = await X(() => ({ scr: curScreen, l3: L3.mode, html: ($('loadout').innerText || '').slice(0, 160) })); if (s2.l3 !== 'pk') bad.push('perk row did not open PERKS & EQUIPMENT'); console.log('clicked', perk.n, JSON.stringify(s2)); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/cls_perk.png' }); }
  return bad.length ? 'FAIL ' + bad.join(' ; ') : 'PASS';
};
