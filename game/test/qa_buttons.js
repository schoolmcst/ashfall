// QA BUTTON CRAWLER: opens every menu screen (main menu, the 4 lobbies, and every screen reachable from the MP lobby), then
// clicks EVERY visible button / tab / card on it one at a time. After each click: no error box, nothing stuck (if a click
// started a match it is left, if a popup opened it is closed), and the screen is opened again for the next button.
// Skips buttons that would wipe the save, quit or reload (QA_SKIP). Env: ONLY=shop,locker (screen ids), MAXB=60 per screen.
const QA_SKIP = /DELETE|RESET|WIPE|QUIT|EXIT|LOAD A SAVE|REPLACE|SAVE AS A FILE|COPY|UNINSTALL|RESTART|SIGN OUT|DOWNLOAD|PRESTIGE NOW|ENTER PRESTIGE|LEAVE PARTY|BLOCK|REPORT|UPDATE/i;
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  await ev(() => { G.noRender = true; });
  const MAXB = +(process.env.MAXB || 60);
  const screens = [
    ['menu', () => { showScreen('menu'); }],
    ['lobby_mp', () => { showScreen('menu'); mdPick(1); }],
    ['lobby_z', () => { showScreen('menu'); mdPick(2); }],
    ['lobby_br', () => { showScreen('menu'); mdPick(3); }],
    ['lobby_hh', () => { showScreen('menu'); mdPick(4); }],
    ['campaign', () => { showScreen('menu'); mdPick(0); }],
    ['settings', () => { returnScreen = 'menu'; showScreen('settings'); }],
    ['howto', () => { returnScreen = 'menu'; showScreen('howto'); }],
    ['custom', () => actions('custom')],
    ['career', () => actions('stats')],
    ['streaks', () => openStreaks('lobby')],
    ['modes', () => openModes()],
    ['playlist', () => openPlaylist()],
    ['leaderboard', () => openLeaderboard()],
    ['replay', () => openReplay()],
    ['locker', () => openLocker()],
    ['shop', () => openRewards()],
    ['bpass', () => openBattlePass()],
    ['weekly', () => openWeekly()],
    ['growop', () => openGrow()],
    ['trophies', () => openTrophies()],
    ['loadout', () => openLoadout()],
  ];
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const r = { screens: {} };
  // reset to a calm menu: no match, no popups, no TV zoom, no gunsmith
  const reset = () => ev(() => { try { if (M && G.state !== 'menu') leaveGame(); } catch (e) {} try { if (typeof L3 !== 'undefined' && L3.mode) l3Close && (L3.mode = null); const l = document.getElementById('l3'); if (l) l.innerHTML = ''; } catch (e) {}
    for (const o of document.querySelectorAll('.onb-ov,.ln-ov,#hcSplash,.app-notes,#prBoot,#p11Lv,#pkOv,#bkOv,#p74Arc,#p77Music,#p77Stuff,#p77Cmp,#solEd,#pfCmp,#p75Emb,#hhMenu')) { if (o.id === 'pkOv' || o.id === 'bkOv') o.style.display = 'none'; else o.remove(); }
    try { if (typeof TZ !== 'undefined' && TZ.z) TZ.z = null; } catch (e) {} G.noRender = true; G.state = 'menu'; showScreen('menu'); });
  for (const [id, open] of screens) {
    if (only && !only.includes(id)) continue;
    await reset(); await Q.step('open ' + id);
    await ev(open).catch(e => p.evaluate(m => window.__QA.errs.push('open: ' + m), e.message));
    await p.waitForTimeout(250);
    const scr = await ev(() => curScreen);
    // the buttons on this screen, by a stable label (text + index among the same text)
    const btns = await ev(() => { const root = document.querySelector('.screen:not(.hide)') || document.body;
      const els = [...document.querySelectorAll('.screen:not(.hide) button, .screen:not(.hide) [data-act], .screen:not(.hide) .tab, #l3 button, #mdList button')].filter(b => b.offsetParent !== null && !b.disabled);
      const seen = {}; return els.map(b => { const t = (b.textContent || b.dataset.act || b.title || '').trim().replace(/\s+/g, ' ').slice(0, 40); seen[t] = (seen[t] || 0) + 1; return { t, n: seen[t] - 1 }; }); });
    const errs0 = await Q.errs();
    Q.check(id + ' opens', !errs0.length && scr, { scr, buttons: btns.length, e: errs0.slice(0, 2) });
    let clicked = 0, skipped = 0;
    const errsAll = [];
    for (const b of btns.slice(0, MAXB)) {
      if (!b.t || QA_SKIP.test(b.t)) { skipped++; continue; }
      await reset(); await ev(open).catch(() => {}); await p.waitForTimeout(60);
      await Q.step(id + ' > ' + b.t);
      const res = await ev(b => { const els = [...document.querySelectorAll('.screen:not(.hide) button, .screen:not(.hide) [data-act], .screen:not(.hide) .tab, #l3 button, #mdList button')].filter(x => x.offsetParent !== null && !x.disabled);
        const m = els.filter(x => (x.textContent || x.dataset.act || x.title || '').trim().replace(/\s+/g, ' ').slice(0, 40) === b.t)[b.n];
        if (!m) return { missing: 1 };
        try { m.click(); } catch (e) { reportError(e); }
        // let it settle a few game frames
        for (let i = 0; i < 10; i++) { try { tick(1 / 30); } catch (e) { reportError(e); } }
        return { scr: curScreen, state: G.state };
      }, b).catch(e => ({ ex: e.message.slice(0, 160) }));
      const e = await Q.errs();
      if (e.length || res.ex) errsAll.push({ b: b.t, e: e.slice(0, 2), ex: res.ex });
      clicked++;
    }
    Q.check(id + ' every button', !errsAll.length, { clicked, skipped, errs: errsAll.slice(0, 4) });
    r.screens[id] = { buttons: btns.length, clicked };
  }
  await reset();
  return Q.done(r);
};
