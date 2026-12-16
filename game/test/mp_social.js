// desktop-app multiplayer: three pages, real WebRTC between them, a local stand-in signalling server
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39555);
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) await ev(p, n => { const A_ = window.__A; A_.NET.nick = n; A_.G.noRender = true; A_.LOBBY.playlist = ['otdm']; A_.toLobby(); }, n);
  await A.waitForTimeout(8000);
  const codeA = await ev(A, () => document.querySelector('.fcode').textContent);
  await ev(B, c => { document.getElementById('frCode').value = c; document.getElementById('frAdd').click(); }, codeA);
  await A.waitForTimeout(7000);
  const toast = await ev(A, () => { const t = document.querySelector('.fr-toast'); return t ? t.innerText : null; });
  await A.screenshot({ path: 'soc_request_A.png' });
  await ev(A, () => { const b = document.querySelector('.fr-toast [data-fa="1"]'); b && b.click(); });
  await A.waitForTimeout(5000);
  const fa = await ev(A, () => JSON.parse(localStorage.getItem('ashfall.friends.v1') || '[]').map(f => f.n));
  const fb = await ev(B, () => JSON.parse(localStorage.getItem('ashfall.friends.v1') || '[]').map(f => f.n));
  await ev(B, () => { window.__A.toLobby(); }); await A.waitForTimeout(12000);
  await B.screenshot({ path: 'soc_lobby_B.png' });
  const onB = await ev(B, () => document.getElementById('partyBox').innerText.split('\n').slice(0, 14).join(' | '));
  await ev(B, () => document.getElementById('lbOpen').click()); await A.waitForTimeout(800); await B.screenshot({ path: 'soc_lb_B.png' });
  console.log(JSON.stringify({ codeA, toast, fa, fb, onB }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 20).join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
