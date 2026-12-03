// TEST APP: a PRIME camo for 5 minutes in the shop (not in the live game); buy it, then the offer ends
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const r = await p.evaluate(async () => { const A = window.__A, wait = ms => new Promise(q => setTimeout(q, ms)), r = {};
    A.openRewards(); await wait(200); r.live = !!document.querySelector('.sh-prime');
    window.SH_TESTDZ = 1; await wait(1200); A.openRewards(); await wait(200);
    r.test = !!document.querySelector('.sh-prime'); const G = window.SHP_GET(); r.id = G.S.id; r.name = G.COS[G.S.id].name; r.clock = document.getElementById('shPrimeT').textContent;
    r.price = document.querySelector('.sh-prime .sh-dz').textContent; return r; });
  console.log(JSON.stringify(r));
  await p.waitForFunction(() => !document.querySelector('#rewards img[data-pk]'), null, { timeout: 120000 }).catch(() => {});
  await p.screenshot({ path: out + '/shop_prime.png' });
  const r2 = await p.evaluate(async () => { const A = window.__A, P = A.PROG, wait = ms => new Promise(q => setTimeout(q, ms)), S = window.SHP_GET().S, id = S.id, b = () => document.querySelector(`.sh-prime [data-act="rw-sh-qb-${id}"]`);
    const d0 = P.dz; b().click(); await wait(50); const conf = b().textContent; b().click(); await wait(50); const owned = !!P.owned[id], paid = d0 - P.dz, vid = !!document.querySelector('#secVid video'); document.querySelector('#secVid') && document.querySelector('#secVid').click(); await wait(400);
    S.end = Date.now() - 1; await wait(1300); return { conf, owned, paid, vid, vidGone: !document.querySelector('#secVid'), goneAfter: !document.querySelector('.sh-prime') }; });
  console.log(JSON.stringify(r2));
  if (r.live || !r.test || !r2.owned || !r2.goneAfter || r2.paid !== 25000 || !r2.vid || !r2.vidGone) throw new Error('prime wrong');
};
