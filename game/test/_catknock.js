// pictures of the cat knocking the jar off the counter (steps the cat by hand: this container's clock is slow)
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', info = {};
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(SKIP|LATER)/.test(b.textContent.trim())) b.click(); });
  await X(p, () => { RL.cat.x = 0.6; RL.cat.z = -1.4; RL.cat.st = 'sit'; RL.cat.t = 99; window.RL_KNOCK = 1; RL2_API.click(); });
  const step = (n) => X(p, n => { for (let i = 0; i < n; i++) rl2CatTick(1 / 30); return RL2.k ? RL2.k.ph : (RL2.jar.fall ? 'fallen' : 'none'); }, n);
  const seen = {};
  for (let i = 0; i < 200; i++) {
    const ph = await step(6);
    if (!seen[ph]) { seen[ph] = 1; await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, `knock_${ph}.png`) }); }
    if (ph === 'swipe' && !seen.sw2) { await step(30); seen.sw2 = 1; await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, 'knock_swipe2.png') }); }
    if (ph === 'none') break;
  }
  info.seen = Object.keys(seen);
  return info;
};
