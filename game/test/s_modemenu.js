// THE MENU BOARD (modemenu.js): game mode + playlist screens, mouse / keys / pad tabs
module.exports = async (p) => {
  const X = (f, a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(a), [f.toString(), a]);
  const out = {}, fails = []; const check = (n, ok, v) => { out[n] = ok ? 'OK' : 'FAIL ' + JSON.stringify(v); if (!ok) fails.push(n); };
  const center = async sel => { const el = await p.$(sel); const b = el && await el.boundingBox(); if (!b) throw new Error("no box " + sel + " " + JSON.stringify(out)); return [b.x + b.width / 2, b.y + b.height / 2]; };
  await X(() => { document.querySelectorAll('.onb-ov').forEach(o => o.remove()); S.pinModes = []; openLobby(); LOBBY.mode = 'otdm'; openModes(); });
  await p.waitForTimeout(300);
  let st = await X(() => ({ scr: curScreen, cat: MM.cat.modes, cats: [...document.querySelectorAll('#modes .mm-cat')].map(b => b.dataset.mmc), vis: [...document.querySelectorAll('#modeGrid [data-mode]')].filter(b => b.style.display !== 'none').map(b => b.dataset.mode), foc: document.activeElement && document.activeElement.dataset.mode }));
  check('opens on the house blend', st.scr === 'modes' && st.cat === 'core' && st.vis.includes('otdm') && !st.vis.includes('oplug') && st.foc === 'otdm', st);
  check('categories online', ['feat', 'core', 'side', 'orig', 'rnk', 'all'].every(c => st.cats.includes(c)) && !st.cats.includes('solo'), st.cats);
  // hover a category with the real mouse
  let [x, y] = await center('#modes [data-mmc="core"]'); await p.mouse.move(x, y); await p.waitForTimeout(200);
  st = await X(() => ({ cat: MM.cat.modes, vis: [...document.querySelectorAll('#modeGrid [data-mode]')].filter(b => b.style.display !== 'none').map(b => b.dataset.mode) }));
  check('hover category', st.cat === 'core' && st.vis.includes('osnd') && st.vis.includes('octf') && !st.vis.includes('okf') && !st.vis.includes('oph') && !st.vis.includes('oplug') && !st.vis.includes('ohbx'), st);
  await p.mouse.move(1100, 600); await X(() => { MM.cat.modes = 'side'; mmRefresh('modes'); });
  await X(() => document.querySelector('#modeGrid [data-mode="okf"]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(150);
  [x, y] = await center('#modeGrid [data-mode="okf"]'); await p.mouse.move(x, y); await p.waitForTimeout(200);
  st = await X(() => ({ hi: MM.hi.modes, h: document.querySelector('#modes .mm-info h3').textContent }));
  check('hover row fills the info', st.hi === 'okf' && st.h === 'KNIFE FIGHT', st);
  // F pins it, PINNED appears
  await p.keyboard.press('KeyF'); await p.waitForTimeout(200);
  st = await X(() => ({ pins: S.pinModes.slice(), cats: [...document.querySelectorAll('#modes .mm-cat')].map(b => b.dataset.mmc) }));
  check('pin with F', st.pins.includes('okf') && st.cats[1] === 'pin', st);
  // Q / E and the pad bumpers cycle categories
  const c0 = await X(() => MM.cat.modes); await p.keyboard.press('KeyE'); const c1 = await X(() => MM.cat.modes);
  await X(() => menuTab(-1)); const c2 = await X(() => MM.cat.modes);
  check('E / bumpers cycle', c1 !== c0 && c2 === c0, [c0, c1, c2]);
  // click a row = pick it, back to the lobby
  await X(() => { MM.cat.modes = 'side'; mmRefresh('modes'); });
  await X(() => document.querySelector('#modeGrid [data-mode="ogun"]').scrollIntoView({ block: 'center' }));
  [x, y] = await center('#modeGrid [data-mode="ogun"]'); await p.mouse.click(x, y); await p.waitForTimeout(300);
  st = await X(() => ({ scr: curScreen, mode: LOBBY.mode, pl0: playlist()[0] }));
  check('click picks', st.scr === 'lobby' && st.mode === 'ogun' && st.pl0 === 'ogun', st);
  // the info button picks too
  await X(() => openModes()); await X(() => { MM.cat.modes = 'feat'; MM.hi.modes = 'ohbx'; mmRefresh('modes'); });
  [x, y] = await center('#modes .mm-go'); await p.mouse.click(x, y); await p.waitForTimeout(300);
  st = await X(() => ({ scr: curScreen, mode: LOBBY.mode }));
  check('info button picks', st.scr === 'lobby' && st.mode === 'ohbx', st);
  // search
  await X(() => openModes()); await p.keyboard.press('Slash'); await p.keyboard.type('heist'); await p.waitForTimeout(200);
  st = await X(() => [...document.querySelectorAll('#modeGrid [data-mode]')].filter(b => b.style.display !== 'none').map(b => b.dataset.mode));
  check('search', st.length === 1 && st[0] === 'oheist', st);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  st = await X(() => ({ scr: curScreen, q: MM.q })); check('escape clears search first', st.scr === 'modes' && st.q === '', st);
  await p.mouse.click(5, 5); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  st = await X(() => curScreen); check('escape backs out', st === 'lobby', st);
  // online: ranked + hot box categories, names without ONLINE
  await X(() => { LOBBY.mode = 'otdm'; openModes(); });
  st = await X(() => ({ cats: [...document.querySelectorAll('#modes .mm-cat')].map(b => b.dataset.mmc), n: document.querySelector('#modeGrid [data-mode="otdm"] b').textContent }));
  check('online categories', st.cats.includes('rnk') && st.cats.includes('feat') && st.n === 'TEAM DEATHMATCH', st);
  await X(() => goBack());
  // playlist: click toggles, category stays, count in the foot
  await X(() => { LOBBY.playlist = ['otdm']; openPlaylist(); MM.cat.playlist = 'feat'; mmRefresh('playlist'); });
  [x, y] = await center('#plGrid [data-pl="ohbx"]'); await p.mouse.click(x, y); await p.waitForTimeout(300);
  st = await X(() => ({ pl: playlist(), cat: MM.cat.playlist, cnt: document.querySelector('#playlist .mm-cnt').textContent, go: document.querySelector('#playlist .mm-go').textContent }));
  check('playlist add', st.pl.includes('ohbx') && st.cat === 'feat' && /2 IN/.test(st.cnt) && /REMOVE/.test(st.go), st);
  [x, y] = await center('#playlist .mm-go'); await p.mouse.click(x, y); await p.waitForTimeout(300);
  st = await X(() => playlist()); check('playlist remove from the info button', !st.includes('ohbx'), st);
  st = await X(() => !!document.querySelector('#plGrid [data-noon]')); check('high noon card kept', st, st);
  // FEATURED holds HOT BOX, HIGH NOON, the mode of the week and the live event; the playlist opens on it
  await X(() => openPlaylist());
  st = await X(() => ({ cat: MM.cat.playlist, vis: [...document.querySelectorAll('#plGrid .mode-card')].filter(b => b.style.display !== 'none').map(b => b.dataset.pl || (b.dataset.noon ? 'noon' : 'f_' + b.dataset.mmf)), ev: !!evActive() }));
  check('featured', st.cat === 'feat' && st.vis.includes('ohbx') && st.vis.includes('noon') && st.vis.includes('f_week') && (st.vis.includes('f_event') === st.ev), st);
  // ORIGINALS: ADD ALL / REMOVE ALL
  await X(() => { LOBBY.playlist = ['otdm']; renderPlaylist(); MM.cat.playlist = 'orig'; mmRefresh('playlist'); });
  st = await X(() => [...document.querySelectorAll('#plGrid [data-pl]')].filter(b => b.style.display !== 'none').map(b => b.dataset.pl));
  check('originals split', st.includes('opp') && st.includes('oplug') && !st.includes('osnd') && !st.includes('otdm'), st);
  [x, y] = await center('#playlist [data-mmbulk="add"]'); await p.mouse.click(x, y); await p.waitForTimeout(300);
  st = await X(() => ({ pl: playlist(), txt: document.querySelector('#playlist .mm-bulk span').textContent }));
  check('add all', ['opp', 'oru', 'oplug', 'oheist', 'ogrow'].every(k => st.pl.includes(k)) && st.pl.includes('otdm'), st);
  [x, y] = await center('#playlist [data-mmbulk="clr"]'); await p.mouse.click(x, y); await p.waitForTimeout(300);
  st = await X(() => playlist()); check('remove all', st.length === 1 && st[0] === 'otdm', st);
  // the week card plays
  st = await X(() => { MM.cat.playlist = 'feat'; mmRefresh('playlist'); const b = document.querySelector('#plGrid [data-mmf="week"]'); MM.hi.playlist = 'f_week'; mmInfo('playlist'); return { go: document.querySelector('#playlist .mm-go').textContent, h: document.querySelector('#playlist .mm-info h3').textContent, f: featNow().name }; });
  check('week card info', st.go === 'PLAY IT NOW' && st.h === st.f, st);
  await X(() => goBack());
  // classic menu style still gets the board (works without the room)
  out.fails = fails; out.all = fails.length ? 'FAIL' : 'ALL OK';
  return out;
};
