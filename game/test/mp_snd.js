// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) { await ev(p, n => { const A_ = window.__A; A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.mode = 'osnd'; A_.startMatch('osnd'); }, n); await A.waitForTimeout(n === 'ALPHA' ? 9000 : 10000); }
  for (const p of [A, B]) await ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; window.__A.NET.warmEnd = 0; });
  await A.waitForTimeout(8000);
  const host = await ev(A, () => !!(window.__A.NET.room && window.__A.NET.room.host)), H = host ? A : B, C = host ? B : A;
  const st = p => ev(p, () => { const A_ = window.__A, M = A_.M, sn = M.snd; return { mode: M.mode, round: sn && sn.round, state: sn && sn.state, att: sn && sn.att, wins: sn && sn.wins, bomb: sn && !!sn.bomb, my: M.myTeam, gs: A_.G.state, alive: M.me.alive, rem: [...A_.NET.rem.values()].filter(R => !R.isBot).length, bots: M.entries.filter(e => e.botLabel).length }; });
  const s1 = { host: await st(H), client: await st(C) };
  // force the client onto the attacking side next to site A and finish a plant there
  await ev(H, () => { const A_ = window.__A, sn = A_.M.snd; sn.state = 'live'; sn.t = 90; for (const e of A_.enemies) e.cd = 1e9; });
  const cTeam = await ev(C, () => window.__A.M.myTeam);
  await ev(H, t => { window.__A.M.snd.att = t; }, cTeam);
  await A.waitForTimeout(1500);
  await ev(C, () => { const A_ = window.__A, s = A_.LAYOUT.sites[0]; Object.assign(A_.P, { x: s.x, z: s.z, y: s.y || 0 }); A_.G.spawnProt = 1e9; A_.G.health = 1e9; A_.NET.sa = ['p', 0, 99]; });
  await A.waitForTimeout(4000);
  const s2 = { host: await st(H), client: await st(C) };
  console.log(JSON.stringify({ s1, s2 }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
