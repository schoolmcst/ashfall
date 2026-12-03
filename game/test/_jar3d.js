// the 3D STASH JAR: shelf picture, then the opening stepped frame by frame (the live loop is stopped for pictures)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', pre = process.env.PK ? process.env.PK + '_' : ''; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  await p.evaluate(async () => { const A = window.__A; A.PROG.dz = 100000; A.PROG.pkt = 2; A.openRewards(); await new Promise(r => setTimeout(r, 200)); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); });
  await p.waitForTimeout(800); await p.screenshot({ path: path.join(out, pre + 'j3_0_shelf.png'), clip: { x: 300, y: 60, width: 1260, height: 560 } });
  await p.evaluate(k => { window.__PK = k; }, process.env.PK || ''); const R = +(process.env.RAR || 3), rv = [0.3, 0.7, 0.9, 0.995][R];
  await p.evaluate(rv => { const real = Math.random; Math.random = () => rv; document.querySelector(window.__PK ? '[data-act="rw-sjp-' + window.__PK + '"]' : '[data-act="rw-stp-open"]').click(); Math.random = real; }, rv);
  await p.waitForTimeout(300); await p.evaluate(() => window.SJ3_STEP(1.0)); await p.screenshot({ path: path.join(out, pre + 'j3_1_closed.png') });
  // click: the charge beats run on timers; hold the live loop and step through it
  await p.evaluate(() => { document.querySelector('#pkOv .pko-pack').click(); });
  const shots = [['2_charge', 0.4], ['3_charge2', 0.0], ['4_unscrew', 0.0], ['5_pop', 0.0], ['6_beam', 0.0]];
  // wait for each beat
  await p.evaluate(() => window.SJ3_STEP(0.35)); await p.screenshot({ path: path.join(out, pre + 'j3_2_charge.png') });
  await p.waitForFunction(() => window.SJ3_GET().state === 'unscrew' || window.SJ3_GET().state === 'pop', null, { timeout: 15000 });
  await p.evaluate(() => { const J = window.SJ3_GET(); J.state = 'unscrew'; J.t0 = J.t; window.SJ3_STEP(0.55); }); await p.screenshot({ path: path.join(out, pre + 'j3_3_unscrew.png') });
  await p.evaluate(() => window.SJ3_STEP(0.5)); // reaches the pop
  await p.evaluate(() => { const st = document.createElement('style'); st.id = 'jarHold'; st.textContent = '#pkOv .pko-res{display:none!important}#pkOv.sj3.sj3-done .pko-pack{position:relative;opacity:1}'; document.head.appendChild(st); });
  await p.evaluate(() => window.SJ3_STEP(0.12)); await p.screenshot({ path: path.join(out, pre + 'j3_4_pop.png') });
  await p.evaluate(() => window.SJ3_STEP(0.45)); await p.screenshot({ path: path.join(out, pre + 'j3_5_beam.png') });
  await p.evaluate(() => document.getElementById('jarHold').remove()); await p.waitForTimeout(1500); await p.evaluate(() => window.SJ3_STEP(0.6)); await p.screenshot({ path: path.join(out, pre + 'j3_6_item.png') });
  const r = await p.evaluate(() => ({ shown: !!document.querySelector('#pkOv .pko-res:not(.hide)'), rar: window.__A.PK3.st().cur.it.r, state: window.SJ3_GET().state, err: document.querySelector('#errBox') ? document.querySelector('#errBox').textContent.slice(0, 200) : '' }));
  console.log(JSON.stringify(r));
};
