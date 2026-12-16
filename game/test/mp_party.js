// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) await ev(p, n => { const A_ = window.__A; A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.playlist = ['otdm']; A_.toLobby(); }, n);
  await A.waitForTimeout(8000);
  const codeA = await ev(A, () => document.querySelector('.fcode').textContent);
  await ev(B, c => { document.getElementById('frCode').value = c; document.getElementById('frAdd').click(); }, codeA);
  await A.waitForTimeout(9000);
  await ev(A, () => { const b = document.querySelector('.fr-toast [data-fa="1"]'); b && b.click(); });
  await A.waitForTimeout(9000);
  await ev(B, () => { window.__A.toLobby(); }); await A.waitForTimeout(3000);
  await ev(B, () => { const j = document.querySelector('[data-fj="0"]'); j && j.click(); });
  await A.waitForTimeout(9000);
  const party = [await ev(A, () => document.getElementById('partyBox').innerText.split('\n').slice(0, 8).join(' | ')), await ev(B, () => document.getElementById('partyBox').innerText.split('\n').slice(0, 8).join(' | ')), await ev(B, () => document.querySelector('.cod-go').textContent)];
  await A.screenshot({ path: 'party_A.png' }); await B.screenshot({ path: 'party_B.png' });
  await ev(A, () => window.__A.actions('lob-start'));
  await A.waitForTimeout(20000);
  const st = p => ev(p, () => { const A_ = window.__A, N = A_.NET; return { state: A_.G.state, screen: A_.curScreen, slot: N.room && N.room.slot, rem: [...N.rem.values()].filter(R => !R.isBot).map(R => R.entry.name), pub: !!(N.priv && N.priv.pub) }; });
  const after = [await st(A), await st(B)];
  await B.screenshot({ path: 'party_B_follow.png' });
  console.log(JSON.stringify({ codeA, party, after }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
