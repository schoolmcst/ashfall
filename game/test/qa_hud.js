// QA HUD LAYOUT: in each mode, at 1280x720, 1920x1080 and 2560x1080 (ultrawide), every visible HUD piece must be inside the
// screen and no two pieces may overlap (pieces = direct children of #hud plus the newer top-level HUD boxes). Text that
// does not fit its box is reported too. SHOTS=dir saves a picture per mode/size (hud_<mode>_<w>.png).
const path = require('path');
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const modes = process.env.ONLY ? process.env.ONLY.split(',') : ['tdm', 'ffa', 'snd', 'dom', 'hp', 'ctf', 'kc', 'gun', 'br', 'ph', 'inf', 'hbx', 'zomb', 'hh', 'range', 'hctdm'];
  const sizes = [[1280, 720], [1920, 1080], [2560, 1080]];
  const SEL = '#hud > *, #tacTop, #tacHp, #tacAmmo, #radar, #minimap, #killfeed, #hcCmp, #p84Watch, #p84Call, #p84Mount, #p84Cmp, #ltHud, #zHud, #stkHud, #fuHud, #mqLeft, #p76Info, #hhTop, #hhBar, #feed';
  for (const mode of modes) {
    await Q.step('hud ' + mode);
    await ev(mode => { try { if (M) leaveGame(); } catch (e) {} G.noRender = true; startMatch(mode, {}); G.loadT = 0; G.holdT = Math.min(G.holdT || 0, 0.05); for (let i = 0; i < 90; i++) { if (G.state === 'paused') G.state = 'playing'; tick(1 / 30); } G.health = G.maxHp = 1e6; }, mode);
    for (const [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h });
      await ev(() => { try { onResize && onResize(); } catch (e) {} G.state = 'playing'; showScreen(null); for (let i = 0; i < 6; i++) tick(1 / 30); });
      await p.waitForTimeout(250);
      const res = await p.evaluate(SEL => {
        const W = innerWidth, H = innerHeight, els = [...new Set(document.querySelectorAll(SEL))].filter(e => { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && (e.textContent.trim() || e.tagName === 'CANVAS' || e.children.length); });
        const box = e => { const r = e.getBoundingClientRect(); return { id: e.id || e.className.toString().split(' ')[0] || e.tagName, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
        const bs = els.map(e => ({ e, b: box(e) }));
        const off = bs.filter(({ b }) => b.x < -2 || b.y < -2 || b.x + b.w > W + 2 || b.y + b.h > H + 2).map(x => x.b);
        const ov = [];
        for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
          const a = bs[i], c = bs[j]; if (a.e.contains(c.e) || c.e.contains(a.e)) continue;
          const layer = q => q.b.w > 0.6 * W || q.b.h > 0.6 * H || /^(banner|msg)$/.test(q.b.id);   // full-screen layers and the centred pop-up text lines
          if (layer(a) || layer(c)) continue;
          const ix = Math.min(a.b.x + a.b.w, c.b.x + c.b.w) - Math.max(a.b.x, c.b.x), iy = Math.min(a.b.y + a.b.h, c.b.y + c.b.h) - Math.max(a.b.y, c.b.y);
          if (ix > 6 && iy > 6 && ix * iy > 0.15 * Math.min(a.b.w * a.b.h, c.b.w * c.b.h)) ov.push(a.b.id + ' x ' + c.b.id + ' (' + ix + 'x' + iy + ')');
        }
        const clip = els.filter(e => e.scrollWidth > e.clientWidth + 4 && getComputedStyle(e).overflow !== 'visible' && e.clientWidth > 0).map(e => box(e).id);
        return { n: els.length, off, ov, clip, ids: bs.map(x => x.b.id) };
      }, SEL);
      if (process.env.SHOTS) { await ev(() => { G.noRender = false; }); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(process.env.SHOTS, 'hud_' + mode + '_' + w + '.png'), timeout: 180000 }).catch(() => {}); await ev(() => { G.noRender = true; }); }
      Q.check(mode + ' ' + w + 'x' + h + ' HUD inside the screen', !res.off.length, { off: res.off.slice(0, 4) });
      Q.check(mode + ' ' + w + 'x' + h + ' HUD pieces do not overlap', !res.ov.length, { ov: res.ov.slice(0, 5), n: res.n });
      if (res.clip.length) console.log('note', mode, w, 'cut-off text in', res.clip.slice(0, 5).join(', '));
    }
    await p.setViewportSize({ width: 1280, height: 720 });
    const errs = await Q.errs(); Q.check(mode + ' no errors', !errs.length, errs.slice(0, 2));
  }
  await Q.toMenu();
  return Q.done({});
};
