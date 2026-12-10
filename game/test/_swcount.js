// BREAKABLE WALLS: how many patches each multiplayer map gets (no render)
module.exports = async p => p.evaluate(() => window.GS_EV('(' + (() => {
  const out = {};
  for (const id of MAP_ORDER) { const m = MAPS[id]; if (!swMapOk(m)) continue; try { loadMap(id); } catch (e) { out[id] = 'ERR ' + e.message; continue; } out[id] = SW.sel.length + ': ' + SW.sel.map(s => s.x.toFixed(1) + ',' + s.z.toFixed(1)).join(' '); }
  return out;
}).toString() + ')')());
