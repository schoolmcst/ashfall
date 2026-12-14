// plan pictures of mapcover.js's pieces (MAPS=a,b SHOTS=dir): grey = solid at eye height, light = low / floors, green = new
// pieces, blue/orange = spawns, yellow = objectives
const fs = require('fs');
module.exports = async p => {
  const ids = process.env.MAPS ? process.env.MAPS.split(',') : await p.evaluate(() => Object.keys(window.GS_EV('MCV_CFG')));
  const dir = process.env.SHOTS || '/tmp'; fs.mkdirSync(dir, { recursive: true });
  await p.evaluate(() => { window.__A.G.noRender = true; });
  const res = {};
  for (const id of ids) {
    const url = await p.evaluate(id => { window.__A.loadMap(id); return window.GS_EV(`(() => {
      const P = PLAYRECT, k = 9, W = Math.ceil((P[1] - P[0]) * k), H = Math.ceil((P[3] - P[2]) * k), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); g.fillStyle = '#1d2a1d'; g.fillRect(0, 0, W, H);
      const X = x => (x - P[0]) * k, Z = z => (z - P[2]) * k;
      const sb = boxes.slice().sort((a, b) => a.top - b.top);
      for (const b of sb) { if (b.bot > 6) continue; if (b.bot >= 2.6) { g.fillStyle = 'rgba(120,140,255,0.10)'; g.fillRect(X(b.minx), Z(b.minz), (b.maxx - b.minx) * k, (b.maxz - b.minz) * k); continue; } const eye = b.bot < 1.55 && b.top > 1.55; g.fillStyle = eye ? '#9a9a9a' : b.top < 0.45 ? '#34403a' : '#5d6b62'; g.fillRect(X(b.minx), Z(b.minz), Math.max(1, (b.maxx - b.minx) * k), Math.max(1, (b.maxz - b.minz) * k)); }
      const st = MCV_STAT[curMap] || { list: [] };
      for (const [kind, x0, x1, z0, z1] of st.list) { g.strokeStyle = kind === 'canopy' ? 'rgba(255,90,220,0.9)' : kind === 'cover' ? '#7dff9a' : kind === 'wall' ? '#3fd0ff' : '#2bff4a'; g.lineWidth = kind === 'cover' ? 2 : 4; g.strokeRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); }
      const L = MAPS[curMap].layout;
      (L.spawn || []).forEach((s, i) => { g.fillStyle = i ? '#ff8a3a' : '#3a8aff'; g.beginPath(); g.arc(X(s.x), Z(s.z), 14, 0, 7); g.fill(); });
      for (const kk of ['hp', 'flags', 'sites']) for (const s of L[kk] || []) { g.strokeStyle = '#ffe14a'; g.lineWidth = 3; g.beginPath(); g.arc(X(s.x), Z(s.z), 10, 0, 7); g.stroke(); }
      g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.fillText(curMap + '  sight ' + st.before + ' -> ' + st.after + '  halls ' + st.hall + ' rooms ' + st.room + ' walls ' + st.wall + ' cover ' + st.cover + ' canopy ' + st.canopy + ' indoor ' + st.in0 + '->' + st.in1, 12, 34);
      return cv.toDataURL('image/png'); })()`); }, id);
    fs.writeFileSync(dir + '/plan_' + id + '.png', Buffer.from(url.split(',')[1], 'base64'));
    res[id] = await p.evaluate(id => { const s = window.GS_EV('MCV_STAT')[id]; return [s.before, s.after, s.hall, s.room, s.wall, s.cover, s.canopy, s.in0, s.in1].join(' '); }, id);
  }
  return res;
};
