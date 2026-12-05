// 1.2.159 scoreboard + after-game screen: the TAB board has the score header and team rows; results has the banner, the tabs,
// the tabs switch with clicks / Q E / numbers, and every old piece (podium, your numbers, XP) is still there.
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const bad = [];
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  await X(p, () => startMatch('tdm', { map: 'killhouse' }));
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing')) break; }
  await X(p, () => { G.state = 'playing'; const l = document.getElementById('loadscr'); if (l) l.style.display = 'none'; });
  await p.keyboard.down('Tab'); await p.waitForTimeout(1200);
  const b = await X(p, () => ({ on: !document.getElementById('board').classList.contains('hide'), top: !!document.querySelector('#board .s6-top'), rows: document.querySelectorAll('#board .s6-r').length, me: document.querySelectorAll('#board .s6-r.me').length }));
  await p.keyboard.up('Tab'); console.log('board', JSON.stringify(b));
  if (!b.on || !b.top || b.rows < 8 || b.me !== 1) bad.push('board ' + JSON.stringify(b));
  await X(p, () => endMatch()); await p.waitForTimeout(5000);
  let r = await X(p, () => ({ scr: curScreen, ...ES_GET(), pod: !!document.querySelector('#resBoard > .podium'), mine: !!document.getElementById('resMine'), rows: document.querySelectorAll('#resBoard .s6-r').length }));
  console.log('res', JSON.stringify(r)); if (r.scr !== 'results' || !r.ban || r.tabs !== 4 || r.tab !== 'board' || r.rows < 8 || !r.mine) bad.push('res ' + JSON.stringify(r));
  await p.keyboard.press('KeyE'); await p.waitForTimeout(300); r = await X(p, () => ES_GET().tab); if (r !== (await X(p, () => document.querySelector('#resBoard > .podium') ? 'pod' : 'match'))) bad.push('E -> ' + r);
  await p.keyboard.press('Digit4'); await p.waitForTimeout(300); r = await X(p, () => ({ t: ES_GET().tab, side: getComputedStyle(document.querySelector('.res-side')).display, mine: getComputedStyle(document.getElementById('resMine')).display }));
  if (r.t !== 'prog' || r.side === 'none' || r.mine !== 'none') bad.push('prog ' + JSON.stringify(r));
  await p.mouse.click(...(await p.evaluate(() => { const e = document.querySelector('#esTabs button[data-es="match"]').getBoundingClientRect(); return [e.x + e.width / 2, e.y + e.height / 2]; }))); await p.waitForTimeout(300);
  r = await X(p, () => ({ t: ES_GET().tab, mine: getComputedStyle(document.getElementById('resMine')).display })); if (r.t !== 'match' || r.mine === 'none') bad.push('click match ' + JSON.stringify(r));
  await p.keyboard.press('KeyQ'); await p.waitForTimeout(300);
  // FFA has one list with your place
  await X(p, () => leaveGame()); await p.waitForTimeout(1000);
  await X(p, () => startMatch('ffa', { map: 'killhouse' })); for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing')) break; }
  await X(p, () => endMatch()); await p.waitForTimeout(4000);
  r = await X(p, () => ({ ffa: !!document.querySelector('#resBoard .s6.ffa'), place: (document.querySelector('#esBan .es-blk small') || {}).textContent }));
  if (!r.ffa || r.place !== 'YOUR PLACE') bad.push('ffa ' + JSON.stringify(r));
  await X(p, () => leaveGame());
  return bad;
};
