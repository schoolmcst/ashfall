// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages, mpJoin, mpChecks } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const out = {}, T = mpChecks();
  {
    const mode = 'otdm';
    const { H, C } = await mpJoin(pages, mode);   // through the lobby, its countdown and the class pick
    for (const p of pages) await ev(p, () => { const G = window.__A.G; G.health = G.maxHp = 1e6; window.__A.M.cfg.score = 1; for (const e of window.__A.enemies) e.cd = 1e9; });
    await A.waitForTimeout(4000);   // let the new limit reach both games before the winning kill
    out.map0 = await ev(H, () => window.__A.curMap);
    await ev(H, () => { window.__A.NET.k = 1; });
    const st = p => ev(p, () => { const A_ = window.__A; return { state: A_.G.state, endT: Math.round(A_.NET.endT), opts: A_.MV.opts, voHost: A_.NET.voHost, mine: A_.MV.mine, box: !!document.getElementById('mapVote'), map: A_.curMap }; });
    // the host's end screen can stall its page a few seconds in this software-rendered container (a link can drop and come
    // back), so give the joiner up to 20 s to see the winning kill and the vote
    for (let i = 0; i < 40; i++) { await A.waitForTimeout(500); const c = await st(C); if (c.state === 'over' && (c.opts || c.voHost)) break; }
    out.inter = { host: await st(H), client: await st(C) };
    T.check('the host ends the match and offers maps', out.inter.host.state === 'over' && (out.inter.host.opts || []).length === 3, out.inter.host);
    T.check('the joiner ends with it and sees the same maps', out.inter.client.state === 'over' && JSON.stringify(out.inter.client.opts || out.inter.client.voHost) === JSON.stringify(out.inter.host.opts), out.inter.client);
    const opts = out.inter.host.opts || [];
    if (opts.length) {
      await ev(C, id => { const b = document.querySelector('#mapVote [data-mv="' + id + '"]'); if (b) b.click(); else window.__A.mvRender(true); }, opts[2]);
      await ev(H, id => { const b = document.querySelector('#mapVote [data-mv="' + id + '"]'); if (b) b.click(); }, opts[2]);
      await A.waitForTimeout(2500);
      out.count = await ev(H, () => window.__A.mvCount());
      T.check('the host counts both votes', out.count && out.count[opts[2]] === 2, out.count);
      await ev(C, () => { window.__A.G.noRender = false; }); await A.waitForTimeout(1200); await C.screenshot({ path: (process.env.SHOTS || '.') + '/vote_client.png' }); await ev(C, () => { window.__A.G.noRender = true; });
      await ev(H, () => { window.__A.NET.endT = 0.5; });
      await A.waitForTimeout(9000);
      out.after = { want: opts[2], host: await st(H), client: await st(C) };
      T.check('both play the voted map next', out.after.host.map === opts[2] && out.after.client.map === opts[2] && out.after.client.state === 'playing', [out.after.host.map, out.after.client.map]);
      out.cdbg = await ev(C, () => ({ err: (document.getElementById('err') || {}).textContent, on: window.__A.NET.on, room: !!window.__A.NET.room, ep: window.__A.NET.ep, frames: window.__fr || 0, now: Math.round(performance.now()) }));
      await A.waitForTimeout(3000); out.cdbg2 = await ev(C, () => ({ endT: window.__A.NET.endT, map: window.__A.curMap, st: window.__A.G.state }));
    }
  }
  await A.screenshot({ path: (process.env.SHOTS || '.') + '/mp_vote_A.png' });
  console.log(JSON.stringify(out, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  const f = T.done(); await close(); process.exit(f ? 1 : 0);
})();
