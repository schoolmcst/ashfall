// QA ZOMBIES: every zombies map (ZMAPCFG). Start it, then for ROUNDS rounds: wait for the round's zombies, kill them all with
// real shots' damage path (damageEnemy) and check the round number goes up, points go up, no zombie ends up NaN / under the
// floor, the player can still move, and nothing throws. Also: buying something with points (the box / a wall gun / a door
// when the map's own buy helpers exist) takes the points. Env: MAPS=blackwell,works  ROUNDS=5
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const ROUNDS = +(process.env.ROUNDS || 5);
  const maps = process.env.MAPS ? process.env.MAPS.split(',') : await ev(() => Object.keys(ZMAPCFG));
  console.log('zombies maps', maps.join(' '));
  for (const m of maps) {
    await Q.step('zombies ' + m);
    let res;
    try {
      res = await ev(([m, ROUNDS]) => {
        try { if (M) leaveGame(); } catch (e) {} G.noRender = true; ZL.map = m; startMatch('zomb', { map: m }); G.loadT = 0; G.holdT = 0;
        const out = { map: curMap, rounds: [], pts0: G.points, bad: [] };
        G.health = G.maxHp = 1e6;
        for (let r = 0; r < ROUNDS; r++) {
          // until the round starts and every zombie of it has spawned, killing what is there
          let killed = 0, guard = 0; const r0 = Z.round;
          while (guard++ < 30 * 120) {
            if (G.state === 'paused') G.state = 'playing'; G.health = 1e6;
            tick(1 / 30);
            for (const e of enemies) if (e.zombie && !e.dead && e.hp > 0 && guard % 10 === 0) { e.spawnProt = 0; try { damageEnemy(e, 99999, guard % 20 === 0, new THREE.Vector3(0, 0, -1)); killed++; } catch (er) { reportError(er); } }
            for (const e of enemies) { const g = e.group && e.group.position; if (g && (!isFinite(g.x) || !isFinite(g.y) || g.y < -30)) out.bad.push({ x: g.x, y: g.y }); }
            if (Z.round > r0 + (r0 === 0 ? 1 : 0) || (Z.round > r0 && r0 > 0)) break;
          }
          out.rounds.push({ round: Z.round, killed, secs: Math.round(guard / 30), pts: G.points });
          if (out.bad.length) break;
        }
        // the player still moves
        const x0 = P.x, z0 = P.z; keys.KeyW = true; for (let i = 0; i < 30; i++) tick(1 / 30); keys.KeyW = false; out.moved = +Math.hypot(P.x - x0, P.z - z0).toFixed(2);
        // spend points on the mystery box if this map has one (the generic Z.crate)
        try { const before = G.points; G.points = Math.max(G.points, 5000); const b2 = G.points; if (typeof zombBuyBox === 'function') { Z.boxT = 0; zombBuyBox(); out.box = b2 - G.points; } else out.box = 'no box helper'; G.points = before; } catch (e) { out.box = 'ex ' + e.message; }
        out.end = { state: G.state, round: Z.round }; return out;
      }, [m, ROUNDS]);
    } catch (e) { res = { ex: e.message.slice(0, 300) }; }
    const errs = await Q.errs();
    const rs = res.rounds || [];
    const climbs = rs.length === ROUNDS && rs.every((x, i) => i === 0 || x.round > rs[i - 1].round);
    Q.check(m + ' rounds go up (' + ROUNDS + ')', climbs, rs.map(x => x.round + ':' + x.secs + 's'));
    Q.check(m + ' points go up', rs.length && rs[rs.length - 1].pts > res.pts0, { start: res.pts0, end: rs.length && rs[rs.length - 1].pts });
    Q.check(m + ' zombies sane', res.bad && !res.bad.length, (res.bad || []).slice(0, 3));
    Q.check(m + ' player can move', res.moved > 0.5, { moved: res.moved, end: res.end, ex: res.ex });
    if (typeof res.box === 'number') Q.check(m + ' mystery box costs points', res.box > 0, res.box); else console.log('note', m, 'box:', res.box);
    Q.check(m + ' no errors', !errs.length && !res.ex, errs.slice(0, 3).concat(res.ex || []));
  }
  await Q.toMenu();
  return Q.done({});
};
