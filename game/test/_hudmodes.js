// pictures: the HUD in every kind of mode (WHAT=zomb,br,hh,camp,ph,range,surv,tdm). Prints which HUD pieces are visible.
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', list = (process.env.WHAT || 'zomb,br,hh,camp,ph,range,tdm').split(',');
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  for (const what of list) {
    const vis = await p.evaluate(async what => { const A = window.__A, w = t => new Promise(r => setTimeout(r, t));
      try { A.leaveGame(); } catch (e) {} await w(400);
      if (what === 'zomb') { A.ZL.net = 'solo'; A.openZLobby(); A.zombAct('z-start'); }
      else if (what === 'br') A.startMatch('br', {});
      else if (what === 'hh') { A.showScreen('menu'); A.actions('hh-play'); A.actions('hh-start'); }
      else if (what === 'camp') { A.campMenu(); A.CAMP.sel = 'c1m1'; A.campAct('cp-play'); }
      else if (what === 'ph') A.startMatch('ph', { map: 'stackyard' });
      else if (what === 'range') A.startRange();
      else if (what === 'surv') A.startGame();
      else A.startMatch(what, { score: 50, time: 8, perTeam: 4, players: 8, custom: true });
      for (let i = 0; i < 120 && (A.G.state !== 'playing' || A.G.holdT > 0); i++) { A.G.holdT = Math.min(A.G.holdT || 0, 0.05); A.G.loadT = Math.min(A.G.loadT || 0, 0.05); await w(100); }
      for (const o of document.querySelectorAll('.onb-ov,#hhTut,.hh-first')) o.remove();
      A.G.state = 'playing'; await w(1500);
      const ids = ['tacTop', 'tacHp', 'tacAmmo', 'health', 'ammo', 'mhud', 'stats', 'radar', 'stkHud', 'feed', 'banner'];
      const v = {}; for (const id of ids) { const n = document.getElementById(id); if (!n) continue; const cs = getComputedStyle(n); v[id] = cs.display !== 'none' && cs.visibility !== 'hidden' && !n.classList.contains('hide') && n.getBoundingClientRect().width > 0; }
      return { mode: A.M && A.M.mode, state: A.G.state, v }; }, what);
    await p.screenshot({ path: path.join(out, 'hm_' + what + '.png') });
    console.log(what, JSON.stringify(vis));
  }
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
};
