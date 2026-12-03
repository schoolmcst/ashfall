// TEST APP endless DZ: the live game keeps its normal DZ, the test app is topped to 999,999,999 and saved
module.exports = async p => {
  const w = ms => p.waitForTimeout(ms);
  await w(1500); const a = await p.evaluate(() => window.__A.PROG.dz);
  await p.evaluate(() => { window.SH_TESTDZ = 1; }); await w(1500);
  const b = await p.evaluate(() => ({ dz: window.__A.PROG.dz, saved: JSON.parse(localStorage.getItem('ashfall.prog.v1')).dz }));
  console.log('live game dz ' + a + ' -> test app dz ' + b.dz + ' saved ' + b.saved);
  if (a > 1e8 || b.dz < 9e8 || b.saved < 9e8) throw new Error('testdz wrong');
};
