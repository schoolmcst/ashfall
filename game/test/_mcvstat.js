// mapcover.js counts per map (MAPS=a,b), no rendering
module.exports = async p => {
  const ids = process.env.MAPS ? process.env.MAPS.split(',') : await p.evaluate(() => Object.keys(window.GS_EV('MCV_CFG')));
  await p.evaluate(() => { window.__A.G.noRender = true; });
  const res = {};
  for (const id of ids) res[id] = await p.evaluate(id => { window.__A.loadMap(id); return JSON.stringify(window.GS_EV('MCV_STAT')[id]); }, id);
  return res;
};
