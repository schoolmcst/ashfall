// pictures of the 1.2.157 soldier pieces (front + back) in a grid
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp';
  await p.setViewportSize({ width: 1600, height: 900 });
  const urls = await X(p, () => {
    const o = splPose; splPose = function (e) { o.apply(this, arguments); e.group.rotation.y = window.ROTY; };
    const res = [];
    for (const i of [1, 2, 3, 4]) for (const ry of [0.35, Math.PI - 0.5]) { window.ROTY = ry; res.push(splShot({ t: 2, f: 1, h: 1, s: 0, u: -1, w: 0, g: 0, p: 1, a: i, m: i, k: i, v: i }, 'rifleman', 'gg', ARM.kv47, 0.5)); }
    splPose = o; return res;
  });
  await p.evaluate(u => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:999;background:#2a3036;display:grid;grid-template-columns:repeat(8,1fr);align-items:center'; d.innerHTML = u.map(x => `<img src="${x}" style="width:100%">`).join(''); document.body.appendChild(d); }, urls);
  await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, 'sol3_grid.png') });
  return urls.length;
};
