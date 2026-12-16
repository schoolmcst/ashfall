// party leader moves the party: matches, lobby, zombies <-> multiplayer; leaving on purpose sticks. SHOTS=dir node mp_party2.js
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(3, 39575);
  const [A, B, C] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const OUT = process.env.SHOTS || '.';
  const shot = async (p, n) => { await ev(p, () => { window.__A.G.noRender = false; const s = document.getElementById('hcSplash'); if (s) s.remove(); }); await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/' + n + '.png', timeout: 60000 }).catch(() => console.log('SHOT FAILED ' + n)); await ev(p, () => { window.__A.G.noRender = true; }); };
  const st = p => ev(p, () => { const A_ = window.__A, ZC = A_.ZC; return { conn: ZC.conn, host: A_.zcHost(), inGame: ZC.inGame, state: A_.G.state, map: A_.curMap, round: A_.Z.round, pts: A_.G.points, kills: A_.G.kills, zombies: A_.enemies.filter(e => e.zombie).length, proxies: ZC.prox.size, mates: [...ZC.rem.values()].map(R => R.n + (R.inGame ? '+' : '') + (R.dn ? ' DOWN' : '') + (R.av ? ' (seen)' : '')), down: ZC.down, dead: ZC.dead }; });

  const unpause = p => ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = G.pausedFrom || 'playing'; });
  const where = p => ev(p, () => { const A_ = window.__A; return { seen: A_.PARTY.seen, state: A_.G.state, scr: A_.curScreen, z: !!A_.ZL.on, slot: A_.NET.room && A_.NET.room.slot || '', zc: A_.ZC.on && A_.ZC.room && A_.ZC.room.slot || '', w: A_.partyWhere().w }; });
  const all = async () => [await where(A), await where(B), await where(C)];
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO'], [C, 'CHARLIE']]) await ev(p, n => { window.__A.NET.nick = n; window.__A.G.noRender = true; const s = document.getElementById('hcSplash'); if (s) s.remove(); }, n);
  await A.waitForTimeout(8000);
  const codeA = await ev(A, () => window.__A.MYCODE);
  for (const p of [B, C]) await ev(p, c => window.__A.partyJoin(c), codeA);
  await A.waitForTimeout(6000);
  const r = {};
  r.party = await ev(A, () => window.__A.partyMembers().map(m => m.name));
  for (const p of pages) await ev(p, () => { window.__A.LOBBY.mode = 'otdm'; window.__A.toLobby(); });
  await A.waitForTimeout(1500);
  // 1. the leader quick plays: everyone follows into the match
  await ev(A, () => window.__A.startMatch('otdm'));
  await A.waitForTimeout(18000); for (const p of pages) await unpause(p);
  r.inMatch = await all();
  await shot(B, 'pt_1_follow');
  // 2. BRAVO leaves the match on purpose and stays out (even when the match changes host)
  await ev(B, () => window.__A.toLobby());
  await A.waitForTimeout(3000);
  await ev(C, () => { window.__A.toLobby(); });   // charlie leaves too, so the match may change host / slot
  await A.waitForTimeout(3000);
  await ev(C, () => { window.__A.PARTY.seen = window.__A.PARTY.seen; });
  await A.waitForTimeout(12000);
  r.leftStaysOut = await all();
  // 3. the leader leaves: everyone ends up in the multiplayer lobby. First put everyone back in the match by a new move
  await ev(A, () => window.__A.toLobby()); await A.waitForTimeout(2500);
  await ev(A, () => window.__A.startMatch('otdm'));
  await A.waitForTimeout(18000); for (const p of pages) await unpause(p);
  r.backIn = await all();
  await ev(A, () => window.__A.toLobby());
  await A.waitForTimeout(5000);
  r.leaderLeft = await all();
  await shot(C, 'pt_3_lobby');
  // 4. leader -> zombies lobby: everyone goes to zombies
  await ev(A, () => { const A_ = window.__A; A_.ZL.net = 'solo'; A_.openZLobby(); });
  await A.waitForTimeout(2000);
  r.toZ2s = await all(); r.seen2s = [await ev(B, () => window.__A.PARTY.seen), await ev(C, () => window.__A.PARTY.seen), await ev(A, () => window.__A.PARTY.seq)];
  await A.waitForTimeout(6000);
  r.toZombies = await all();
  await shot(B, 'pt_4_zombies');
  // 5. leader -> multiplayer: everyone back
  await ev(A, () => { const A_ = window.__A; A_.zombLobbyOff(); A_.toLobby(); });
  await A.waitForTimeout(4000);
  r.toMulti = await all();
  await shot(B, 'pt_5_multi');
  // 6. leader starts zombies co-op: everyone joins the same co-op game
  await ev(A, () => { const A_ = window.__A; A_.ZL.net = 'coop'; A_.openZLobby(); A_.zombAct('z-start'); });
  await A.waitForTimeout(20000); for (const p of pages) await unpause(p);
  r.coop = await all();
  await shot(C, 'pt_6_coop');
  console.log(JSON.stringify(r, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
