module.exports = async p => p.evaluate((ids) => window.GS_EV('(' + ((ids) => {
  const out = {};
  for (const id of ids) {

    loadMap('ruins'); 
    // count tall thin boxes in the built map
    loadMap(id);
    const tall = boxes.filter(b => b.bot < 0.05 && b.top - b.bot >= 2.45 && Math.min(b.maxx - b.minx, b.maxz - b.minz) <= 0.7 && Math.max(b.maxx - b.minx, b.maxz - b.minz) >= 4.4).length;
    const t2 = boxes.filter(b => b.bot < 0.05 && b.top - b.bot >= 2.3 && Math.min(b.maxx - b.minx, b.maxz - b.minz) <= 1.0 && Math.max(b.maxx - b.minx, b.maxz - b.minz) >= 3.0).length;
    out[id] = [tall, t2, SW.sel.length, SW.nCalls];
  }
  return out;
}).toString() + ')')(ids), (process.env.IDS || 'stackyard,greenhouse,dustwater,docks_night,metro_night,trimhouse').split(','));
