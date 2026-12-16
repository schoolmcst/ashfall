// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages, mpJoin, mpChecks } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const out = {}, T = mpChecks();
  for (const mode of ['octf', 'ohp', 'ogun']) {
    const { H, C } = await mpJoin(pages, mode);   // through the lobby, its countdown and the class pick (1.2.7x+)
    for (const p of pages) await ev(p, () => { for (const e of window.__A.enemies) e.cd = 1e9; window.__A.G.spawnProt = 1e9; });
    await ev(H, () => { const A_ = window.__A, M = A_.M; if (M.hp) { M.hp.wait = 0; M.hp.idx = 1; } M.teamScore = [2, 1]; if (M.ctf) { M.ctf.flags[0].state = 'dropped'; M.ctf.flags[0].x = 3; M.ctf.flags[0].z = 4; M.ctf.flags[0].dropT = 30; } });
    await A.waitForTimeout(3000);
    const st = p => ev(p, () => { const A_ = window.__A, M = A_.M; return { mode: M.mode, online: M.online, ts: M.teamScore && M.teamScore.slice(), hp: M.hp && [M.hp.idx, Math.round(M.hp.t), M.hp.status], flag0: M.ctf && [M.ctf.flags[0].state, M.ctf.flags[0].x, M.ctf.flags[0].z], level: M.me.level, gun: A_.W[A_.G.cur] && A_.W[A_.G.cur].name, bots: M.entries.filter(e => e.botLabel).length, rem: [...A_.NET.rem.values()].filter(R => !R.isBot).length, map: A_.curMap, ob: A_.NET.ob, st: A_.G.state, peers: A_.NET.room ? A_.NET.room.peers().map(p => [p.sameTab ? 'me' : 'o', p.presence && p.presence.ho, p.presence && p.presence.mp, p.presence && !!p.presence.ob]) : null }; });
    const o = out[mode] = { host: await st(H), client: await st(C) }, h = o.host, c = o.client;
    T.check(mode + ': both in the match', h.online && c.online && h.mode === c.mode && h.map === c.map && c.st === 'playing', [h.st, c.st]);
    if (mode !== 'ogun') T.check(mode + ': the joiner gets the host\'s team scores', JSON.stringify(h.ts) === JSON.stringify(c.ts), [h.ts, c.ts]);
    if (h.flag0) T.check(mode + ': the joiner sees the dropped flag', c.flag0 && c.flag0[0] === 'dropped' && Math.abs(c.flag0[1] - 3) < 0.5 && Math.abs(c.flag0[2] - 4) < 0.5, c.flag0);
    if (h.hp) T.check(mode + ': the joiner\'s hardpoint follows the host', c.hp && c.hp[0] === h.hp[0], [h.hp, c.hp]);
  }
  await A.screenshot({ path: 'mp_obj_A.png' });
  console.log(JSON.stringify(out, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  const f = T.done(); await close(); process.exit(f ? 1 : 0);
})();
