// 1.2.165 PERKS & EQUIPMENT page in the gunsmith (perkmenu.js). Real mouse clicks. SHOTS=dir pictures pk_*.
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [], errs = []; p.on('pageerror', e => errs.push(String(e)));
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, 'pk_' + n + '.png') }); } };
  await p.setViewportSize({ width: Number(process.env.W || 1600), height: Number(process.env.H || 900) });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const click = async sel => { const r = await X(s => { const b = document.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, t = document.elementFromPoint(x, y); return { x, y, ok: !!t && (t === b || b.contains(t)) }; }, sel);
    if (!r) { bad.push('missing ' + sel); return false; } if (!r.ok) bad.push('covered ' + sel); await p.mouse.click(r.x, r.y); await p.waitForTimeout(500); return true; };
  await X(() => { showScreen('menu'); document.querySelector('.cod-tile.primary').click(); }); await p.waitForTimeout(2000);
  await X(() => { openLoadout(); }); await p.waitForTimeout(1500);
  // weapon select -> PERKS · EQUIPMENT
  await click('[data-l3="cls"]');
  let s = await X(() => ({ mode: L3.mode, cards: document.querySelectorAll('#l3 .pk-card').length, slots: document.querySelectorAll('#l3 .pk-slot').length }));
  console.log('open', JSON.stringify(s)); if (s.mode !== 'pk') bad.push('perk page did not open'); if (s.cards !== 5 || s.slots !== 5) bad.push('cards/slots ' + s.cards + '/' + s.slots);
  await shot('perk1');
  // pick a perk 1 that is not equipped
  const pick = await X(() => { const c = activeClass(); return Object.keys(PERKS).find(k => PERKS[k].t === 1 && k !== c.k); });
  await p.mouse.move(5, 5); await click(`[data-l3="pko:${pick}"]`);
  s = await X(() => activeClass().k); console.log('perk1', pick, s); if (s !== pick) bad.push('perk 1 not equipped');
  // hover updates the info panel
  const hv = await X(() => Object.keys(PERKS).find(k => PERKS[k].t === 1 && k !== activeClass().k));
  const hb = await X(k => { const b = document.querySelector(`[data-l3="pko:${k}"]`).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, hv);
  await p.mouse.move(hb[0], hb[1]); await p.waitForTimeout(400);
  const inf = await X(() => $('pkInfo').textContent); console.log('hover info', inf.slice(0, 60));
  if (!(await X(k => $('pkInfo').textContent.includes(PERKS[k].name), hv))) bad.push('hover did not update the info');
  // every slot: open it with the mouse, equip the 2nd option
  for (const sl of ['k2', 'k3', 'e', 'fu']) {
    await click(`[data-l3="pks:${sl}"]`);
    const opt = await X(sl => { const b = document.querySelectorAll('#l3 .pk-card')[1]; return b ? b.dataset.l3.slice(4) : null; }, sl);
    await click(`[data-l3="pko:${opt}"]`);
    const v = await X(sl => sl === 'fu' ? activeClass().fu : activeClass()[sl], sl);
    console.log('slot', sl, opt, v); if (v !== opt) bad.push(sl + ' not equipped');
    await shot('slot_' + sl);
  }
  // keys 1-5 and LB/RB class switch
  await p.keyboard.press('Digit2'); s = await X(() => PK.slot); if (s !== 'k2') bad.push('key 2 -> ' + s);
  const c0 = await X(() => ACTIVE_CLASS); await X(() => loadoutTab(1)); await p.waitForTimeout(300);
  const c1 = await X(() => ({ i: ACTIVE_CLASS, on: document.querySelector('#l3 .l3-tab.on').textContent, n: activeClass().name }));
  console.log('class', c0, JSON.stringify(c1)); if (c1.i === c0 || c1.on !== c1.n) bad.push('class switch');
  await shot('class2');
  // class card buttons go to weapon select; Escape from the perk page goes to weapon select too
  await click('#pkClass [data-l3="row:s"]'); s = await X(() => ({ m: L3.mode, r: loRow })); console.log('card -> ', JSON.stringify(s)); if (s.m !== 'ws' || s.r !== 's') bad.push('class card secondary');
  await click('[data-l3="cls"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  s = await X(() => L3.mode); if (s !== 'ws') bad.push('escape -> ' + s);
  // CLASS OPTIONS -> old panel; its PERK rows reopen the new page
  await click('[data-l3="cls"]'); await click('[data-l3="pkold"]');
  s = await X(() => ({ m: L3.mode, l3: getComputedStyle($('l3')).display })); if (s.m || s.l3 !== 'none') bad.push('class options ' + JSON.stringify(s));
  await click('#loSlots [data-lo-r="k3"]'); s = await X(() => ({ m: L3.mode, s: PK.slot })); console.log('old row ->', JSON.stringify(s)); if (s.m !== 'pk' || s.s !== 'k3') bad.push('old perk row');
  await X(() => { const c = DEFAULT_CLASSES; }); // keep
  if (errs.length) bad.push('errors ' + errs.slice(0, 3).join(' | '));
  return bad.length ? 'FAIL ' + bad.join(' ; ') : 'PASS';
};
