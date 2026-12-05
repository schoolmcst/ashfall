// 1.2.158: the old menus in the lobby theme. Each menu screen shows THE BACK ROOM (the last lobby's set) behind it, has
// body.mthm + the hint bar, and going back to the main menu returns to the TV view. MENU STYLE CLASSIC turns it all off.
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const bad = [];
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  const open = { settings: () => actions('settings'), career: () => actions('stats'), locker: () => openLocker(), rewards: () => openRewards(),
    bpass: () => openBattlePass(), weekly: () => openWeekly(), leaderboard: () => openLeaderboard(), modes: () => openModes(), custom: () => actions('custom') };
  for (const k in open) {
    await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(500);
    await p.evaluate(src => window.GS_EV('(' + src + ')')(), open[k].toString()); await p.waitForTimeout(1500);
    const r = await X(p, () => ({ scr: curScreen, ...MT_GET(), lob: MD.lob, col: getComputedStyle(document.getElementById(curScreen)).getPropertyValue('--accent').trim() }));
    if (r.scr !== k || !r.on || !r.room || !r.lob || r.set !== 'mp' || r.col !== '#7dff9a') bad.push(k + ' ' + JSON.stringify(r));
    console.log(k, JSON.stringify(r));
  }
  // the hint bar on a plain screen, the last lobby's set is used
  await X(p, () => { LS.last = 'z'; actions('settings'); }); await p.waitForTimeout(1500);
  const z = await X(p, () => ({ ...MT_GET(), kick: (document.querySelector('#settings h2') || {}).dataset.kick }));
  if (z.set !== 'z' || !z.foot || !/OPTIONS/.test(z.kick || '')) bad.push('ward set / foot / kicker ' + JSON.stringify(z));
  // back to the menu: the TV view again
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(1500);
  const m = await X(p, () => ({ lob: MD.lob, set: LS.cur, foot: MT_GET().foot }));
  if (m.lob || m.set || m.foot) bad.push('menu after ' + JSON.stringify(m));
  // CLASSIC menu style: no theme
  await X(p, () => { S.menuStyle = 'classic'; actions('settings'); }); await p.waitForTimeout(1500);
  const c = await X(p, () => MT_GET());
  if (c.on || c.room) bad.push('classic ' + JSON.stringify(c));
  await X(p, () => { S.menuStyle = 'room'; });
  return bad;
};
