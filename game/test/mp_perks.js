// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  // online perks: Shadow hides you from the other player's UAV; a stun reaches the other player's screen; blast damage arrives as an explosion
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) await ev(p, n => { const A_ = window.__A; A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.playlist = ['otdm']; A_.toLobby(); }, n);
  await ev(A, () => window.__A.actions('lob-start')); await A.waitForTimeout(12000);
  await ev(B, () => window.__A.actions('lob-start')); await A.waitForTimeout(12000);
  for (const p of [A, B]) await ev(p, () => { if (window.__A.NET.priv) window.__A.NET.priv.lt = 1; });
  await A.waitForTimeout(30000);   // match start: loading + class pick
  for (const p of [A, B]) await ev(p, () => { const A_ = window.__A; A_.G.holdT = 0; A_.G.loadT = 0; A_.G.spawnProt = 0; });
  await ev(A, () => { const A_ = window.__A; for (const c of A_.CLASSES) c.k = 'ghost'; A_.G.perks = ['ghost', 'quick', 'tough']; });
  await A.waitForTimeout(6000);
  const remoteOf = p => ev(p, () => { const A_ = window.__A, e = A_.enemies.find(x => x.net && !x.entry.botLabel && x.entry.name && !/BOT/.test(x.entry.name)); return e ? { name: e.entry.name, ghost: !!e.ghost, team: e.team, myTeam: A_.M.myTeam, x: e.group.position.x, z: e.group.position.z } : null; });
  const bSeesA = await remoteOf(B);
  const uav = await ev(B, () => { const A_ = window.__A; A_.STK.uavT = 10; const e = A_.enemies.find(x => x.net && x.entry && x.entry.name === 'ALPHA'); return e ? A_.stkSeen(e) : 'no ALPHA'; });
  // stun 3 m in front of BRAVO, thrown by ALPHA
  const pt = await ev(B, () => { const A_ = window.__A, P = A_.P; A_.G.state = 'playing'; return { x: P.x - Math.sin(P.yaw) * 3, y: P.y + 1.5, z: P.z - Math.cos(P.yaw) * 3 }; });
  await ev(A, p => { window.__A.stunBlast(p); }, pt);
  let flash = 0; for (let i = 0; i < 16 && flash < 0.05; i++) { await A.waitForTimeout(500); flash = await ev(B, () => +getComputedStyle(document.getElementById('flashW')).opacity); }
  const hpB = await ev(B, () => window.__A.G.health);
  console.log(JSON.stringify({ bSeesA, uavShowsShadowPlayer: uav, stunFlashOnB: flash, hpB, aSeesB: await remoteOf(A) }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
