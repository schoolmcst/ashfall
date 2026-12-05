// 1.2.159 HOME screen pictures + checks. SHOTS=dir TAG=..
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'home', bad = [];
  await p.setViewportSize({ width: 1600, height: 900 });
  const clean = () => p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  await clean(); await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(4000); await clean();
  let r = await X(p, () => MH_GET()); console.log('home', JSON.stringify(r));
  if (!r.on || r.style !== 'home' || !r.lob || r.set !== 'mp') bad.push('home ' + JSON.stringify(r));
  await p.screenshot({ path: path.join(out, tag + '_home.png') });
  await p.mouse.move(300, 330); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, tag + '_hover.png') });
  await p.evaluate(() => { document.body.classList.add('padnav'); document.querySelector('#mhModes .mh-c').focus(); }); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, tag + '_pad.png') }); await p.evaluate(() => document.body.classList.remove('padnav'));
  // the cards land on their screens
  for (const [a, want] of [['tile:.cod-tile.primary', 'lobby'], ['tile:.z-tile', 'lobby'], ['tab:locker', 'locker'], ['tab:rewards', 'rewards'], ['tab:stats', 'career'], ['settings', 'settings']]) {
    await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(600);
    await X(p, a => MH_DO(a), a); await p.waitForTimeout(1200);
    const s = await X(p, () => curScreen); console.log(a, '->', s); if (s !== want) bad.push(a + ' -> ' + s);
  }
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(1500);
  await X(p, () => MH_DO('news')); await p.waitForTimeout(800); await p.screenshot({ path: path.join(out, tag + '_news.png') });
  if (!(await X(p, () => MH_GET().news))) bad.push('news overlay');
  await X(p, () => MH_DO('news') || document.getElementById('mhNewsOv').click()); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  // BACK ROOM TV still works, CLASSIC turns it off
  await X(p, () => { S.menuStyle = 'room'; }); await p.waitForTimeout(2500);
  r = await X(p, () => ({ ...MH_GET(), tv: !!document.querySelector('#mdList button') })); console.log('room', JSON.stringify(r)); if (r.on || r.lob) bad.push('room ' + JSON.stringify(r));
  await p.screenshot({ path: path.join(out, tag + '_tv.png') });
  await X(p, () => { S.menuStyle = 'classic'; }); await p.waitForTimeout(1500);
  r = await X(p, () => MH_GET()); if (r.on) bad.push('classic ' + JSON.stringify(r));
  await X(p, () => { S.menuStyle = 'home'; }); await p.waitForTimeout(500);
  return bad;
};
