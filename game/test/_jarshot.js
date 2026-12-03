// the STASH PACK jar: on the PACKS tab, then the opening animation frame by frame (pictures)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  await p.evaluate(async () => { const A = window.__A, P = A.PROG; P.dz = 100000; P.pkt = 2; A.openRewards(); await new Promise(r => setTimeout(r, 200)); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); });
  await p.waitForTimeout(600); await p.screenshot({ path: path.join(out, 'jar_0_shelf.png'), clip: { x: 300, y: 60, width: 1260, height: 330 } });
  // force a legendary pull so the glow climbs every colour
  await p.evaluate(() => { const A = window.__A; window.__forceR = 3; const real = Math.random; Math.random = () => 0.995; document.querySelector('[data-act="rw-stp-open"]').click(); Math.random = real; });
  await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'jar_1_closed.png') });
  await p.evaluate(() => document.querySelector('#pkOv .pko-pack').click());
  await p.waitForFunction(() => (document.querySelector('#pkOv').dataset.r | 0) >= 2 || document.querySelector('#pkOv').classList.contains('open')); await p.screenshot({ path: path.join(out, 'jar_2_shake.png') });
  await p.waitForFunction(() => document.querySelector('#pkOv').classList.contains('open'));
  // freeze the opening and step through it (this container is too slow to catch it live)
  await p.evaluate(() => { const st = document.createElement('style'); st.id = 'jarHold'; st.textContent = '#pkOv .pko-res{display:none!important}#pkOv .pko-pack{display:block!important}'; document.head.appendChild(st); for (const a of document.getAnimations()) a.pause(); });
  for (const [k, t] of [['3_unscrew', 350], ['4_smoke', 800], ['5_beam', 1150]]) { await p.evaluate(t => { for (const a of document.getAnimations()) { const d = (a.effect.getTiming().delay || 0); a.currentTime = t; } }, t); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, 'jar_' + k + '.png') }); }
  await p.evaluate(() => { document.getElementById('jarHold').remove(); for (const a of document.getAnimations()) a.play(); }); await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(out, 'jar_6_item.png') });
  const r = await p.evaluate(() => ({ shown: !!document.querySelector('#pkOv .pko-res:not(.hide)'), rar: window.__A.PK3.st().cur.it.r }));
  console.log(JSON.stringify(r));
};
