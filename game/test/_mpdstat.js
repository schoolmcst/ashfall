// dress counts per map, no rendering (MAPS=a,b)
module.exports = async p => {
  const ids = process.env.MAPS ? process.env.MAPS.split(',') : await p.evaluate(() => window.__A.MAP_ORDER.filter(id => !window.__A.MAPS[id].hidden));
  await p.evaluate(() => { window.__A.G.noRender = true; });
  const res = {};
  for (const id of ids) res[id] = await p.evaluate(id => { const A = window.__A; A.loadMap(id); const s = window.GS_EV('MPD_STAT')[id]; return JSON.stringify(Object.assign({ ms: A.MAP_BUILD_MS, boxes: A.boxes.length }, s)); }, id);
  return res;
};
