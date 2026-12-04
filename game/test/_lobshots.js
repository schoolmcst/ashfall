// pictures of every lobby: SHOTS=dir WHAT=mp,z,br,hh
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  const what = (process.env.WHAT || 'mp,z,br,hh').split(','), sel = { mp: '.cod-tile.primary', z: '.z-tile', br: '.br-tile', hh: '.hh-tile' };
  const skip = () => p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(SKIP|LATER)/.test(b.textContent.trim())) b.click(); });
  for (const w of what) {
    await p.evaluate(() => { window.__A.showScreen('menu'); }); await p.waitForTimeout(1500);
    await p.evaluate(s => { const t = document.querySelector(s); t && t.click(); }, sel[w]); await p.waitForTimeout(3000);
    const cards = await p.evaluate(() => [...document.querySelectorAll('.sq-pick button, #sqPick button')].map(b => b.textContent).slice(0, 4));
    if (cards.length) { await p.evaluate(() => { const b = document.querySelector('.sq-pick button, #sqPick button'); b && b.click(); }); await p.waitForTimeout(2500); }
    await skip(); await p.waitForTimeout(2500); await skip(); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(out, `lob_${w}.png`) });
    console.log(w, await p.evaluate(() => window.__A.curScreen), cards.join('|'));
  }
};
