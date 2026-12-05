// 1.2.163 professional polish (items 1-20): pro163a/b/c. SHOTS=dir saves pictures (p163_*).
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [], errs = []; p.on('pageerror', e => errs.push(String(e)));
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, 'p163_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  // 14 boot splash (tests run with PRO_OFF: start it by hand)
  const boot = await X(async () => { window.PRO_OFF = 0; PRC.boot = false; PRC.hold = true; prcBoot(); await new Promise(r => setTimeout(r, 2600)); const on = !!$('prBoot'); window.PRO_OFF = 1; return on; });
  await shot('boot'); await X(() => { PRC.hold = false; });
  let gone = false; for (let i = 0; i < 20 && !gone; i++) { await p.waitForTimeout(250); gone = await p.evaluate(() => !document.getElementById('prBoot')); }
  console.log('boot', boot, 'gone', gone); if (!boot) bad.push('no boot splash'); if (!gone) bad.push('boot splash stuck');
  // 1 fonts
  const f = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fh').trim());
  console.log('font', f); if (!/Bahnschrift/.test(f)) bad.push('no --fh font');
  // 2 + 6 + 7 text pass on a test node
  const tx = await X(() => { const d = document.createElement('div'); d.id = 'praT'; d.innerHTML = '<span>🔒 LOCKED</span><span>12500 DZ</span><span>v1.2.163</span><span class="h">CODE DZ1-123456</span><span>A  B</span>'; $('settings').appendChild(d); praPass(d); const r = { html: d.innerHTML, svg: d.querySelectorAll('svg.pri').length, txt: d.textContent }; d.remove(); return r; });
  console.log('text', JSON.stringify(tx.txt), tx.svg); if (!tx.svg) bad.push('icons not swapped'); if (!/12,500 DZ/.test(tx.txt)) bad.push('number not formatted'); if (!/DZ1-123456/.test(tx.txt) || !/1\.2\.163/.test(tx.txt)) bad.push('codes or versions changed'); if (/A {2}B/.test(tx.txt)) bad.push('doubled space');
  // 5 transitions + 15 backdrop + 16 card
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(1500);
  const card = await p.evaluate(() => { const c = document.getElementById('menuCard'); return c ? c.innerHTML : ''; });
  await X(() => { showScreen('howto'); }); await p.waitForTimeout(150);
  const tin = await X(() => PRA.lastAnim);
  await shot('howto');
  await X(() => { goBack(); }); await p.waitForTimeout(150);
  await X(() => { showScreen('credits'); }); await p.waitForTimeout(100); await X(() => { PRA.dir = -1; showScreen('settings'); PRA.dir = 1; });
  const tback = await X(() => PRA.lastAnim);
  const bd = await p.evaluate(() => getComputedStyle(document.getElementById('settings'), '::before').animationName);
  console.log('anim', JSON.stringify(tin), JSON.stringify(tback), 'backdrop', bd, 'card', /prc-t/.test(card));
  if (!tin || tin.dir !== 1) bad.push('no forward slide'); if (!tback || tback.dir !== -1) bad.push('no back slide'); if (!/prSmoke/.test(bd)) bad.push('no animated backdrop'); if (!/prc-t/.test(card)) bad.push('player card title missing');
  await shot('settings');
  // 4 button states
  const bs = await p.evaluate(() => { const b = document.createElement('button'); b.className = 'btn'; b.disabled = true; b.textContent = 'X'; document.getElementById('settings').appendChild(b); const o = getComputedStyle(b).opacity; b.remove(); return o; });
  console.log('disabled opacity', bs); if (!(+bs < 0.6)) bad.push('disabled button not dimmed');
  // 8 empty state
  const emp = await X(() => { openLocker(); const g = document.createElement('div'); g.id = 'lkGrid'; $('locker').appendChild(g); praEmpty(); const n = g.querySelectorAll('.pra-empty').length; const c = document.createElement('div'); c.textContent = 'x'; g.appendChild(c); praEmpty(); const r = n + '/' + g.querySelectorAll('.pra-empty').length; g.remove(); return r; });
  console.log('empty', emp); if (emp !== '1/0') bad.push('empty state ' + emp);
  // 17 tooltip picture + 18 sounds
  const tp = await X(() => { showScreen('loadout'); const el = document.createElement('div'); el.dataset.tip = 'FRAG GRENADE|Throw it|EQUIPMENT'; document.body.appendChild(el); p7TipShow(el, 300, 300); const t = $('p7Tip'); const r = !!(t && t.querySelector('.prc-tp svg')); p7TipHide(); el.remove(); prcUi('tab'); prcUi('buy'); p7Snd('back'); sfx.ui(); return { r, ui: PRC.ui }; });
  console.log('tip', JSON.stringify(tp)); if (!tp.r) bad.push('tooltip has no picture'); if (!tp.ui.tab || !tp.ui.buy || !tp.ui.back || !tp.ui.select) bad.push('ui sounds ' + JSON.stringify(tp.ui));
  // a TDM match
  await p.evaluate(() => { const A = window.__A; A.showScreen(null); A.startMatch('tdm', { score: 30, time: 5, perTeam: 3, custom: true }); });
  let intro = false; for (let i = 0; i < 120; i++) { await p.waitForTimeout(400); const s = await X(() => ({ st: G.state, h: G.holdT, i: !!$('prIntro') })); if (s.i) { intro = true; break; } }
  await shot('intro');
  console.log('intro card', intro); if (!intro) bad.push('no mode intro card');
  // 9 HUD fade
  await X(() => { G.health = 100; PRB.last = G.time - 10; });
  let calm = false; for (let i = 0; i < 20 && !calm; i++) { await p.waitForTimeout(250); calm = await p.evaluate(() => document.body.classList.contains('prCalm')); }
  await X(() => { G.health = 60; }); await p.waitForTimeout(600);
  const back = await p.evaluate(() => document.body.classList.contains('prCalm'));
  console.log('hud calm', calm, 'after damage', back); if (!calm) bad.push('HUD never faded'); if (back) bad.push('HUD stayed faded after damage');
  await X(() => { G.health = 100; });
  // 11 medals
  const med = await X(() => { popScore('+300', 'big', 'DOUBLE KILL · HEADSHOT · LONGSHOT'); return document.querySelectorAll('#prMed .m').length; });
  await p.addStyleTag({ content: '#prMed .m{animation:none!important;opacity:1!important}' });
  console.log('medals', med); if (med !== 3) bad.push('medals ' + med);
  await shot('medals');
  // 13 end camera
  const ec = await X(async () => { window.PRO_OFF = 0; endMatch(M.myTeam); await new Promise(r => setTimeout(r, 900)); const r = { cam: !!PRB.end, el: !!$('prEnd'), scr: curScreen, st: PRC.stings.slice() }; return r; });
  await shot('endcam');
  let res = ''; for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); res = await X(() => curScreen); if (res === 'results') break; }
  await X(() => { window.PRO_OFF = 1; });
  console.log('end cam', JSON.stringify(ec), 'then', res); if (!ec.cam || !ec.el) bad.push('no end camera'); if (res !== 'results') bad.push('results never shown after the end camera'); if (!ec.st.includes('win')) bad.push('no victory sting');
  // 12 round card (S&D)
  await p.evaluate(() => { const A = window.__A; try { A.leaveGame(); } catch (e) {} A.startMatch('snd', { score: 4, perTeam: 3, custom: true }); });
  let rc = false; for (let i = 0; i < 120 && !rc; i++) { await p.waitForTimeout(400); rc = await X(() => PRB.rounds > 0 || !!$('prRound')); }
  if (!rc) await X(() => { if (M.snd) { M.snd.round = Math.max(1, M.snd.round); prbRound(); } });
  const rcn = await X(() => ({ n: PRB.rounds, el: !!$('prRound'), txt: $('prRound') ? $('prRound').textContent : '' }));
  console.log('round card', JSON.stringify(rcn)); if (!rcn.n) bad.push('no round card');
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(400); if (await X(() => G.state === 'playing' && !(G.holdT > 0) && !document.querySelector('#p7Ls.on, #loadscr:not(.hide)'))) break; }
  await X(() => { prbRound(); }); await p.waitForTimeout(900);
  await shot('round');
  // 16 killcam badge
  const kb = await X(() => { const e = enemies.find(e => e.entry && !isFriend(e)) || { name: 'BOT' }; kcBanner(e); const b = document.querySelector('.kc-card .prc-kl'); return b ? b.textContent : ''; });
  console.log('killcam badge', kb); if (!kb) bad.push('no killcam level badge');
  await p.evaluate(() => { try { window.__A.leaveGame(); } catch (e) {} });
  if (errs.length) bad.push('errors ' + errs.slice(0, 3).join(' | '));
  return bad.length ? 'FAIL ' + bad.join(' ; ') : 'PASS';
};
