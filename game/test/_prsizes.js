// 1.2.163 item 20: every menu screen at 1280x720, 1920x1080 and ultrawide 2560x1080. Lists elements that spill off the
// screen (not inside a scrolling box) and saves a picture of each. SHOTS=dir, SCR=menu,settings,..
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const scr = (process.env.SCR || 'menu,lobby,settings,howto,credits,loadout,locker,rewards,career,leaderboard,bpass,weekly,streaks,modes').split(',');
  const sizes = [[1280, 720, '720p'], [1920, 1080, '1080p'], [2560, 1080, 'ultrawide']];
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const report = [];
  for (const [w, h, tag] of sizes) {
    await p.setViewportSize({ width: w, height: h });
    for (const s of scr) {
      await X(s => { try { if (s === 'lobby') { showScreen('menu'); document.querySelector('.cod-tile.primary').click(); } else if (s === 'loadout') openLoadout(); else showScreen(s); } catch (e) { showScreen(s); } }, s);
      await p.waitForTimeout(s === 'menu' || s === 'lobby' ? 2500 : 900);
      const r = await X(() => {
        for (const e of document.querySelectorAll('.pra-in,.pra-back')) e.classList.remove('pra-in', 'pra-back');   // measure the settled layout, not mid-slide
        const root = $(curScreen); if (!root) return { n: 0, list: [] };
        const W = innerWidth, H = innerHeight, list = [];
        const scrollAnc = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(o.overflowX + o.overflowY) && p.scrollHeight > p.clientHeight + 2 || /(auto|scroll)/.test(o.overflowX + o.overflowY)) return p; } return null; };
        for (const el of root.querySelectorAll('*')) {
          if (!el.offsetParent || el.closest('.hide')) continue;
          const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
          if (b.right > W + 1 || b.bottom > H + 1 || b.left < -1 || b.top < -1) {
            if (scrollAnc(el)) continue;
            if (el.closest('#mdTv,#mdList,#mdDesc,#mdNews')) continue;   // drawn onto the 3D TVs
            list.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '')) + ` [${b.left | 0},${b.top | 0},${b.right | 0},${b.bottom | 0}]`);
          }
        }
        return { n: list.length, list: list.slice(0, 6), scr: curScreen };
      });
      report.push(`${tag} ${s}: ${r.n}${r.n ? ' ' + r.list.join(' | ') : ''}`);
      if (r.n) bad.push(`${tag} ${s} ${r.n}`);
      if (out) await p.screenshot({ path: path.join(out, `sz_${tag}_${s}.png`) });
    }
  }
  console.log(report.join('\n'));
  return bad.length ? 'FAIL ' + bad.join(' ; ') : 'PASS';
};
