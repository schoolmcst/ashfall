// THE BACK ROOM main menu: the list on the TV matches the menu tiles, mouse + controller work, CLASSIC brings the tiles back,
// the room is hidden in a match.
module.exports = async p => { const r = {}; await p.evaluate(() => { window.__A.S.menuStyle = 'room'; }); await p.waitForTimeout(1500); try { await run(p, r); } catch (e) { r.FAIL = String(e).slice(0, 300); } return r; };
const run = async (p, r) => {
  await p.evaluate(() => {
    window.__pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    navigator.getGamepads = () => [{ id: 'fake', index: 0, connected: true, mapping: 'standard', buttons: window.__pad.buttons, axes: window.__pad.axes, timestamp: performance.now() }];
    window.__btn = (i, on) => { window.__pad.buttons[i] = { pressed: on, value: on ? 1 : 0 }; };
    for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); window.__A.showScreen('menu'); });
  const tap = async (i, ms = 1300) => { await p.evaluate(i => window.__btn(i, true), i); await p.waitForTimeout(ms); await p.evaluate(i => window.__btn(i, false), i); await p.waitForTimeout(600); };
  await p.waitForTimeout(5000);
  r.room = await p.evaluate(() => { const M = window.MD_GET(); return { on: M.on, built: M.built, failed: !!M.failed, body: document.body.classList.contains('mdOn'), list: [...document.querySelectorAll('#mdList button')].map(b => b.textContent), tiles: getComputedStyle(document.querySelector('#menu .cod-main')).display, top: getComputedStyle(document.querySelector('#menu .cod-top')).display, news: (document.getElementById('mdNs') || {}).textContent.length, newsShown: getComputedStyle(document.getElementById('mdNews')).display, tv: document.getElementById('mdTv').style.transform.startsWith('matrix3d') }; });
  // the list holds every visible tile
  r.tileCount = await p.evaluate(() => [...document.querySelectorAll('#menu .cod-tile')].filter(t => !t.hidden && t.style.display !== 'none').length);
  // controller: focus the first entry, D-pad down twice, the desc set follows; A on MULTIPLAYER opens the lobby
  await p.evaluate(() => document.querySelector('#mdList button').focus());
  await tap(13);
  r.padFocus = await p.evaluate(() => ({ f: document.activeElement && document.activeElement.textContent, on: (document.querySelector('#mdList button.on') || {}).textContent, desc: document.getElementById('mdDh').textContent }));
  await p.evaluate(() => document.querySelector('#mdList button[data-i="1"]').focus()); await tap(0); await p.waitForTimeout(800);
  r.padA = await p.evaluate(() => window.__A.curScreen);
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(800);
  // controller steps: down from the first entry visits every entry in order, then wraps; up goes back
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => { const b = document.querySelector('#mdList button'); if (!window.MD_GET().on || !b) return false; b.focus(); return document.activeElement === b; })) break; await p.waitForTimeout(500); }
  r.steps = await p.evaluate(() => { const bs = () => [...document.querySelectorAll('#mdList button')], at = () => { const a = document.activeElement; return a && a.closest && a.closest('#mdList') ? a.textContent : '?' + (a && a.tagName); }; const seen = [at()];
    for (let i = 0; i < bs().length; i++) { window.MD_STEP('down'); seen.push(at()); } window.MD_STEP('up'); seen.push(at()); return { seen, list: bs().map(b => b.textContent) }; });
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(800);
  // page 2: every top-bar tab; LOCKER opens the locker; Escape goes back
  await p.evaluate(() => window.MD_PAGE(1)); await p.waitForTimeout(600);
  r.page2 = await p.evaluate(() => [...document.querySelectorAll('#mdList button')].map(b => b.textContent));
  await p.keyboard.press('Escape'); await p.waitForTimeout(500); r.back = await p.evaluate(() => window.MD_GET().page);
  await p.evaluate(() => window.MD_PAGE(1)); await p.waitForTimeout(400);
  await p.evaluate(() => [...document.querySelectorAll('#mdList button')].find(b => b.textContent === 'LOCKER').click()); await p.waitForTimeout(1200);
  r.opened = await p.evaluate(() => window.__A.curScreen); await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(800);
  // CLASSIC
  await p.evaluate(() => { window.__A.S.menuStyle = 'classic'; }); await p.waitForTimeout(1000);
  r.classic = await p.evaluate(() => ({ on: window.MD_GET().on, body: document.body.classList.contains('mdOn'), tiles: getComputedStyle(document.querySelector('#menu .cod-tiles')).display, tv: getComputedStyle(document.getElementById('mdTv')).display }));
  await p.evaluate(() => { window.__A.S.menuStyle = 'room'; }); await p.waitForTimeout(800);
  // in a match the room is hidden (its lights must not cost the game anything)
  await p.evaluate(() => window.__A.startMatch('tdm', { score: 50, time: 8 })); await p.waitForTimeout(3000);
  r.match = await p.evaluate(() => ({ on: window.MD_GET().on, vis: window.MD_GET().g.visible, body: document.body.classList.contains('mdOn'), layers: window.__A.camera.layers.mask }));
  const bad = [];
  if (!r.room.on || !r.room.built || r.room.failed || !r.room.body || !r.room.tv) bad.push('room');
  if (r.room.tiles !== 'none' || r.room.top !== 'none') bad.push('top bar / tiles shown');
  if (!(r.room.news > 50) || r.room.newsShown === 'none') bad.push('news tv');
  if (!r.page2.includes('WEAPONS') || !r.page2.includes('SHOP') || r.back !== 0 || r.opened !== 'locker') bad.push('page 2 ' + JSON.stringify([r.page2, r.back, r.opened]));
  if (r.room.list.filter(l => l !== 'QUIT').join() !== 'CAMPAIGN,MULTIPLAYER,ZOMBIES,LAST TOKE,HOTBOX HORDE,SETTINGS') bad.push('list ' + r.room.list.join('/'));
  if (r.room.list[0] !== 'CAMPAIGN' || r.room.list[1] !== 'MULTIPLAYER') bad.push('order');
  if (!r.padFocus.f || r.padFocus.f === r.room.list[0] || r.padFocus.on !== r.padFocus.f || !r.room.list.includes(r.padFocus.f)) bad.push('pad focus ' + JSON.stringify(r.padFocus));
  if (r.padA !== 'lobby') bad.push('pad A');
  { const L = r.steps.list, want = [...L, L[0], L[L.length - 1]]; if (r.steps.seen.join() !== want.join()) bad.push('pad steps ' + r.steps.seen.join('/')); }
  if (r.classic.on || r.classic.body || r.classic.tiles === 'none' || r.classic.tv !== 'none') bad.push('classic');
  if (r.match.on || r.match.vis || r.match.body || r.match.layers !== 1) bad.push('match');
  if (bad.length) r.SCEN = bad.join(', ');
};
