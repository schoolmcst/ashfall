// pictures of the 3D openings: SHOTS=dir WHAT=case|jar|grinder|king CASE=half  (frames are stepped by hand: this container is slow)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', what = process.env.WHAT || 'case', id = process.env.CASE || 'half'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); window.__stepU = async (cond, max) => { const w = t => new Promise(r => setTimeout(r, t)); for (let i = 0; i < (max || 400); i++) { if (cond()) return true; window.SJ3_STEP(1 / 15); await w(5); } return false; }; });
  const T0 = Date.now(); const shot = async n => { console.log('t', ((Date.now() - T0) / 1000).toFixed(0)); await p.waitForTimeout(120); await p.screenshot({ path: path.join(out, 'op_' + what + '_' + n + '.png') }); console.log('shot', n); };
  const ev = (f, a) => p.evaluate(f, a);
  await ev(async () => { const A = window.__A, w = t => new Promise(r => setTimeout(r, t)); A.PROG.dz = 10000000; A.openRewards(); await w(200); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); await w(300); });
  if (what === 'case') {
    await ev(id => { document.querySelector('[data-act="rw-bk-' + id + '"]').click(); window.SJ3_STEP(1); }, id); await shot('1_closed');
    await ev(async () => { document.querySelector('[data-act="rw-bk-crack"]').click(); const J = window.SJ3_GET(); await window.__stepU(() => J.state !== 'charge' || (J.lv >= 1 && J.beat > 0.5), 200); }); await shot('2_charge');
    await ev(async () => { const J = window.SJ3_GET(); await window.__stepU(() => J.state === 'unscrew' && J.t - J.t0 > 0.75); }); await shot('3_latches');
    await ev(async () => { const J = window.SJ3_GET(); await window.__stepU(() => J.state === 'pop' && J.t - J.t0 > 0.9); }); await shot('4_lid');
    await ev(async () => { const O = window.OP_GET(); await window.__stepU(() => O.seq && O.seq.i === 0 && O.seq.t / O.seq.cur.len > 0.3); }); await shot('5_tear');
    await ev(async () => { const O = window.OP_GET(); await window.__stepU(() => O.seq && O.seq.i === 0 && O.seq.t / O.seq.cur.len > 0.62); }); await shot('6_item');
    await ev(async () => { const O = window.OP_GET(); await window.__stepU(() => O.seq && O.seq.i >= Math.floor(O.seq.list.length / 2), 3000); }); await shot('7_shelf');
    await ev(async () => { const O = window.OP_GET(); await window.__stepU(() => O.seq && O.seq.i === O.seq.list.length - 1 && O.seq.t / O.seq.cur.len > 0.66, 3000); }); await shot('8_best');
    await ev(async () => { await window.__stepU(() => document.querySelector('#bkOv.done'), 3000); window.SJ3_STEP(0.5); const st = document.createElement('style'); st.textContent = '#bkOv *{transition:none!important;animation:none!important}'; document.head.appendChild(st); }); await shot('9_done');
    return;
  }
  const act = { jar: 'rw-stp-buy', grinder: 'rw-sjp-grinder', king: 'rw-sjp-king' }[what];
  await ev(a => { (document.querySelector('[data-act="' + a + '"]') || document.querySelector('[data-act^="rw-stp"]')).click(); window.SJ3_STEP(1); }, act); await shot('1_closed');
  await ev(async () => { document.querySelector('[data-act="rw-pkcrack"]').click(); const J = window.SJ3_GET(); await window.__stepU(() => J.state !== 'charge' || (J.lv >= 1 && J.beat > 0.5), 200); }); await shot('2_charge');
  await ev(async () => { const J = window.SJ3_GET(); await window.__stepU(() => J.state === 'unscrew' && J.t - J.t0 > 0.6); }); await shot('3_open');
  for (const [n, tt] of [['4_pop', 0.35], ['5_pop', 0.8], ['6_pop', 1.5], ['7_pop', 2.3], ['7b_pop', 3.2]]) { await ev(async tt => { const J = window.SJ3_GET(); document.querySelectorAll('.sj3-flash').forEach(f => f.remove()); await window.__stepU(() => J.state === 'pop' && J.t - J.t0 > tt); }, tt); await shot(n); }
  await ev(async () => { await window.__stepU(() => document.querySelector('#pkOv.sj3-done'), 600); window.SJ3_STEP(0.6); const st = document.createElement('style'); st.textContent = '#pkOv *{transition:none!important;animation:none!important}'; document.head.appendChild(st); }); await shot('8_done');
};
