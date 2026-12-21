module.exports = async p => {
  await p.evaluate(() => window.__A.startGame());
  await p.waitForTimeout(3000);
  await p.screenshot({ path: '/home/claude/work/test/boot.png', timeout: 120000 });   // the first frames of a match take ~15 s in a slow container
  return await p.evaluate(() => ({ state: window.__A.G.state, fps: 0 }));
};
