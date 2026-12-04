const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(2000);
  await p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(SKIP|LATER)/.test(b.textContent.trim())) b.click(); const t = document.querySelector('.cod-tile.primary'); t && t.click(); }); await p.waitForTimeout(4000);
  await p.screenshot({ path: '/tmp/claude-0/s/540844927958/scratchpad/sh/lobdbg0.png' });
  const a = await X(p, () => { const e = LR.sq[0], d = new THREE.Vector3(); e.rig.head.getWorldDirection(d); const c = camera.position.clone().sub(e.rig.head.getWorldPosition(new THREE.Vector3())).normalize(); return { dot: d.dot(c), body: e.bodyKey || 'orig', ry: e.group.rotation.y }; });
  await X(p, () => { PROG.look = { b: 2, t: 4, f: 2, h: 0, s: 1, u: 4 }; }); await p.waitForTimeout(3000);
  const b = await X(p, () => { const e = LR.sq[0], d = new THREE.Vector3(); e.rig.head.getWorldDirection(d); const c = camera.position.clone().sub(e.rig.head.getWorldPosition(new THREE.Vector3())).normalize(); return { dot: d.dot(c), body: e.bodyKey, ry: e.group.rotation.y, kids: LR.g.children.length, inG: LR.g.children.includes(e.group) }; });
  await p.screenshot({ path: '/tmp/claude-0/s/540844927958/scratchpad/sh/lobdbg.png' });
  return { a, b };
};
