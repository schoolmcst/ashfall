// desktop-app lobby on its own (one page, the local signalling stand-in): QUICK PLAY button, party box, keyboard focus,
// the playlist screen and back. Prints PASS/FAIL per check.
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(1, 39555);
  const [A] = pages, ev = (p, f, a) => p.evaluate(f, a), out = {};
  await ev(A, () => { const X = window.__A; X.LOBBY.playlist = ['otdm', 'ohp']; X.LOBBY.mode = 'otdm'; X.toLobby(); });
  await A.waitForTimeout(3000);   // the peer connection to the signalling stand-in
  const look = () => ev(A, () => { const go = document.querySelector('#lobSel .cod-go'); return { scr: window.__A.curScreen, go: go && go.querySelector('b').textContent, disabled: go ? go.disabled : null, party: !!document.getElementById('partyBox'), cls: !!document.querySelector('#lobSel .cod-class'), mode: window.__A.LOBBY.mode, focus: document.activeElement && (document.activeElement.dataset.act || document.activeElement.className) }; });
  out.lobby = await look();
  await ev(A, () => document.querySelector('#lobSel .cod-go').focus()); await A.keyboard.press('ArrowDown'); await A.waitForTimeout(400);
  out.down = await look();
  await ev(A, () => window.__A.actions('playlist')); await A.waitForTimeout(600);
  out.playlist = await ev(A, () => window.__A.curScreen);
  await A.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/app_lobby.png' : 'app_lobby.png' });
  await ev(A, () => window.__A.toLobby()); await A.waitForTimeout(600);
  out.back = await look();
  console.log(JSON.stringify(out, null, 1));
  const chk = { 'lobby shown': out.lobby.scr === 'lobby', 'QUICK PLAY ready': out.lobby.go === 'QUICK PLAY' && out.lobby.disabled === false, 'party box': out.lobby.party, 'class row': out.lobby.cls,
    'arrow key moves focus': out.down.focus !== 'lob-start', 'playlist screen opens': out.playlist === 'playlist', 'back in the lobby, mode kept': out.back.scr === 'lobby' && ['otdm', 'ohp'].includes(out.back.mode) };
  for (const [k, v] of Object.entries(chk)) console.log((v ? 'PASS ' : 'FAIL ') + k);
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
