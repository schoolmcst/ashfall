// pictures of the BACK ROOM main menu (SHOTS=dir): the start-up sequence (INTRO=1), the menu, page 2, CLASSIC.
const path = require('path');
module.exports = async p => { await p.evaluate(() => { window.__A.S.menuStyle = 'room'; });   // 1.2.159: HOME is the default; these test the TV
  const out = process.env.SHOTS || '/tmp', W = +(process.env.W || 1600), H = +(process.env.H || 900);
  await p.setViewportSize({ width: W, height: H });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); window.__A.showScreen('menu'); });
  await p.waitForTimeout(3000);
  if (process.env.INTRO) for (const s of (process.env.TIMES || "0.3,0.95,1.21,1.75,2.3,2.75,3.12,3.3,3.9,5.0").split(",").map(Number)) {
    await p.evaluate(s => { const M = window.MD_GET(); M.intro = s; for (const c of M.tvs) c.snd = 1; window.__A.G.noRender = false; }, s);
    await p.evaluate(s => { const M = window.MD_GET(); M.intro = s; }, s); await p.waitForTimeout(250); await p.evaluate(s => { window.MD_GET().intro = s; }, s); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(out, `mr_intro_${s}.png`) });
  }
  await p.evaluate(() => { window.MD_GET().intro = null; }); await p.waitForTimeout(2500);
  const info = await p.evaluate(() => { const M = window.MD_GET(), tv = document.getElementById('mdTv');
    return { on: M.on, built: M.built, failed: M.failed, list: [...document.querySelectorAll('#mdList button')].map(b => b.textContent), news: (document.getElementById('mdNs') || {}).textContent.slice(0, 60), kids: [...document.getElementById('menu').children].filter(c => getComputedStyle(c).display !== 'none').map(c => c.id || c.className) }; });
  console.log(JSON.stringify(info));
  const bx = await p.evaluate(() => { const r = document.querySelector('#mdList button:nth-child(3)').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.move(bx[0], bx[1]); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'mr_hover.png') });
  await p.evaluate(() => window.MD_PAGE(1)); await p.waitForTimeout(1500);
  console.log('page2', await p.evaluate(() => [...document.querySelectorAll('#mdList button')].map(b => b.textContent).join(',')));
  await p.screenshot({ path: path.join(out, 'mr_page2.png') });
  await p.evaluate(() => window.MD_PAGE(0));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
};
