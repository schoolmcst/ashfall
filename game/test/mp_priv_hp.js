// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const st = p => ev(p, () => { const { NET, G } = window.__A, M = window.__A.M; return { host: !!(NET.room && NET.room.host), state: G.state, screen: window.__A.curScreen, mode: M.mode, cfg: NET.priv && NET.priv.cfg, started: NET.priv && NET.priv.started, rem: [...NET.rem.values()].map(R => R.entry.name + (R.isBot ? '' : '*')).join(' '), bots: M.entries.filter(e => e.botLabel).length, map: window.__A.curMap, t: Math.round(M.t), ep: NET.ep, plist: (document.getElementById('plPlayers') || {}).innerText }; });
  const join = (p, n) => ev(p, n => { const A_ = window.__A; A_.NET.nick = n; A_.NET.code = 'crew9'; A_.G.noRender = true; A_.LOBBY.mode = 'otdm'; A_.toLobby(); A_.actions('custom'); document.getElementById('netCodeGo').click(); }, n);
  await ev(A, () => { window.__A.toLobby(); window.__A.G.noRender = true; }); await A.waitForTimeout(500); await A.screenshot({ path: 'app_lobby.png' }); await ev(A, () => window.__A.actions('custom')); await A.waitForTimeout(500); await A.screenshot({ path: 'app_custom.png' });
  await join(A, 'ALPHA'); await A.waitForTimeout(7000);
  await ev(A, () => { const N = window.__A.NET; Object.assign(N.priv.cfg, { md: 'hp', b: 3, tl: 1, sc: 150, mp: 'dustwater' }); window.__A.renderPlobby(true); });
  await ev(A, () => { const b = [...document.querySelectorAll('#plSet .seg button')].find(x => x.textContent === 'HARDPOINT'); b.click(); });
  await join(B, 'BRAVO'); await A.waitForTimeout(12000);
  const lobbyA = await st(A), lobbyB = await st(B);
  console.log('PEERS', JSON.stringify(await ev(A, () => window.__A.NET.room.peers().map(p => [p.peer, p.kind, p.presence && p.presence.on, p.presence && p.presence.n]))));
  console.log('FLAGS', JSON.stringify(await ev(A, () => { const A_ = window.__A; return { on: A_.NET.on, room: !!A_.NET.room, online: A_.M.online, mode: A_.M.mode, st: A_.G.state, rem: A_.NET.rem.size, me: A_.NET.me, teamSet: A_.NET.teamSet }; })));
  await A.screenshot({ path: 'priv_hp_host.png' }); await B.screenshot({ path: 'priv_hp_guest.png' });
  await ev(A, () => document.getElementById('plStart').click()); await A.waitForTimeout(6000);
  const playA = await st(A), playB = await st(B);
  await ev(A, () => { window.__A.M.t = 57; }); await A.waitForTimeout(6000);
  const overA = await st(A), overB = await st(B);
  await ev(A, () => { window.__A.NET.endT = 0.5; }); await A.waitForTimeout(12000);
  const dbg = await ev(A, () => ({ endT: window.__A.NET.endT, err: (document.getElementById('err') || {}).textContent, over: window.__A.M.over }));
  console.log('DBG', JSON.stringify(dbg));
  const nextA = await st(A), nextB = await st(B);
  console.log(JSON.stringify({ lobbyA, lobbyB, playA, playB, overA, overB, nextA, nextB }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
