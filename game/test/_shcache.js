// SHADOW CACHE: how often the shadow map is skipped (standing, walking alone, a match with bots) and that the picture is the
// same as with the cache off (largest pixel difference over the screen)
module.exports = async p => {
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  return p.evaluate(async () => { const A = window.__A, OS = A.OS_GET(), out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
    A.applyPresetL('ultra'); A.S.quality = 'ultra'; A.renderer.setSize(480, 270, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix();
    const c2 = document.createElement('canvas'); c2.width = 480; c2.height = 270; const cx = c2.getContext('2d', { willReadFrequently: true }), grab = () => { cx.drawImage(A.renderer.domElement, 0, 0); return cx.getImageData(0, 0, 480, 270).data; };
    const run = (label, n, move) => { const r0 = OS.renders, s0 = OS.skips; for (let i = 0; i < n; i++) { if (move) move(i); A.G.state = 'playing'; A.tickL(1 / 60); A.renderFrame(); } out[label] = { redraws: OS.renders - r0, skipped: OS.skips - s0, why: OS.why }; };
    const diff = (label) => { const a = grab(); OS.on = false; A.renderer.shadowMap.needsUpdate = true; A.tickL(0); A.renderFrame(); const b = grab(); OS.on = true; let mx = 0, sum = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); mx = Math.max(mx, d); sum += d; } out[label + '_diff'] = { max: mx, mean: +(sum / (a.length / 4)).toFixed(3) }; A.tickL(0); A.renderFrame(); };
    // 1) alone on the map (practice, no bots)
    A.loadMapL('docks'); A.startGame(); A.G.breakT = 1e9; A.G.health = 1e9; for (const e of A.enemies.slice()) { e.group.visible = false; } A.enemies.length = 0; await wait(100);
    run('standing still', 120); diff('standing');
    run('looking around', 120, i => { A.P.yaw += 0.03; });
    run('walking', 120, i => { A.P.x += 0.08; }); diff('after walking');
    // 2) a match with 10 bots
    A.startMatch('tdm', { map: 'docks', perTeam: 5 }); await wait(9000); A.G.holdT = 0.01; A.G.loadT = 0; await wait(1200); A.G.health = A.G.maxHp = 1e9;
    run('match with bots', 120); diff('match');
    out.total = { redraws: OS.renders, skipped: OS.skips, lastWhy: OS.why };
    return out; });
};
