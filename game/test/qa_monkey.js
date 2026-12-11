// QA MONKEY: real keyboard and mouse events (through the game's own listeners, not function calls) mashed at random in live
// matches of many modes: move, sprint, jump, crouch, prone, slide, shoot, aim, reload, swap, grenade, melee, streaks, field
// upgrade, pings, emotes, map, scoreboard, pause menu (and its buttons), screenshot... Modes change every ROUND seconds.
// Checks every second: no error box, nothing NaN, not stuck in a state. Env: MIN=4 (minutes of mashing), ROUND=40, MODES=tdm,ffa
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const MIN = +(process.env.MIN || 4), ROUND = +(process.env.ROUND || 40);
  const modes = process.env.MODES ? process.env.MODES.split(',') : ['tdm', 'ffa', 'snd', 'dom', 'ctf', 'kc', 'gun', 'hp', 'br', 'ph', 'inf', 'oic', 'hbx', 'zomb', 'range', 'hh'];
  const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyW', 'KeyW', 'ShiftLeft', 'Space', 'KeyC', 'ControlLeft', 'KeyR', 'KeyG', 'KeyE', 'KeyF', 'KeyQ', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6',
    'KeyV', 'KeyX', 'KeyT', 'KeyH', 'KeyB', 'KeyZ', 'KeyJ', 'KeyM', 'Tab', 'KeyN', 'KeyL', 'AltLeft', 'Escape', 'F8', 'Enter', 'Backquote', 'KeyU', 'KeyY', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'];
  const r = { rounds: [], keys: 0, clicks: 0, stuck: [] };
  const start = async k => {
    await Q.step('start ' + k);
    await ev(k => { try { if (M && G.state !== 'menu') leaveGame(); } catch (e) {} for (const o of document.querySelectorAll('.onb-ov,.ln-ov,#p11Lv')) o.remove();
      G.noRender = true; showScreen('menu');
      startMatch(k, {});
    }, k);
    await p.waitForTimeout(400);
    await ev(() => { G.loadT = 0; if (G.holdT > 0) G.holdT = 0.05; });
  };
  const t0 = Date.now(); let mi = 0, roundT = 0, lastState = '', sameT = 0, held = new Set();
  await start(modes[mi]);
  while (Date.now() - t0 < MIN * 60000) {
    // one random action
    const a = Math.random();
    if (a < 0.6) { const k = KEYS[(Math.random() * KEYS.length) | 0]; await Q.step('key ' + k + ' in ' + modes[mi]);
      if (held.has(k)) { await p.keyboard.up(k).catch(() => {}); held.delete(k); } else if (Math.random() < 0.5 && !['Escape', 'Tab', 'F8', 'Enter', 'KeyM'].includes(k)) { await p.keyboard.down(k).catch(() => {}); held.add(k); } else await p.keyboard.press(k).catch(() => {});
      r.keys++;
    } else if (a < 0.85) { await Q.step('mouse in ' + modes[mi]); const btn = Math.random() < 0.7 ? 'left' : 'right'; await p.mouse.move(200 + Math.random() * 880, 100 + Math.random() * 500); await p.mouse.down({ button: btn }).catch(() => {}); await p.waitForTimeout(30 + Math.random() * 300); await p.mouse.up({ button: btn }).catch(() => {}); r.clicks++; }
    else if (a < 0.92) { await p.mouse.wheel(0, Math.random() < 0.5 ? 120 : -120).catch(() => {}); }
    else { // a visible button on whatever overlay / pause menu is up (not the ones that leave or quit)
      await Q.step('ui button in ' + modes[mi]);
      await ev(() => { const bs = [...document.querySelectorAll('.screen:not(.hide) button, .onb-ov button')].filter(b => b.offsetParent !== null && !/QUIT|EXIT|LEAVE|DELETE|RESET|LOAD A SAVE/i.test(b.textContent)); const b = bs[(Math.random() * bs.length) | 0]; if (b) b.click(); }).catch(() => {});
    }
    await p.waitForTimeout(40 + Math.random() * 160);
    roundT += 0.15;
    // checks about once a second
    if (Math.random() < 0.18) {
      const st = await ev(() => { if (G.state === 'paused' && Math.random() < 0.5) { G.state = 'playing'; showScreen(null); } return { state: G.state, scr: curScreen, hp: G.health }; }).catch(e => ({ ex: e.message }));
      const errs = await Q.errs(), bad = await Q.sane().catch(() => []);
      if (errs.length || bad.length) Q.check('monkey ' + modes[mi] + ' t' + Math.round((Date.now() - t0) / 1000), false, { e: errs.slice(0, 3), bad });
      if (st.state === lastState && !['playing'].includes(st.state)) { sameT++; if (sameT > 40) { r.stuck.push({ mode: modes[mi], state: st.state, scr: st.scr }); sameT = 0; await ev(() => { G.state = 'playing'; showScreen(null); }).catch(() => {}); } } else sameT = 0;
      lastState = st.state;
    }
    // next mode (also when a match ended or the monkey left it)
    const over = await ev(() => !M || M.over || G.state === 'menu').catch(() => true);
    if (roundT > ROUND || over) {
      for (const k of held) await p.keyboard.up(k).catch(() => {}); held.clear();
      r.rounds.push({ mode: modes[mi], ended: over });
      mi = (mi + 1) % modes.length; roundT = 0; await start(modes[mi]);
    }
  }
  for (const k of held) await p.keyboard.up(k).catch(() => {});
  const errs = await Q.errs();
  Q.check('monkey: no errors at the end', !errs.length, errs.slice(0, 3));
  Q.check('monkey: never stuck', !r.stuck.length, r.stuck.slice(0, 5));
  Q.check('monkey: played rounds', r.rounds.length >= ((+process.env.MIN || 4) < 4 ? 1 : 2), r.rounds.length);
  await Q.toMenu();
  return Q.done(r);
};
