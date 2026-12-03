// TACTICAL HUD: the score strip, health and ammo show the game's numbers; CLASSIC brings the old HUD back
module.exports = async p => {
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const r = await p.evaluate(async () => { const A = window.__A, w = t => new Promise(r => setTimeout(r, t)), T = window.TAC_GET, o = {};
    A.startMatch('tdm', { score: 50, time: 8, perTeam: 4, players: 8, skill: 'regular', custom: true });
    for (let i = 0; i < 80 && (A.G.state !== 'playing' || A.G.holdT > 0); i++) { A.G.holdT = Math.min(A.G.holdT || 0, 0.05); A.G.loadT = Math.min(A.G.loadT || 0, 0.05); await w(100); }
    A.G.health = 57; A.G.regenT = 99; A.M.teamScore[A.M.myTeam] = 11; A.M.teamScore[1 - A.M.myTeam] = 4; A.W[A.G.cur].ammo = 13; await w(700);
    const t = T(); o.on = t.on; o.top = t.top; o.sa = t.text('ttSa'); o.sb = t.text('ttSb'); o.hp = t.text('thNum'); o.mag = t.text('taM0'); o.name = t.text('taN0'); o.wname = A.W[A.G.cur].name;
    o.tiles = document.querySelectorAll('#ttA .tt-p').length + '/' + document.querySelectorAll('#ttB .tt-p').length; o.clock = t.text('ttClock');
    o.oldHidden = getComputedStyle(document.getElementById('ammo')).visibility;
    A.S.hudStyle = 'classic'; A.G.state = 'playing'; await w(500); o.cOn = T().on; o.cOld = getComputedStyle(document.getElementById('ammo')).visibility; o.cNew = getComputedStyle(document.getElementById('tacAmmo')).display;
    A.S.hudStyle = 'tac'; A.actions('res-lobby');
    A.startMatch('snd', { score: 2, perTeam: 4, players: 8, skill: 'regular', custom: true });
    for (let i = 0; i < 80 && (A.G.state !== 'playing' || A.G.holdT > 0); i++) { A.G.holdT = Math.min(A.G.holdT || 0, 0.05); A.G.loadT = Math.min(A.G.loadT || 0, 0.05); await w(100); } await w(700);
    o.sndTiles = document.querySelectorAll('#ttA .tt-p').length + '/' + document.querySelectorAll('#ttB .tt-p').length;
    // 1.2.140: zombies, then LAST TOKE: no zombie points / candy / streaks left over, the strip says ALIVE / KILLS
    A.leaveGame(); await w(300); A.ZL.net = 'solo'; A.openZLobby(); A.zombAct('z-start');
    for (let i = 0; i < 80 && (A.G.state !== 'playing' || A.G.holdT > 0); i++) { A.G.holdT = Math.min(A.G.holdT || 0, 0.05); A.G.loadT = Math.min(A.G.loadT || 0, 0.05); await w(100); } A.G.state = 'playing'; await w(700);
    const shown = id => { const n = document.getElementById(id); return !!n && getComputedStyle(n).display !== 'none' && !n.classList.contains('hide'); };
    o.zPts = shown('zHud');
    A.leaveGame(); await w(300); A.startMatch('br', {});
    for (let i = 0; i < 120 && (A.G.state !== 'playing' || A.G.holdT > 0); i++) { A.G.holdT = Math.min(A.G.holdT || 0, 0.05); A.G.loadT = Math.min(A.G.loadT || 0, 0.05); await w(100); } A.G.state = 'playing'; await w(900);
    o.br = { zHud: shown('zHud'), mcHud: shown('mcHud'), stk: shown('stkHud'), lt: shown('ltHud'), la: document.getElementById('ttSa').dataset.l, lb: document.getElementById('ttSb').dataset.l, alive: T().text('ttSa') };
    return o; });
  console.log(JSON.stringify(r), JSON.stringify(errs.slice(0, 4)));
  const bad = [];
  if (!r.on || !r.top || r.sa !== '11' || r.sb !== '4') bad.push('top ' + [r.on, r.top, r.sa, r.sb]);
  if (+r.hp < 50 || +r.hp > 60 || r.mag !== '13' || r.name !== r.wname) bad.push('hp/ammo ' + [r.hp, r.mag, r.name]);
  if (r.tiles !== '0/0' || !/\d:\d\d/.test(r.clock)) bad.push('tiles/clock ' + r.tiles + ' ' + r.clock);
  if (r.oldHidden !== 'hidden' || r.cOn || r.cOld !== 'visible' || r.cNew !== 'none') bad.push('classic ' + [r.oldHidden, r.cOn, r.cOld, r.cNew]);
  if (r.sndTiles !== '4/4') bad.push('snd tiles ' + r.sndTiles);
  if (!r.zPts || r.br.zHud || r.br.mcHud || r.br.stk || !r.br.lt || r.br.la !== 'ALIVE' || r.br.lb !== 'KILLS' || !(+r.br.alive > 1)) bad.push('cleanup ' + r.zPts + ' ' + JSON.stringify(r.br));
  if (errs.length) bad.push('errors ' + errs[0]);
  if (bad.length) throw new Error(bad.join(' | '));
};
