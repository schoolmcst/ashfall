// HOT BOX pictures: a match on each map (MAPS=a,b,c), bots moving, a picture from your eyes and one from above the middle
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', maps = (process.env.MAPS || 'smokeshack,rollingtray,drivethru').split(',');
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes,#prBoot')) o.remove(); });
  for (const map of maps) {
    await X(m => { try { leaveGame(); } catch (e) {} startMatch('hbx', { map: m, mapSel: m, score: 50, time: 5, perTeam: 6, custom: true }); }, map);
    for (let i = 0; i < 160; i++) { await p.waitForTimeout(400); if (await X(() => G.state === 'playing' && !(G.holdT > 0))) break; }
    await X(() => { G.noRender = true; G.health = G.maxHp = 1e6; for (let i = 0; i < 150; i++) tick(1 / 30); G.noRender = false; G.health = G.maxHp = 100; try { smkClear(); } catch (e) {} try { for (const g of grenadesInFlight.splice(0)) if (g.mesh && g.mesh.parent) g.mesh.parent.remove(g.mesh); } catch (e) {} G.hurtT = 0; G.dmgFlash = 0;
      const sp = LAYOUT.spawn[1]; Object.assign(P, { x: sp.x * 0.85, z: sp.z * 0.85, y: 0 }); P.yaw = Math.atan2(P.x, P.z); P.pitch = -0.04; });
    for (let i = 0; i < 3; i++) await X(() => { renderer.info.reset(); tick(1 / 60); renderFrame(); });
    await p.screenshot({ path: path.join(out, `hbx_${map}_eye.png`) });
    console.log(map, 'done');
  }
  console.log('NO ERRORS');
};
