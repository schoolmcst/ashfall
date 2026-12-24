// QA BOTS: on every rotation map (TDM, then FFA for the free-for-all spread), play SIM game seconds and watch every bot:
//  - STUCK: alive, not frozen, yet moved less than 1.2 m over any 12 s window while it had somewhere to go (goal / target
//    farther than 3 m); reported with the spot so it can be looked at on the map
//  - FELL: y more than 3 m under the ground at its spot, or under -20
//  - OUT: outside the map's play rectangle by more than 2 m
//  - IN A WALL: its feet inside a solid box (resolve would have pushed it out)
// A map fails when more than STUCKMAX bots got stuck (one stuck bot now and then is normal) or any fell / left the map.
// Env: MAPS=docks,town  SIM=60  STUCKMAX=2  MODE=tdm
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const SIM = +(process.env.SIM || 60), STUCKMAX = +(process.env.STUCKMAX || 2), MODE = process.env.MODE || 'tdm';
  const maps = process.env.MAPS ? process.env.MAPS.split(',') : await ev(() => MAP_ORDER.filter(m => !MAPS[m].hidden));
  console.log('maps', maps.length, maps.join(' '));
  const r = {};
  for (const m of maps) {
    await Q.step('bots ' + m);
    let res;
    try {
      res = await ev(([m, SIM, MODE]) => {
        try { if (M) leaveGame(); } catch (e) {} G.noRender = true; startMatch(MODE, { map: m }); G.loadT = 0; G.holdT = 0;
        G.health = G.maxHp = 1e9; P.y += 0;   // the player stays put and cannot die (bots fight each other and walk past)
        const hist = new Map(), stuck = [], fell = [], out = [], wall = [];
        const R = typeof PLAYRECT !== 'undefined' && PLAYRECT ? { x0: PLAYRECT[0], x1: PLAYRECT[1], z0: PLAYRECT[2], z1: PLAYRECT[3] } : null;
        const inBox = (x, y, z) => { for (const b of boxes) { if (b.stair || b.rail || b.noCol) continue; if (x > b.minx + 0.15 && x < b.maxx - 0.15 && z > b.minz + 0.15 && z < b.maxz - 0.15 && y + 0.5 > b.bot && y + 0.5 < b.top && b.top - y > 0.6) return true; } return false; };
        const N = SIM * 20;
        for (let i = 0; i < N; i++) {
          if (G.state === 'paused') G.state = 'playing'; G.health = 1e9;
          NOW += 1 / 20; tick(1 / 20);   // the paths are timed by NOW: without it bots get no path and walk straight into walls
          if (M.over) break;
          if (i % 20) continue;   // sample once a second
          const t = i / 20;
          for (const e of enemies) {
            if (!e.entry || e.entry.alive === false || e.dead || e.frozen || e.downed) { hist.delete(e); continue; }
            const g = e.group.position, h = hist.get(e) || []; h.push({ t, x: g.x, z: g.z }); while (h.length && h[0].t < t - 12) h.shift(); hist.set(e, h);
            const ga = (() => { const tg = e.goal || (e.tgt && e.tgt.group && e.tgt.group.position) || null; return tg ? Math.hypot((tg.x || 0) - g.x, (tg.z || 0) - g.z) : 0; })();
            if (h.length >= 12 && h[h.length - 1].t - h[0].t >= 11) { let mx = 0; for (const s of h) mx = Math.max(mx, Math.hypot(s.x - g.x, s.z - g.z)); if (mx < 1.2 && ga > 3 && !stuck.some(s => s.name === e.entry.name && Math.abs(s.x - g.x) < 2)) stuck.push({ name: e.entry.name, x: +g.x.toFixed(1), y: +g.y.toFixed(1), z: +g.z.toFixed(1), goal: +ga.toFixed(1), t }); }
            const gy = groundAt(g.x, g.z, g.y + 1.5);
            if (g.y < -20 || g.y < gy - 3) fell.push({ name: e.entry.name, x: +g.x.toFixed(1), y: +g.y.toFixed(1), z: +g.z.toFixed(1), ground: +gy.toFixed(1) });
            if (R && (g.x < R.x0 - 2 || g.x > R.x1 + 2 || g.z < R.z0 - 2 || g.z > R.z1 + 2)) out.push({ name: e.entry.name, x: +g.x.toFixed(1), z: +g.z.toFixed(1) });
            if (inBox(g.x, g.y, g.z)) wall.push({ name: e.entry.name, x: +g.x.toFixed(1), y: +g.y.toFixed(1), z: +g.z.toFixed(1) });
          }
        }
        const kills = M.entries.reduce((a, e) => a + (e.kills || 0), 0);
        const uniq = a => { const o = []; for (const x of a) if (!o.some(y => y.name === x.name)) o.push(x); return o; };
        return { kills, bots: enemies.filter(e => e.entry).length, stuck, fell: uniq(fell), out: uniq(out), wall: uniq(wall), rect: R ? [R.x0, R.x1, R.z0, R.z1] : null };
      }, [m, SIM, MODE]);
    } catch (e) { res = { ex: e.message.slice(0, 300) }; }
    const errs = await Q.errs();
    r[m] = res && !res.ex ? { kills: res.kills, stuck: res.stuck.length, fell: res.fell.length, out: res.out.length, wall: res.wall.length } : res;
    Q.check(m + ' bots fight', res.kills > 0, { kills: res.kills, ex: res.ex });
    Q.check(m + ' bots not stuck (<= ' + STUCKMAX + ')', res.stuck && res.stuck.length <= STUCKMAX, res.stuck && res.stuck.slice(0, 4));
    Q.check(m + ' no bot fell through the world', res.fell && !res.fell.length, res.fell && res.fell.slice(0, 3));
    Q.check(m + ' no bot left the map', res.out && !res.out.length, res.out && res.out.slice(0, 3));
    if (res.wall && res.wall.length) console.log('note', m, 'bots inside a box (check):', JSON.stringify(res.wall.slice(0, 3)));
    Q.check(m + ' no errors', !errs.length, errs.slice(0, 2));
  }
  await Q.toMenu();
  return Q.done(r);
};
