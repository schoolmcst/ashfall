// zombies party + quick play drop-in: three pages, real WebRTC, local signalling stand-in. SHOTS=dir node mp_zomb.js
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(3, 39555);
  const [A, B, C] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const OUT = process.env.SHOTS || '.';
  const shot = async (p, n) => { await ev(p, () => { window.__A.G.noRender = false; const s = document.getElementById('hcSplash'); if (s) s.remove(); }); await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/' + n + '.png', timeout: 60000 }).catch(() => console.log('SHOT FAILED ' + n)); await ev(p, () => { window.__A.G.noRender = true; }); };
  const st = p => ev(p, () => { const A_ = window.__A, ZC = A_.ZC; return { conn: ZC.conn, host: A_.zcHost(), inGame: ZC.inGame, state: A_.G.state, map: A_.curMap, round: A_.Z.round, pts: A_.G.points, kills: A_.G.kills, zombies: A_.enemies.filter(e => e.zombie).length, proxies: ZC.prox.size, mates: [...ZC.rem.values()].map(R => R.n + (R.inGame ? '+' : '') + (R.dn ? ' DOWN' : '') + (R.av ? ' (seen)' : '')), down: ZC.down, dead: ZC.dead }; });

  const unpause = p => ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = G.pausedFrom || 'playing'; });
  // B joins A's party with A's friend code
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO'], [C, 'CHARLIE']]) await ev(p, n => { window.__A.NET.nick = n; window.__A.G.noRender = true; }, n);
  await A.waitForTimeout(8000);   // everyone hosts their own party room first
  const codeA = await ev(A, () => window.__A.MYCODE);
  await ev(B, c => window.__A.partyJoin(c), codeA);
  await A.waitForTimeout(6000);
  const party = [await ev(A, () => window.__A.partyMembers().map(m => m.name)), await ev(B, () => window.__A.partyMembers().map(m => m.name + (m.lead ? '*' : '')))];
  // both open the zombies lobby in co-op: B (not the leader) must wait
  for (const p of [A, B]) await ev(p, () => { const A_ = window.__A; A_.ZL.net = 'coop'; A_.openZLobby(); });
  await A.waitForTimeout(2500);
  const lobB = await ev(B, () => ({ btn: document.querySelector('#lobSel .cod-go').innerText.replace(/\n/g, ' '), dis: document.querySelector('#lobSel .cod-go').disabled, party: !!document.getElementById('partyBox'), chat: !!document.getElementById('lobChatIn'), svc: (document.getElementById('netSvc') || {}).textContent }));
  await ev(B, () => { const s = document.getElementById('hcSplash'); if (s) s.remove(); window.__A.G.noRender = false; }); await A.waitForTimeout(800); await B.screenshot({ path: OUT + '/zp_lobby_member.png', timeout: 60000 }).catch(() => {});
  await ev(A, () => { const s = document.getElementById('hcSplash'); if (s) s.remove(); window.__A.G.noRender = false; }); await A.waitForTimeout(800); await A.screenshot({ path: OUT + '/zp_lobby_leader.png', timeout: 60000 }).catch(() => {});
  for (const p of [A, B]) await ev(p, () => { window.__A.G.noRender = true; });
  // the leader presses QUICK PLAY: hosts a game and starts at once; the party member follows
  await ev(A, () => window.__A.zombAct('z-start'));
  await A.waitForTimeout(16000);
  for (const p of [A, B]) await unpause(p);
  const s1 = [await st(A), await st(B)];
  // a stranger presses QUICK PLAY: drops into the running game
  await ev(C, () => { const A_ = window.__A; A_.ZL.net = 'coop'; A_.openZLobby(); A_.zombAct('z-start'); });
  await A.waitForTimeout(16000);
  for (const p of pages) await unpause(p);
  const s2 = [await st(A), await st(B), await st(C)];
  console.log(JSON.stringify({ party, lobB, s1, s2 }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
