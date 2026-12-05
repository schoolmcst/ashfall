// pictures of the TV zoom + each mode's load-in: SHOTS=dir WHAT=mp,z,br,hh,camp TIMES=0.5,0.85,1.2,1.7,2.2,2.9,3.1
// then lets it run to the end and checks the screen it landed on.
const path = require('path');
module.exports = async p => { await p.evaluate(() => { window.__A.S.menuStyle = 'room'; });   // 1.2.159: HOME is the default; these test the TV
  const out = process.env.SHOTS || '/tmp'; await p.setViewportSize({ width: 1600, height: 900 });
  const what = (process.env.WHAT || 'mp,z,br,hh,camp').split(','), lab = { mp: 'MULTIPLAYER', z: 'ZOMBIES', br: 'LAST TOKE', hh: 'HOTBOX HORDE', camp: 'CAMPAIGN' };
  const times = (process.env.TIMES || '0.5,0.85,1.2,1.7,2.2,2.9,3.1').split(',').map(Number);
  const skip = () => p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(SKIP|LATER)/.test(b.textContent.trim())) b.click(); });
  const bad = []; await p.waitForTimeout(2000); await skip(); await p.waitForTimeout(800); await skip();
  for (const w of what) {
    await p.evaluate(() => { delete window.TZ_OFF; window.__A.showScreen('menu'); }); await p.waitForTimeout(2500);
    const ok = await p.evaluate(l => { const MD = window.MD_GET(); const i = MD.rows.findIndex(r => r.lab === l); const b = document.querySelector(`#mdList button[data-i="${i}"]`); if (!b) return 'no button'; b.click(); return window.TZ_GET().z ? 'ok' : 'no zoom'; }, lab[w]);
    if (ok !== 'ok') { bad.push(w + ': ' + ok); continue; }
    for (const t of times) {
      await p.evaluate(t => window.TZ_AT(t), t); await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(out, `tz_${w}_${String(t).replace('.', '_')}.png`) });
    }
    await p.evaluate(() => window.TZ_AT(5.3)); await p.evaluate(() => window.TZ_FREE()); await p.waitForTimeout(2500);
    const st = await p.evaluate(() => ({ z: !!window.TZ_GET().z, ov: getComputedStyle(document.getElementById('tzOv')).display, scr: window.__A.curScreen }));
    console.log(w, JSON.stringify(st)); if (st.z || st.ov !== 'none') bad.push(w + ' did not finish ' + JSON.stringify(st));
    if (w !== 'camp' && st.scr !== 'lobby' && !(w === 'br')) bad.push(w + ' landed on ' + st.scr);
    await skip(); await p.waitForTimeout(500);
    if (w !== 'camp') { await p.waitForTimeout(2500); await skip(); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `lob_${w}.png`) }); console.log(w, 'set', await p.evaluate(() => window.LS_GET && window.LS_GET().cur)); }
    const cards = await p.evaluate(() => { const b = document.querySelector('.sq-pick button, #sqPick button'); if (b) b.click(); return !!b; });
    if (cards) await p.waitForTimeout(1000);
  }
  if (bad.length) throw new Error(bad.join('; '));
};
