// which effect makes the glare in the dark start-up frame? one effect off at a time (SHOTS=dir)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1280, height: 720 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); window.__A.showScreen('menu'); });
  await p.evaluate(p => window.__A.applyPresetL(p), process.env.P || 'ultraplus');
  await p.waitForTimeout(3000);
  console.log(JSON.stringify(await p.evaluate(() => { const S = window.__A.S; return ['ao', 'ssr', 'ssgi', 'rtShadows', 'shafts', 'mblur', 'dof', 'hfog', 'upscale', 'bloom', 'post', 'lensFx', 'chroma', 'tone'].map(k => k + '=' + S[k]).join(' '); })));
  const sets = [['all', {}], ['noGI', { ssgi: false }], ['noRT', { rtShadows: false }], ['noSSR', { ssr: false }], ['noAO', { ao: false }], ['noBloom', { bloom: false }], ['noShafts', { shafts: false }], ['noMblur', { mblur: false }], ['noPost', { post: 'off' }]];
  for (const [name, ch] of sets) {
    await p.evaluate(ch => { const S = window.__A.S; window.__keep = window.__keep || Object.assign({}, S); Object.assign(S, window.__keep, ch); try { window.__A.applyVideoSettings(); } catch (e) {} }, ch);
    for (let i = 0; i < 4; i++) { await p.evaluate(() => { window.MD_GET().intro = 0.3; }); await p.waitForTimeout(500); }
    const v = await p.evaluate(() => { const c = document.querySelector('canvas'); return null; });
    await p.screenshot({ path: path.join(out, `dg_${name}.png`) });
  }
};
