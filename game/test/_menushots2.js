// pictures of every menu screen (the 1.2.158 menu theme). SHOTS=dir TAG=before|after WHAT=settings,locker,...
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
const OPEN = {
  settings: () => actions('settings'), howto: () => actions('howto'), credits: () => actions('credits'), custom: () => actions('custom'),
  career: () => actions('stats'), locker: () => openLocker(), shop: () => openRewards(), bpass: () => openBattlePass(), weekly: () => openWeekly(),
  leaderboard: () => openLeaderboard(), streaks: () => openStreaks('menu'), playlist: () => openPlaylist(), modes: () => openModes(),
  replay: () => openReplay(), growop: () => openGrow(), trophies: () => openTrophies(), campaign: () => campMenu(), loadout: () => openLoadout('lobby'),
};
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', tag = process.env.TAG || 'x', what = (process.env.WHAT || Object.keys(OPEN).join(',')).split(','), bad = [];
  await p.setViewportSize({ width: 1600, height: 900 });
  for (const k of what) {
    try {
      await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(600);
      await p.evaluate(([k, src]) => window.GS_EV('(' + src + ')')(), [k, OPEN[k].toString()]);
      await p.waitForTimeout(2500); await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove())); await p.waitForTimeout(300);
      const scr = await X(p, () => curScreen + '|' + document.body.className);
      await p.screenshot({ path: path.join(out, tag + '_' + k + '.png') });
      console.log(k, scr);
    } catch (e) { bad.push(k + ': ' + e.message.split('\n')[0]); }
  }
  return bad;
};
