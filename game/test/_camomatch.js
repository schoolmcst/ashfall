// debug: equip a camo in the locker, start a match, check the held gun (and a respawn / class swap) wears it
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp';
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG, w = t => new Promise(r => setTimeout(r, t)), now = Date.now(), res = [];
    const guns = ['kv47', 'marc']; for (const g of guns) for (const id of ['g_gold', 'g_diamond', 'g_nova', 'gs_sprout']) P.owned[id + '@' + g] = now;
    for (const id of ['dragon', 'cobalt', 'digurban']) P.owned[id] = now;
    const count = (g, id) => { let n = 0, tot = 0; const want = window.LKS_GET().mat(id); g.traverse(o => { if (!o.isMesh) return; tot++; if (o.material === want) n++; }); return n + '/' + tot; };
    for (const id of ['dragon', 'g_gold', 'g_diamond', 'g_nova', 'gs_sprout', 'cobalt', 'digurban']) {
      P.equip.guns = { kv47: id }; P.equip.all = null; A.saveProg();
      A.startGame(); A.G.breakT = 1e9; await w(250);
      A.equipClass({ p: 'kv47', s: 'sidearm', e: 'frag', k: 'none' }); await w(50);
      const g = A.gunObjs[0]; res.push([id, A.camoFor('kv47'), count(g, id), A.W[0] && A.W[0].def && A.W[0].def.id]);
      A.leaveGame && A.leaveGame(); await w(150);
    }
    return res; });
  console.log(JSON.stringify(r)); console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
};
