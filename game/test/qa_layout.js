// QA LAYOUT: every map (also the hidden HOT BOX / zombies / horde ones) is loaded on its own and its fixed points are checked:
// team spawns, hardpoints, flags, bomb sites and the random spawn spots from buildSpawns().
//  - inside the play area
//  - standing on something (groundAt near the point's height)
//  - not inside a solid box at chest height (a wall / crate / container)
//  - reachable: bots can walk from each team spawn to every objective (flow field; maps up to ARENA 120)
// Env: MAPS=docks,town (default every map but the editor's).
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const maps = process.env.MAPS ? process.env.MAPS.split(',') : await ev(() => Object.keys(MAPS).filter(k => k !== 'edit_map'));
  console.log('maps', maps.length, maps.join(' '));
  for (const id of maps) {
    await Q.step('layout ' + id);
    let r;
    try {
      r = await ev(id => {
        try { if (M) leaveGame(); } catch (e) {} G.noRender = true; showScreen('menu');
        loadMap(id); SPAWNS = null; buildSpawns();
        const R = PLAYRECT, out = { arena: ARENA, outside: [], air: [], inWall: [], unreach: [], spawns: SPAWNS.length };
        const solidAt = (x, y, z) => boxes.find(b => !b.rail && x > b.minx + 0.05 && x < b.maxx - 0.05 && z > b.minz + 0.05 && z < b.maxz - 0.05 && (b.bot || 0) < y && b.top > y && (b.top - (b.bot || 0)) > 0.3);
        const pts = [];
        const L = LAYOUT, mode = MAPS[id].hbOnly || MAPS[id].hhOnly || MAPS[id].brOnly;
        (L.spawn || []).forEach((s, i) => pts.push(['spawn' + i, s]));
        if (!mode) { (L.hp || []).forEach((s, i) => pts.push(['hp' + i, s])); (L.flags || []).forEach((s, i) => pts.push(['flag' + i, s])); (L.sites || []).forEach(s => pts.push(['site' + s.n, s])); }
        SPAWNS.filter((s, i) => i % Math.max(1, Math.floor(SPAWNS.length / 40)) === 0).forEach((s, i) => pts.push(['rand' + i, s]));
        for (const [k, s] of pts) {
          const y = s.y || 0, tag = k + '@' + s.x.toFixed(1) + ',' + s.z.toFixed(1) + (y ? ',' + y.toFixed(1) : '');
          if (s.x < R[0] || s.x > R[1] || s.z < R[2] || s.z > R[3]) out.outside.push(tag);
          const g = groundAt(s.x, s.z, y + 1.2);
          if (!isFinite(g) || Math.abs(g - y) > 1.3) out.air.push(tag + ' ground ' + (isFinite(g) ? g.toFixed(1) : g));
          const b = solidAt(s.x, (isFinite(g) ? Math.max(g, y) : y) + 1.0, s.z);
          if (b && !k.startsWith('rand')) out.inWall.push(tag + ' box ' + [b.minx, b.maxx, b.minz, b.maxz, b.bot || 0, b.top].map(v => +v.toFixed(1)).join(','));
          else if (b) out.inWall.push(tag + ' (random spawn)');
        }
        // reachability from both team spawns to every objective
        if (ARENA <= 120 && !mode && (L.spawn || []).length >= 2) {
          for (const [k, s] of pts) {
            if (k.startsWith('rand') || k.startsWith('spawn')) continue;
            FLOWB.t = -1; const f = flowField(s.x, s.z, s.y || 0);
            if (!f) { out.unreach.push(k + ' (no nav node)'); continue; }
            L.spawn.forEach((sp, i) => { const n = nodeOf(sp.x, sp.z, sp.y || 0); if (n < 0 || !(f[n] >= 0)) out.unreach.push(k + ' from spawn' + i); });
          }
        }
        return out;
      }, id);
    } catch (e) { r = { ex: e.message.slice(0, 300) }; }
    const errs = await Q.errs();
    if (r.ex) { Q.check(id + ' loads', false, r); continue; }
    Q.check(id + ' points inside the play area', !r.outside.length, r.outside.slice(0, 4));
    Q.check(id + ' points stand on the ground', !r.air.length, r.air.slice(0, 4));
    const fixedIn = r.inWall.filter(t => !t.includes('random'));
    Q.check(id + ' no spawn / objective inside a wall', !fixedIn.length, fixedIn.slice(0, 4));
    const randIn = r.inWall.length - fixedIn.length;
    Q.check(id + ' random spawns clear of walls', randIn <= 1, { inWall: randIn, of: r.spawns });
    Q.check(id + ' objectives reachable from both spawns', !r.unreach.length, r.unreach.slice(0, 6));
    Q.check(id + ' no errors', !errs.length, errs.slice(0, 2));
  }
  await Q.toMenu();
  return Q.done({});
};
