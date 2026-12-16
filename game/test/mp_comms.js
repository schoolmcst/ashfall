// desktop-app chat + voice: two pages in a real WebRTC match (local stand-in signalling), fake microphones.
// Checks: ALL chat reaches the other player, voice frames from A are decoded on B, chat clears on the next match.
const { mpPages } = require('./mp_lib.js');
(async () => {
  const { pages, errs, close } = await mpPages(2, 39556, { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'], ctx: { permissions: ['microphone'] } });
  const [A, B] = pages, ev = (p, f, a) => p.evaluate(f, a);
  const sup = await ev(A, () => ({ enc: typeof AudioEncoder, proc: typeof MediaStreamTrackProcessor, md: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), secure: isSecureContext }));
  for (const [p, n] of [[A, 'ALPHA'], [B, 'BRAVO']]) { await ev(p, n => { const X = window.__A; X.NET.nick = n; X.G.noRender = true; X.startMatch('otdm'); }, n); await A.waitForTimeout(n === 'ALPHA' ? 6000 : 1000); }
  await A.waitForTimeout(9000);
  for (const p of pages) await ev(p, () => { const G = window.__A.G; if (G.state === 'paused') G.state = 'playing'; G.holdT = 0; G.loadT = 0; });
  const linked = await ev(B, () => ({ host: !!window.__A.NET.room.host, rem: [...window.__A.NET.rem.values()].filter(R => !R.isBot).map(R => R.entry.name) }));
  // chat
  await ev(A, () => window.__A.chatSend('hello from alpha', 'all')); await A.waitForTimeout(2500);
  const chatB = await ev(B, () => window.__A.CHAT.log.map(m => m.who + ': ' + m.txt));
  // voice: both on open mic (the fake mic plays a tone)
  for (const p of pages) await ev(p, () => { window.__A.VOICE.sens = 100; window.__A.commsAct('vc-open'); });
  await A.waitForTimeout(6000);
  const vA = await ev(A, () => ({ on: window.__A.VOICE.on, err: window.__A.VOICE.err, talking: window.__A.VOICE.talking, level: +window.__A.VOICE.level.toFixed(3), seq: window.__A.VOICE.seq }));
  const vB = await ev(B, () => ({ on: window.__A.VOICE.on, speakers: [...window.__A.VOICE.spk.values()].map(s => s.name), hud: document.getElementById('voiceHud').textContent }));
  await B.screenshot({ path: process.env.OUT ? process.env.OUT + '/mp_voice_B.png' : 'mp_voice_B.png' });
  // a new match clears the match chat
  const cleared = await ev(B, () => { window.__A.chatNewMatch ? 0 : 0; const n0 = window.__A.CHAT.log.length; window.__A.startMatch('otdm'); return { before: n0, after: window.__A.CHAT.log.filter(m => m.ch === 'all').length }; });
  console.log(JSON.stringify({ sup, linked, chatB, vA, vB, cleared }, null, 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO ERRORS');
  await close(); process.exit(0);
})();
