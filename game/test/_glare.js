// GLARE check: in-match pictures on given maps (MAPS=..) with a preset (PRESET=ultra), + share of blown-out pixels (TAG names files)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', maps = (process.env.MAPS || 'smokeshack,rollingtray,drivethru,dryroom,nursery,lockup').split(','), tag = process.env.TAG || 'a', r = {};
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  for (const m of maps) {
    await ev((m, pr, md) => { window.__A.applyPresetL(pr); startMatch(md, { map: m }); }, m, process.env.PRESET || 'ultra', process.env.MODE || 'hbx');
    await p.waitForTimeout(4000);
    const views = await ev(() => { G.holdT = 0.01; G.loadT = 0; G.health = G.maxHp = 1e9; for (const e of enemies) { e.frozen = true; if (e.group) e.group.visible = false; } return (MAPS[curMap].views || []).slice(0, 3).concat([[0, 1.7, 15, 0, 1.2, 0]]); });
    r[m] = [];
    for (let i = 0; i < views.length; i++) {
      await ev(v => { P.x = v[0]; P.z = v[2]; P.y = groundAt(v[0], v[2], 9) || 0; const dx = v[3] - v[0], dz = v[5] - v[2]; P.yaw = Math.atan2(-dx, -dz); P.pitch = -0.08; }, views[i]);
      await p.waitForTimeout(1800);
      const f = path.join(out, tag + '_' + m + '_' + i + '.png'); await p.screenshot({ path: f, timeout: 120000 });
      r[m].push(await p.evaluate(() => { const c = document.querySelector('canvas'); const t = document.createElement('canvas'); t.width = 320; t.height = 180; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 320, 180); const d = g.getImageData(0, 0, 320, 180).data; let hot = 0, sum = 0; for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; sum += l; if (l > 235) hot++; } return [+(hot / (d.length / 4) * 100).toFixed(1), Math.round(sum / (d.length / 4))]; }));
    }
  }
  return r;
};
