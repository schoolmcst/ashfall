// 1.2.160 pictures: loading screen, settings search, tooltip, toasts, spawn shield.
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'p161';
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  await X(p, () => { showScreen('settings'); buildTabs(); renderSettings(); }); await p.waitForTimeout(500);
  await p.fill('#p7Find', 'sound'); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, `${tag}_search.png`) });
  await X(p, () => { window.L3_CLASSIC = true; openLoadout('menu'); toast2('CLASS SAVED'); toast2('NOT ENOUGH DZ'); }); await p.waitForTimeout(800);
  const b = await p.evaluate(() => { const e = document.querySelector('#loadout [data-lo-r="k2"]'); const r = e.getBoundingClientRect(); return [r.x + r.width * 0.6, r.y + r.height / 2]; });
  await p.mouse.move(b[0], b[1]); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(out, `${tag}_tip.png`) });
  await X(p, () => { window.L3_CLASSIC = false; showScreen('menu'); startMatch('tdm', { map: 'killhouse' }); });
  await p.waitForTimeout(2500); await X(p, () => { G.loadT = Math.max(G.loadT, 0.1); });
  await p.screenshot({ path: path.join(out, `${tag}_load.png`) });
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing' && !(G.holdT > 0))) break; }
  await X(p, () => { const l = document.getElementById('loadscr'); if (l) l.classList.add('hide'); const foe = enemies.filter(e => e.entry && e.entry.team !== M.myTeam);
    for (const e of foe) e.spawnProt = 5; G.spawnProt = 5; const f = foe[0]; if (f) { P.x = f.group.position.x; P.z = f.group.position.z + 5; P.yaw = 0; P.pitch = -0.05; } });
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(out, `${tag}_shield.png`) });
  await X(p, () => leaveGame());
  return [];
};
