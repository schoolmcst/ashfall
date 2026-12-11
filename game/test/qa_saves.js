// QA: broken saves must never stop the game. Every 'ashfall.*' storage key named in the source is filled with bad data
// (cases below), the page is reloaded, and the game must boot to the menu, start a match, open the main screens and leave
// without an error box. Then a real save round trip: SAVE CODE out, wipe, LOAD it back, the level/DZ are the same.
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  const src = fs.readdirSync(path.join(__dirname, '..', 'src')).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
  const keys = [...new Set((src.match(/'ashfall\.[a-z0-9_.]+'/gi) || []).map(s => s.slice(1, -1)))].filter(k => !/\.$/.test(k));
  console.log('storage keys in the source', keys.length);
  const CASES = {
    garbage: () => '{{not json',
    nullv: () => 'null',
    array: () => '[]',
    number: () => '42',
    string: () => '"hello"',
    emptyobj: () => '{}',
    wrongtypes: () => JSON.stringify({ v: 1, xp: 'abc', dz: -5, lvl: null, equip: null, stk: 7, chm: 'x', guns: [], cls: 'x', list: {}, s: [1, 2] }),
    huge: () => JSON.stringify({ v: 1, junk: 'x'.repeat(200000) }),
  };
  const only = process.env.CASES ? process.env.CASES.split(',') : Object.keys(CASES);
  const boot = async () => { const t0 = Date.now(); while (Date.now() - t0 < 240000) { const ok = await p.evaluate(() => !!(window.__A && window.__A.G.state === 'menu' && window.GS_EV)).catch(() => false); if (ok) return Date.now() - t0; await p.waitForTimeout(500); } return -1; };
  const pageErrs = []; p.on('pageerror', e => pageErrs.push(e.message.slice(0, 200)));
  for (const c of only) {
    await p.evaluate(([keys, vals]) => { localStorage.clear(); let full = 0; keys.forEach((k, i) => { try { localStorage.setItem(k, vals[i]); } catch (e) { full++; } }); return full; }, [keys, keys.map(() => CASES[c]())]);
    pageErrs.length = 0;
    await p.reload(); const ms = await boot();
    Q.check('save case ' + c + ' boots', ms >= 0, { ms, pageErrs: pageErrs.slice(0, 3) });
    if (ms < 0) continue;
    await Q.hook(); await Q.step('case ' + c);
    const res = await ev(() => { const out = {}; try { G.noRender = true; startMatch('tdm', { map: 'killhouse' }); G.loadT = 0; G.holdT = 0; for (let i = 0; i < 120; i++) { if (G.state === 'paused') G.state = 'playing'; tick(1 / 30); } out.match = G.state; } catch (e) { reportError(e); }
      try { leaveGame(); showScreen('menu'); } catch (e) { reportError(e); }
      for (const f of ['openLocker', 'openRewards', 'openBattlePass', 'openWeekly', 'openLeaderboard', 'openReplay', 'openGrow']) { try { if (typeof window.GS_EV(f) === 'function') { window.GS_EV(f)(); } } catch (e) { reportError(new Error(f + ': ' + e.message)); } try { showScreen('menu'); } catch (e) {} }
      try { actions('stats'); showScreen('menu'); } catch (e) { reportError(e); }
      try { saveProg(); saveSettings(); } catch (e) { reportError(e); }
      out.lvl = typeof PROG !== 'undefined' && PROG.xp; return out; });
    const errs = await Q.errs();
    Q.check('save case ' + c + ' plays + menus', res.match && !errs.length && !pageErrs.length, { res, e: errs.slice(0, 3), pe: pageErrs.slice(0, 2) });
  }
  // round trip of a real save code
  await p.evaluate(() => localStorage.clear()); await p.reload(); await boot(); await Q.hook(); await Q.step('save code');
  const rt = await ev(async () => { PROG.xp = 123456; PROG.dz = 7777; saveProg(); const code = await lnMakeCode(); sessionStorage.setItem('qa', code); return { len: code.length }; });
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/^ashfall\./.test(k)) localStorage.removeItem(k); }); await p.reload(); await boot(); await Q.hook();
  const wiped = await ev(() => ({ xp: PROG.xp, dz: PROG.dz }));
  const nav = p.waitForNavigation({ timeout: 90000 }).catch(() => null);   // LOAD A SAVE reloads the page
  await ev(async () => { const o = await lnReadCode(sessionStorage.getItem('qa')); await lnLoadSave(o); }).catch(() => {});
  await nav; await p.waitForTimeout(500); await boot(); await Q.hook();
  const now = await ev(() => ({ xp: PROG.xp, dz: PROG.dz }));
  Q.check('save code round trip', wiped.xp !== 123456 && now.xp === 123456 && now.dz === 7777, { rt, wiped, now });
  return Q.done({ keys: keys.length });
};
