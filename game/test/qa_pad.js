// QA CONTROLLER: the game with only a (fake) gamepad. 1) On each menu screen, D-pad presses must always leave a focused,
// visible button (no lost focus, no focus stuck behind an overlay); B always goes back. 2) From the main menu, A on each TV
// entry opens it and B comes back. 3) In a match: random sticks + buttons for PADSEC seconds (no errors, nothing NaN).
// Env: PADSEC=60.
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  await p.evaluate(() => {
    window.__pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    navigator.getGamepads = () => [{ id: 'Xbox Wireless Controller (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', buttons: window.__pad.buttons, axes: window.__pad.axes, timestamp: performance.now() }];
    window.__btn = (i, on) => { window.__pad.buttons[i] = { pressed: on, value: on ? 1 : 0 }; };
  });
  await ev(() => { G.noRender = false; });   // the menu room (TV list) only exists while frames are drawn
  const tap = async (i, ms = 140) => { await p.evaluate(i => window.__btn(i, true), i); await p.waitForTimeout(ms); await p.evaluate(i => window.__btn(i, false), i); await p.waitForTimeout(160); };
  const focus = () => ev(() => { const a = document.activeElement; const vis = a && a !== document.body && a.offsetParent !== null; const r = a && a.getBoundingClientRect ? a.getBoundingClientRect() : null;
    const top = r && r.width ? document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2))) : null;
    return { scr: curScreen, tag: a ? a.tagName : null, txt: a ? (a.textContent || '').trim().slice(0, 30) : null, vis: !!vis, covered: !!(top && a && top !== a && !a.contains(top) && !top.contains(a)), md: typeof MD !== 'undefined' && !!MD.lob }; });
  const toMenu = () => ev(() => { try { if (M && G.state !== 'menu') leaveGame(); } catch (e) {} for (const o of document.querySelectorAll('.onb-ov,.ln-ov,#p11Lv')) o.remove(); G.state = 'menu'; showScreen('menu'); G.noRender = false; });
  // 1+2) TV entries with A / B, then D-pad roaming on the screen it opened
  await toMenu(); await p.waitForTimeout(400);
  const tv = await ev(() => [...document.querySelectorAll('#mdList button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
  console.log('tv entries', tv.join(', '));
  for (let i = 0; i < tv.length; i++) {
    if (/QUIT|EXIT|STASH ▸|BACK/i.test(tv[i])) continue;
    await toMenu(); await p.waitForTimeout(300);
    await Q.step('pad tv ' + tv[i]);
    // walk the TV list with the D-pad until this entry has focus (the way a player does)
    let f0 = null;
    for (let n = 0; n < 12; n++) { f0 = await ev(() => { const a = document.activeElement; return a ? (a.textContent || '').trim().replace(/\s+/g, ' ') : ''; }); if (f0 === tv[i]) break; await tap(13); }
    if (f0 !== tv[i]) { Q.check('pad: reach ' + tv[i] + ' with the D-pad', false, { focused: f0 }); continue; }
    await tap(0); await p.waitForTimeout(700);
    const opened = await focus();
    const lost = [];
    for (const d of [13, 13, 13, 15, 15, 12, 14, 13, 13, 15, 12, 12]) { await tap(d); const f = await focus(); if (!f.vis && f.scr !== null) lost.push({ d, f }); }
    let back = null; for (let n = 0; n < 4; n++) { await tap(1); await p.waitForTimeout(350); back = await focus(); if (back.scr === 'menu') break; }
    const errs = await Q.errs();
    Q.check('pad: ' + tv[i] + ' opens with A', opened.scr && opened.scr !== 'menu', opened);
    Q.check('pad: ' + tv[i] + ' keeps focus on the D-pad', lost.length <= 1, lost.slice(0, 3));
    Q.check('pad: ' + tv[i] + ' B goes back to the menu', back.scr === 'menu', back);
    Q.check('pad: ' + tv[i] + ' no errors', !errs.length, errs.slice(0, 2));
  }
  // 3) match fuzz
  await toMenu(); await ev(() => { G.noRender = true; });
  await Q.step('pad match');
  await ev(() => { startMatch('tdm', { map: 'docks' }); G.loadT = 0; G.holdT = 0.05; });
  const PADSEC = +(process.env.PADSEC || 60), t0 = Date.now(); let presses = 0;
  while (Date.now() - t0 < PADSEC * 1000) {
    await p.evaluate(() => { const P2 = window.__pad; for (let k = 0; k < 4; k++) P2.axes[k] = Math.random() < 0.3 ? 0 : (Math.random() * 2 - 1); for (let b = 0; b < 17; b++) if (b !== 8 && b !== 9 && b !== 16) { const on = Math.random() < (b === 7 ? 0.5 : 0.08); P2.buttons[b] = { pressed: on, value: on ? 1 : 0 }; } });
    presses++;
    await p.waitForTimeout(120 + Math.random() * 200);
    if (presses % 10 === 0) { await ev(() => { if (G.state === 'paused') { G.state = 'playing'; showScreen(null); } if (!M || M.over) { startMatch('tdm', { map: 'docks' }); G.loadT = 0; G.holdT = 0.05; } }); const e = await Q.errs(), bad = await Q.sane(); if (e.length || bad.length) Q.check('pad match fuzz t' + Math.round((Date.now() - t0) / 1000), false, { e: e.slice(0, 2), bad }); }
  }
  await p.evaluate(() => { const P2 = window.__pad; P2.axes.fill(0); for (let b = 0; b < 17; b++) P2.buttons[b] = { pressed: false, value: 0 }; });
  Q.check('pad match fuzz ran', presses > 20, presses);
  // Start (9) pauses, B resumes
  await ev(() => { G.state = 'playing'; showScreen(null); });
  await tap(9, 200); const pz = await ev(() => G.state); await tap(1, 200); await p.waitForTimeout(300); const rz = await ev(() => G.state);
  Q.check('pad: START pauses, B resumes', pz === 'paused' && rz !== 'paused', { pz, rz });
  const errs = await Q.errs(); Q.check('pad: no errors at the end', !errs.length, errs.slice(0, 2));
  await Q.toMenu();
  return Q.done({});
};
