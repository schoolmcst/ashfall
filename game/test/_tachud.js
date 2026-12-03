// picture: the TACTICAL HUD in a TDM match (and CLASSIC for comparison); MODE=tdm|ffa|snd
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', mode = process.env.MODE || 'tdm'; await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const info = await p.evaluate(async mode => { const A = window.__A, w = t => new Promise(r => setTimeout(r, t));
    A.startMatch(mode, { score: 50, time: 8, perTeam: 5, players: 8, skill: 'regular', custom: true });
    for (let i = 0; i < 80 && (A.G.state !== 'playing' || A.G.holdT > 0); i++) { A.G.holdT = Math.min(A.G.holdT || 0, 0.05); A.G.loadT = Math.min(A.G.loadT || 0, 0.05); await w(100); } await w(600);
    A.G.health = 64; A.M.teamScore[0] = 12; A.M.teamScore[1] = 9; A.M.me.kills = 7; A.M.me.deaths = 3;
    const ens = A.M.entries.filter(e => e !== A.M.me); if (ens[1]) ens[1].alive = false; if (ens[6]) ens[6].alive = false;
    A.W[A.G.cur].ammo = 21; await w(800); return window.TAC_GET(); }, mode);
  await p.screenshot({ path: path.join(out, 'tachud_' + mode + '.png') });
  await p.evaluate(async () => { window.__A.S.hudStyle = 'classic'; await new Promise(r => setTimeout(r, 500)); });
  await p.screenshot({ path: path.join(out, 'tachud_' + mode + '_classic.png') });
  console.log(JSON.stringify(info), 'ERRS', JSON.stringify(errs.slice(0, 5)));
};
