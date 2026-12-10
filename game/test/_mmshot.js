// pictures of THE MENU BOARD (game modes + playlist): SHOTS=dir
module.exports = async (p) => {
  const dir = process.env.SHOTS || '/tmp'; const X = (f, a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(a), [f.toString(), a]);
  const shot = async n => { await p.waitForTimeout(700); await p.screenshot({ path: dir + '/' + n + '.png' }); };
  await X(() => { document.querySelectorAll('.onb-ov').forEach(o => o.remove()); openLobby(); LOBBY.mode = 'hbx'; openModes(); });
  await shot('mm_modes');
  await X(() => { LOBBY.mode = 'otdm'; openModes(); });
  await p.mouse.move(400, 330); await p.waitForTimeout(300);
  const cats = await X(() => [...document.querySelectorAll('#modes .mm-cat')].map(b => b.dataset.mmc));
  await shot('mm_online');
  await X(() => { const b = document.querySelector('#modes [data-mmc="orig"]'); b.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); });
  const row = await p.$('#modeGrid [data-mode="oplug"]'); if (row) { const bb = await row.boundingBox(); await p.mouse.move(bb.x + 60, bb.y + 10); }
  await shot('mm_party');
  await X(() => { openPlaylist(); });
  await shot('mm_playlist');
  await X(() => { MM.cat.playlist = 'core'; mmRefresh('playlist'); }); await shot('mm_classics');
  await X(() => { MM.cat.playlist = 'side'; mmRefresh('playlist'); }); await shot('mm_side');
  await p.keyboard.press('Slash'); await p.keyboard.type('chamb'); await shot('mm_search');
  return { cats };
};
