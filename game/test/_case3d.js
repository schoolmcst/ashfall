// pictures of the STASH CASE opening and the packs tearing open: SHOTS=dir CASE=half
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', id = process.env.CASE || 'half'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const shot = async n => { await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, n + '.png') }); console.log('shot', n); };
  await p.evaluate(async () => { const A = window.__A, w = t => new Promise(r => setTimeout(r, t)); A.PROG.dz = 1000000; A.openRewards(); await w(200); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); await w(300); document.querySelector('.bk').scrollIntoView(); });
  await shot('case_shelf');
  await p.evaluate(id => { document.querySelector('[data-act="rw-bk-' + id + '"]').click(); window.SJ3_STEP(1.2); }, id); await shot('case_1_closed');
  // the 3D frames are stepped by hand (no timers: this container is far slower than real time)
  await p.evaluate(() => { const J = window.SJ3_GET(); J.state = 'charge'; J.lv = 2; J.beat = 1; J.camK = 0; J.rar = 2; window.SJ3_STEP(0.3); }); await shot('case_2_charge');
  await p.evaluate(() => { const J = window.SJ3_GET(); J.state = 'unscrew'; J.t0 = J.t; window.SJ3_STEP(0.5); }); await shot('case_3_latches');
  await p.evaluate(() => { const J = window.SJ3_GET(); J.onDone = () => {}; window.SJ3_STEP(0.55); window.SJ3_STEP(0.2); document.querySelectorAll('.sj3-flash').forEach(f => f.remove()); }); await shot('case_4_lid');
  await p.evaluate(() => { window.SJ3_STEP(0.8); }); await shot('case_5_open');
  // the packs, frozen at each step (no transitions; this container is too slow for real timing)
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#bkOv *{transition:none!important;animation:none!important}'; document.head.appendChild(st); const ov = document.getElementById('bkOv'); ov.querySelectorAll('.sj3-flash').forEach(f => f.remove()); ov.classList.add('open'); });
  await shot('case_6_packs');
  await p.evaluate(() => { const c = [...document.querySelectorAll('#bkOv .bko-p')]; c.forEach((e, i) => { if (i < 9) e.classList.add('tear'); if (i < 6) e.classList.add('flip'); }); }); await shot('case_7_tearing');
  await p.evaluate(() => { document.querySelectorAll('#bkOv .bko-p').forEach(e => e.classList.add('tear', 'flip')); document.querySelector('#bkOv .bko-sum').classList.remove('hide'); }); await shot('case_8_done');
  const pk = await p.evaluate(() => { const o = {}; for (const t of ['mylar', 'pouch', 'gummy', 'cart']) for (let s = 0; s < 2; s++) o[t + s] = window.PKG_URL(t, s * 3 + 1); return o; });
  await p.setContent(`<body style="margin:0;background:#15171c;display:flex;flex-wrap:wrap;gap:14px;padding:14px">${Object.values(pk).map(u => `<img src="${u}" style="width:300px">`).join('')}</body>`); await shot('case_9_packaging');
};
