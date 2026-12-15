// 1.2.196 gun lighting pictures: the gun in first person, outdoors facing / away from the sun, in shade, indoors; GLON=off|live.
// MAP=spire TAG=x SHOTS=dir -> gl_<tag>_<spot>.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', map = process.env.MAP || 'spire', mode = process.env.GLON || 'live';
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  await ev((m, md) => { S.gunLight = md; startMatch('tdm', { map: m }); }, map, mode);
  await p.waitForTimeout(1500);
  await ev(() => { G.loadT = 0; G.holdT = 0; }); await p.waitForTimeout(1200);
  await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; e.spawnProt = 0; } G.state = 'playing'; try { hideLoadScreen(); } catch (e) {} G.holdT = 0;
    for (const id of ['p9Rs', 'p7Ls', 'loadscr']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; } });
  // find spots: open sky (sun visible), sun-shade (roof none but sun blocked), indoors (roof above)
  const spots = await ev(() => { G.holdT = 0; G.health = 1e9; for (const e of enemies) if (e.group) e.group.visible = false;
    equipClass({ p: 'kv47', s: 'sidearm', e: 'frag', k: 'none' }); G.swapT = 0;
    const res = {}, d = gltSunDir(new THREE.Vector3()), rc = new THREE.Raycaster();
    const R = Math.min(ARENA - 6, 40);
    for (let x = -R; x <= R; x += 2) for (let z = -R; z <= R; z += 2) {
      const g = groundAt(x, z, 1.2); if (!(g > -1 && g < 1.2)) continue; const eye = new THREE.Vector3(x, g + 1.7, z);
      const roof = groundAt(x, z, g + 16) > g + 2.2; rc.set(eye, d); rc.far = 80; const blocked = rc.intersectObjects(wallMeshes, false).length > 0;
      const k = roof ? 'indoor' : blocked ? 'shade' : 'sun'; if (!res[k]) res[k] = { x, z, g }; }
    return res; });
  const shots = [];
  for (const k of ['sun', 'shade', 'indoor']) { const s = spots[k]; if (!s) continue;
    for (const face of k === 'sun' ? ['toward', 'away'] : ['away']) {
      await ev((s, face) => { P.x = s.x; P.z = s.z; P.y = s.g; P.vx = P.vz = 0; const d = gltSunDir(new THREE.Vector3()); P.yaw = Math.atan2(face === 'toward' ? -d.x : d.x, face === 'toward' ? -d.z : d.z) ; P.pitch = -0.12; GLT.capPos = null; GLT.capT = 0; GLT.vis = GLT.visT = 1; }, s, face);
      await p.waitForTimeout(2500); await ev(() => { GLT.visT = GLT.vis = gltShade(); });
      const f = path.join(out, `gl_${tag}_${k}_${face}.png`); await p.screenshot({ path: f, timeout: 120000 }).catch(() => {}); shots.push(f);
      const st = await ev(() => ({ vis: +GLT.vis.toFixed(2), sunI: +vmSun.intensity.toFixed(2), hemiI: +vmHemi.intensity.toFixed(2), caps: GLT.n, ind: +((GL && GL.indoor) || 0).toFixed(2) }));
      console.log(k, face, JSON.stringify(st)); } }
  console.log(JSON.stringify(spots));
};
