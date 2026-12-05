// 1.2.160 menus/sound/gameplay polish: loading screen, settings search, toasts, tooltips, fades, spawn shield, warm-up, cleanup.
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const bad = [];
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  // settings search + fade + settings rows
  await X(p, () => { showScreen('settings'); buildTabs(); renderSettings(); });
  await p.waitForTimeout(300);
  let r = await X(p, () => ({ fade: document.getElementById('settings').classList.contains('p7in'), box: !!document.getElementById('p7Find'), snd: SCHEMA.AUDIO.some(i => i.k === 'uiSfx'), cam: Object.values(SCHEMA).some(L => L.some(i => i.k === 'camFeel')) }));
  if (!r.fade || !r.box || !r.snd || !r.cam) bad.push('settings ' + JSON.stringify(r));
  await p.fill('#p7Find', 'bob'); await p.waitForTimeout(300);
  r = await X(p, () => ({ rows: [...document.querySelectorAll('#setBody .setrow .nm')].map(n => n.firstChild.textContent), heads: document.querySelectorAll('#setBody .sethead').length, reset: getComputedStyle(document.querySelector('#settings [data-act="reset-settings"]')).display, tab: curTab }));
  console.log('search', JSON.stringify(r)); if (!r.rows.some(t => /BOB/.test(t)) || r.reset !== 'none' || r.tab === '__S') bad.push('search ' + JSON.stringify(r));
  await p.click('#p7FindX'); await p.waitForTimeout(200);
  r = await X(p, () => ({ n: document.querySelectorAll('#setBody .setrow').length, s: !!SCHEMA.__S })); if (r.n < 3 || r.s) bad.push('clear ' + JSON.stringify(r));
  // toasts stack, errors are red
  await X(p, () => { toast2('EQUIPPED'); toast2('NOT ENOUGH DZ'); });
  r = await X(p, () => ({ n: document.querySelectorAll('#p7Toasts .p7t').length, err: document.querySelectorAll('#p7Toasts .p7t.err').length }));
  if (r.n !== 2 || r.err !== 1) bad.push('toasts ' + JSON.stringify(r));
  // tooltips in create-a-class
  await X(p, () => { window.L3_CLASSIC = true; openLoadout('menu'); }); await p.waitForTimeout(500);
  const box = await p.evaluate(() => { const e = document.querySelector('#loadout [data-lo-r="k"]'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
  if (!box) bad.push('no perk row'); else { await p.mouse.move(box[0], box[1]); await p.waitForTimeout(300);
    r = await X(p, () => { const t = document.getElementById('p7Tip'); return { on: !!(t && t.classList.contains('on')), txt: t ? t.textContent : '' }; });
    console.log('tip', JSON.stringify(r)); if (!r.on || !/PERK/.test(r.txt)) bad.push('tip ' + JSON.stringify(r)); }
  await X(p, () => { window.L3_CLASSIC = false; showScreen('menu'); });
  // loading screen + warm-up + spawn shields
  await X(p, () => startMatch('tdm', { map: 'killhouse' })); await p.waitForTimeout(1200);
  r = await X(p, () => ({ ls: !!document.getElementById('p7Ls'), segs: document.querySelectorAll('#p7Ls .p7seg i').length, pc: (document.getElementById('p7Pc') || {}).textContent, cls: !!document.querySelector('#p7Ls .p7c'), tip: !!document.querySelector('#lsTip em') }));
  console.log('load', JSON.stringify(r)); if (!r.ls || r.segs !== 20 || !/%$/.test(r.pc || '') || !r.cls || !r.tip) bad.push('load ' + JSON.stringify(r));
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing' && !(G.holdT > 0))) break; }
  r = await X(p, () => ({ thumb: !!THUMB.cache[thumbKey(activeClass().p)], q: P8_GET().warmQ.length }));
  console.log('warm', JSON.stringify(r)); if (!r.thumb) bad.push('warm ' + JSON.stringify(r));
  await X(p, () => { const e = enemies.find(x => x.entry); e.spawnProt = 1; G.spawnProt = 1.2; G.finT = 0; });
  await p.waitForTimeout(300);
  r = await X(p, () => ({ bub: enemies.some(e => e.p8b && e.p8b.visible), me: document.body.classList.contains('p8sh') }));
  if (!r.bub || !r.me) bad.push('shield ' + JSON.stringify(r));
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(500); if (await X(p, () => !(G.spawnProt > 0) && !enemies.some(e => e.spawnProt > 0))) break; }
  await p.waitForTimeout(400);
  r = await X(p, () => ({ bub: enemies.some(e => e.p8b && e.p8b.visible && e.spawnProt <= 0), me: document.body.classList.contains('p8sh') })); if (r.bub || r.me) bad.push('shield off ' + JSON.stringify(r));
  // camera dip on a hard landing
  r = await X(p, () => { G.landT = 0.8; const y0 = P.y + P.eye; updatePlayer(1 / 60); return { dip: P8_GET().dip, dy: +(camera.position.y - (P.y + P.eye)).toFixed(3) }; });
  console.log('dip', JSON.stringify(r)); if (!(r.dip > 0)) bad.push('dip ' + JSON.stringify(r));
  await X(p, () => leaveGame()); await p.waitForTimeout(500);
  r = await X(p, () => ({ swept: P8_GET().swept, low: document.body.classList.contains('p6low') })); if (!r.swept || r.low) bad.push('sweep ' + JSON.stringify(r));
  return bad;
};
