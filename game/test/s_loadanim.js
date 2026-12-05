// 1.2.161 loading animations: every kind of match shows its scene, holds, skips, and the screen goes away after.
// SHOTS=dir saves pictures (TIMES=0.3,1.2,2.5,4.2), WHAT=tdm,hp,snd,ctf,ffa,zomb,br,hh,camp,ph,surv
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, list = (process.env.WHAT || 'hp,snd,ffa,zomb,br,hh,camp,ph').split(','), times = (process.env.TIMES || '0.3,1.2,2.6,4.3').split(',').map(Number);
  const bad = [], errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(fly => { window.LA_OFF = 0; if (fly) window.FLY_OFF = 0; for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); }, !!process.env.FLY);
  const want = { tdm: 'mp', hp: 'mp', snd: 'mp', ctf: 'mp', ffa: 'mp', zomb: 'z', surv: 'z', br: 'br', hh: 'hh', camp: 'camp', ph: 'ph' };
  for (const what of list) {
    const r = await p.evaluate(async what => { const A = window.__A, w = t => new Promise(r => setTimeout(r, t));
      try { A.leaveGame(); } catch (e) {} await w(500);
      if (what === 'zomb') { A.ZL.net = 'solo'; A.openZLobby(); A.zombAct('z-start'); }
      else if (what === 'br') A.startMatch('br', {});
      else if (what === 'hh') { A.showScreen('menu'); A.actions('hh-play'); A.actions('hh-start'); }
      else if (what === 'camp') { A.campMenu(); A.CAMP.sel = 'm1'; A.campAct('cp-play'); }
      else if (what === 'ph') A.startMatch('ph', { map: 'stackyard' });
      else if (what === 'surv') A.startGame();
      else A.startMatch(what, { score: 50, time: 8, perTeam: 6, players: 8, custom: true });
      for (let i = 0; i < 60 && !window.LA_GET().on; i++) await w(100);
      window.LA_AT(0.2);
      for (const o of document.querySelectorAll('.onb-ov,#hhTut,.hh-first')) o.remove();
      const L = window.LA_GET(), ls = document.getElementById('loadscr');
      const F = window.FLY_GET ? window.FLY_GET() : {}; return { fly: F.on ? +F.t.toFixed(2) : null, on: L.on, kind: L.kind, cv: !!document.getElementById('laCv'), shown: ls && !ls.classList.contains('hide'), hold: A.G.holdT, load: A.G.loadT, mode: A.M && A.M.mode };
    }, what);
    console.log(what, JSON.stringify(r));
    if (process.env.FLY && what !== 'camp' && what !== 'br' && !(r.fly < 0)) bad.push(what + ' fly-in not after the load ' + r.fly);
    if (!r.on || r.kind !== want[what] || !r.cv || !r.shown || !(r.hold > 0)) bad.push(what + ' start ' + JSON.stringify(r));
    if (out) for (const t of times) { await p.evaluate(t => window.LA_AT(t), t); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, `la_${what}_${t}.png`) }); }
    // a few held seconds must not run the hold out
    const h0 = await p.evaluate(() => window.__A.G.holdT); await p.waitForTimeout(1500);
    const h1 = await p.evaluate(() => window.__A.G.holdT); if (h1 < h0 - 0.3) bad.push(what + ' hold ran ' + h0 + ' -> ' + h1);
    // let it run, then skip with a key: the loading screen goes and the match starts
    await p.evaluate(() => window.LA_AT(null)); await p.waitForTimeout(900);
    await p.keyboard.press('KeyK');
    let gone = false; for (let i = 0; i < 200; i++) { await p.waitForTimeout(250); gone = await p.evaluate(() => document.getElementById('loadscr').classList.contains('hide')); if (gone) break; }
    if (!gone) bad.push(what + ' did not go');
    let free = false; for (let i = 0; i < 240; i++) { free = await p.evaluate(() => !(window.__A.G.holdT > 0)); if (free) break; await p.waitForTimeout(250); }
    const st = await p.evaluate(() => ({ hold: window.__A.G.holdT, laOn: window.LA_GET().on, card: !!document.getElementById('campCardEl'), state: window.__A.G.state }));
    console.log(what, 'after', JSON.stringify(st), 'free', free);
    if (!free) bad.push(what + ' hold stuck ' + JSON.stringify(st));
    if (what === 'camp' && !st.card) bad.push('camp card missing after the load');
  }
  // off: no scene
  const off = await p.evaluate(async () => { const A = window.__A; try { A.leaveGame(); } catch (e) {} await new Promise(r => setTimeout(r, 400)); window.LA_OFF = 1; A.startMatch('tdm', { perTeam: 2 }); return window.LA_GET().on; });
  if (off) bad.push('LA_OFF ignored');
  if (errs.length) bad.push('errors ' + errs.slice(0, 3).join(' | '));
  return bad.length ? 'FAIL ' + bad.join(' ; ') : 'PASS';
};
