// RELATIVE COST of every drawing pass: each pass is forced to finish (gl.finish) and timed. This machine draws in software,
// so the times are a stand-in for graphics-card work (fill and shader cost), useful to rank passes, not real FPS.
module.exports = async p => {
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  return p.evaluate(async ([maps, Q]) => { const A = window.__A, out = {}; A.G.noRender = true; A.renderer.setSize(960, 540, false); A.camera.aspect = 16 / 9; A.camera.updateProjectionMatrix();
    const gl = A.renderer.getContext(), R = A.renderer, T = {}, PX = new Uint8Array(4), sync = () => { const tg = R.getRenderTarget(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, PX); R.setRenderTarget(null); R.setRenderTarget(tg); }, add = (k, ms) => { T[k] = (T[k] || 0) + ms; };
    const ST = []; const enter = () => ST.push(0); const leave = (k, ms) => { const ch = ST.pop(); add(k, ms - ch); if (ST.length) ST[ST.length - 1] += ms; };
    // name each post pass by its material's uniforms; scene renders by scene/target
    const P0 = A.POST_PASS_GET ? null : null;
    const origRender = R.render.bind(R);
    R.render = function (sc, cam) { enter(); const t = performance.now(); const r = origRender(sc, cam); sync(); const tg = R.getRenderTarget(); const k = sc === A.scene ? (tg && tg.depthTexture ? 'scene (world)' : tg ? 'scene to other target (scope/env)' : 'scene to screen') : sc.isScene && sc.children.length === 1 && sc.children[0].isMesh && sc.children[0].geometry.type === 'PlaneGeometry' ? 'post:' + (() => { const m = A.POST.quad.material, GPm = A.GP_GET().mats || {}, GRm = A.GR_GET().mats || {}; for (const [o, pre] of [[GPm, 'gp.'], [GRm, 'rt.']]) for (const k in o) if (o[k] === m) return pre + k + (tg ? ' ' + tg.width + 'x' + tg.height : ''); if (m === A.GP_GET().fin) return 'FINAL'; return Object.keys(m.uniforms || {}).slice(0, 3).join('+') + (tg ? ' ' + tg.width + 'x' + tg.height : ''); })() : 'viewmodel/other'; leave(k, performance.now() - t); return r; };
    const sm = R.shadowMap, origSh = sm.render.bind(sm); sm.render = function () { enter(); const t = performance.now(); const r = origSh.apply(null, arguments); sync(); leave('shadow map', performance.now() - t); return r; };
    for (const id of maps) { A.loadMapL(id); A.tickL(0.016); A.applyPresetL(Q); A.S.quality = Q; A.applyVideoSettings && A.applyVideoSettings(); const v = A.MAPS[id].views[0];
      A.camera.position.set(v[0], v[1] + 0.3, v[2]); A.camera.lookAt(v[3], v[4], v[5]); A.camera.updateMatrixWorld();
      for (let i = 0; i < 3; i++) A.renderFrame(); for (const k in T) delete T[k]; const N = 4, t0 = performance.now(); for (let i = 0; i < N; i++) { A.renderFrame(); sync(); } const tot = (performance.now() - t0) / N;
      const rows = Object.entries(T).map(([k, v]) => [k, +(v / N).toFixed(1)]).sort((a, b) => b[1] - a[1]); out[id] = { totalMs: +tot.toFixed(1), rows }; }
    return out; }, [(process.env.MAPS || 'docks').split(','), process.env.Q || 'ultra']);
};
