// pictures of the BACK ROOM main menu (SHOTS=dir). Prints the list, the TV placement and errors.
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', W = +(process.env.W || 1600), H = +(process.env.H || 900);
  await p.setViewportSize({ width: W, height: H });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); window.__A.showScreen('menu'); });
  await p.waitForTimeout(6000);
  const info = await p.evaluate(() => { const M = window.MD_GET(), tv = document.getElementById('mdTv');
    return { on: M.on, built: M.built, failed: M.failed, list: [...document.querySelectorAll('#mdList button')].map(b => b.textContent), tf: tv && tv.style.transform.slice(0, 60), r: tv && JSON.stringify(tv.getBoundingClientRect()), err: (document.querySelector('.err-box,#errBox') || {}).innerText }; });
  console.log(JSON.stringify(info));
  await p.screenshot({ path: path.join(out, 'mr_menu.png') });
  // hover the third entry
  const bx = await p.evaluate(() => { const r = document.querySelector('#mdList button:nth-child(3)').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.move(bx[0], bx[1]); await p.waitForTimeout(1500); console.log('hover', await p.evaluate(() => document.querySelector('#mdList button.on').textContent + ' / ' + document.getElementById('mdDh').textContent)); await p.screenshot({ path: path.join(out, 'mr_hover.png') });
  // click MULTIPLAYER -> lobby, then back to classic setting picture
  const mp = await p.evaluate(() => { const r = document.querySelector('#mdList button[data-i="1"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); if (mp) { await p.mouse.click(mp[0], mp[1]); await p.waitForTimeout(1200); console.log('after click', await p.evaluate(() => window.__A.curScreen)); }
  await p.evaluate(() => { window.__A.showScreen('menu'); window.__A.S.menuStyle = 'classic'; }); await p.waitForTimeout(2500);
  console.log('classic', await p.evaluate(() => ({ on: window.MD_GET().on, tiles: getComputedStyle(document.querySelector('#menu .cod-tiles')).display })));
  await p.screenshot({ path: path.join(out, 'mr_classic.png') });
  await p.evaluate(() => { window.__A.S.menuStyle = 'room'; });
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
};
