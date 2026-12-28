// zombies co-op on the current harness (mp_lib): host + friend, the host starts, the friend sees the zombies and kills one
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close, ev } = await mpPages(2, 39562), [A, B] = pages, log = {};
  for (const p of pages) await ev(p, () => { const A_ = window.__A; A_.ZL.map = 'lullaby'; A_.ZL.net = 'coop'; A_.openZLobby(); A_.zcJoin('code', 'zt9'); });
  await A.waitForTimeout(12000);
  log.lobby = { A: await ev(A, () => ({ conn: window.__A.ZC.conn, host: window.__A.zcHost() })), B: await ev(B, () => ({ conn: window.__A.ZC.conn, host: window.__A.zcHost() })) };
  const host = log.lobby.A.host ? A : B, cli = host === A ? B : A;
  await ev(host, () => window.__A.zombAct('z-start'));
  for (const p of pages) await ev(p, () => { setInterval(() => { const G = window.__A.G; if (window.__A.ZC.inGame) G.health = G.maxHp = 1e6; }, 100); });   // nobody stands still for a minute and lives
  await A.waitForTimeout(12000);
  for (const p of pages) await ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; });
  log.game = { host: await ev(host, () => ({ in: window.__A.ZC.inGame, st: window.__A.G.state, round: window.__A.Z.round, z: window.__A.enemies.filter(e => e.zombie && !e.proxy).length })), cli: await ev(cli, () => ({ in: window.__A.ZC.inGame, st: window.__A.G.state, prox: window.__A.ZC.prox.size, trial: !!window.__A.ZS2 })) };
  const id = await ev(cli, () => { const A_ = window.__A, e = [...A_.ZC.prox.values()][0]; if (!e) return null; for (let i = 0; i < 20; i++) A_.damageEnemy(e, 400, true, null, false, 'player'); return e.zid; });
  await A.waitForTimeout(5000);
  log.kill = { id, goneOnHost: await ev(host, id => !window.__A.enemies.some(e => e.zid === id && !e.proxy), id) };
  for (const p of pages) await ev(p, () => { window.__A.G.noRender = true; window.__A.G.health = window.__A.G.maxHp = 1e6; });   // the pictures are what takes the time here
  // the story: same secrets for both, a thing the friend takes counts for the host, and a bell / a wheel is heard by both
  const g = (p, x) => ev(p, x => window.GS_EV(x), x);
  log.seed = [await g(host, 'HQ.seed'), await g(cli, 'HQ.seed')]; log.tune = [await g(host, 'HQ.tune.join()'), await g(cli, 'HQ.tune.join()')];
  await g(cli, `zsFlag('hgas'); 0`); await g(host, `zsFlag('hplug'); 0`); await A.waitForTimeout(6000); await g(cli, `zsFlag('power'); zsCheckChapter(); 0`); await A.waitForTimeout(6000);
  log.flags = [await g(host, '[...ZS.flags].sort().join()'), await g(cli, '[...ZS.flags].sort().join()')]; log.chapter = [await g(host, 'zsChapterNow()'), await g(cli, 'zsChapterNow()')];
  await g(cli, `hqSend('a4', hsAt(4, 5, 2)); 0`); await g(host, `hqSend('v0_5', P); 0`); await A.waitForTimeout(6000);
  log.events = { kettle: await g(host, 'HQ.run[4] > 0'), wheel: await g(cli, 'HQ.valves[0].v') };
  await g(host, `for (const f of ['hbook','hr5','hwind','hsong','hroutine']) zsFlag(f); 0`); await A.waitForTimeout(5000);
  // the circle: the ember waits at the gap for both, and the friend can be the one who passes it on
  await g(host, `HQ.walkT = 31; HQ.lapT = HQ_LAP; setInterval(() => { if (zsChapterNow() === 5) { P.x = 1; P.z = -14; P.y = HD_Y; } }, 50); 0`); await A.waitForTimeout(6000); log.circle = { cli: await g(cli, 'hqLap() >= 0.98'), use: await g(cli, `(() => { const it = HQ.list.find(i => i.id === 'pass'); if (!it.on()) return 'NOT ON'; it.use(); return 'ok'; })()`) };
  await A.waitForTimeout(6000); log.circle.host = await g(host, 'hqPass()'); log.circle.lap = await g(host, 'hqLap() < 0.98');
  await g(host, `for (const f of ['hring','hvalve','hbell']) zsFlag(f); 0`); await A.waitForTimeout(12000);
  log.boss = { host: await g(host, '!!ZS.boss'), cli: await g(cli, 'enemies.filter(e => e.boss).length'), chapter: await g(cli, 'zsChapterNow()') };
  await g(host, `hqDropKeys(3, -36, 0); ZS.boss = null; for (const e of enemies.slice()) if (e.boss) { scene.remove(e.group); enemies.splice(enemies.indexOf(e), 1); } 0`); await A.waitForTimeout(6000); log.keys = await g(cli, '!!HQ.keys');
  // the pan: the friend puts it on and turns the flame down; what goes in counts for both
  await g(host, `for (const f of ['blood','hseed','hplant','hcan','hwat1','hwat2','hgnm','hwat3','hleaf','hhoney','hmilk']) zsFlag(f); 0`); await A.waitForTimeout(6000); await g(cli, `hqSend('k', hqStove7()); 0`); await A.waitForTimeout(5000);
  log.pan = { host: await g(host, 'ZS.cook >= 0 && HQ.flame === 1'), cli: await g(cli, 'ZS.cook >= 0 && HQ.flame === 1') }; await g(cli, `hqSend('s0', hqStove7()); 0`); await g(host, `ZS.cookT = 21; HQ.heat = 0.6; 0`); await A.waitForTimeout(6000); log.pan.down = await g(host, 'HQ.flame === 0'); log.pan.wants = await g(cli, 'hqWants()'); await g(cli, `zsFlag('hin1'); 0`); await A.waitForTimeout(6000); log.pan.bud = await g(host, "zsHas('hin1')");
  console.log(JSON.stringify(log, null, 1)); console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 10).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
