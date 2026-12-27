// usage: node run.js <scenario.js> [hash]  -- loads ashfall.html in headless chromium with real three r128
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const scen = process.argv[2], hash = process.argv[3] || '#debug';
  const html = fs.readFileSync(process.env.GAME || require('path').join(__dirname, '..', 'ashfall.html'), 'utf8');
  const three = fs.readFileSync(process.env.THREE || require('path').join(__dirname, '..', '..', 'tools', 'three.min.js'), 'utf8');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.setDefaultTimeout(150000);   // this container draws slowly: a screenshot of a live match can take over 30 s
  const errs = [];
  if (!process.env.INTRO) await p.addInitScript(() => { window.BR_SKIPINTRO = 1; window.MD_NOINTRO = 1; if (!window.TZ_ON) window.TZ_OFF = 1; if (!window.FLY_ON) window.FLY_OFF = 1; if (!window.LA_ON) window.LA_OFF = 1; if (!window.PRO_ON) window.PRO_OFF = 1; if (!window.CD_ON) window.CD_OFF = 1; window.BC_OFF = 1; if (!window.SLO_ON) window.SLO_OFF = 1; });   // LAST TOKE warm-up and bong intro off unless INTRO=1
  if (process.env.NSETS) await p.addInitScript(s => { window.NSETS = s; }, process.env.NSETS);
  if (process.env.NOREALTEX) await p.addInitScript(() => { window.NO_REALTEX = 1; });
  if (process.env.NCS) await p.addInitScript(v => { window.NCS = v; }, process.env.NCS);
  if (process.env.NAVT) await p.addInitScript(v => { window.NAVT = JSON.parse(v); }, process.env.NAVT);
  if (process.env.MPDOFF) await p.addInitScript(() => { window.MPD_OFF = 1; });
  if (process.env.MCVOFF) await p.addInitScript(() => { window.MCV_OFF = 1; });
  if (process.env.HQ2OFF) await p.addInitScript(() => { window.HQ2_OFF = 1; });
  if (process.env.HQSOFF) await p.addInitScript(() => { window.HQS_OFF = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); if (m.text().startsWith('T:')) console.log(m.text()); });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.includes('three')) return r.fulfill({ body: three, contentType: 'application/javascript' });
    if (u.startsWith('https://dl.polyhaven.org/') && process.env.PHCACHE) { const f = path.join(process.env.PHCACHE, u.split('/').pop()); if (fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: 'image/jpeg', headers: { 'Access-Control-Allow-Origin': '*' } }); }   // real scans from a local copy
    if (u.startsWith('https://dl.polyhaven.org/') && process.env.NOSCAN) return r.abort();   // pictures without the brick-looking stand-in scans
    if (u.startsWith('https://dl.polyhaven.org/')) { const f = /nor_gl/.test(u) ? 'nor' : /_rough_/.test(u) ? 'rough' : 'diff'; return r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'fx', f + '.jpg')), contentType: 'image/jpeg', headers: { 'Access-Control-Allow-Origin': '*' } }); }
    if (u.startsWith('http://game.test/')) return r.fulfill({ body: html, contentType: 'text/html' });
    return r.abort();
  });
  await p.goto('http://game.test/index.html' + hash);
  { const t0 = Date.now(), lim = +(process.env.BOOTT || 120000); let ok = false;   // a plain poll: page.waitForFunction hangs with some Playwright/Chromium pairs
    while (Date.now() - t0 < lim) { ok = await p.evaluate(() => !!(window.__A && window.__A.G.state === 'menu')).catch(() => false); if (ok) break; await new Promise(r => setTimeout(r, 500)); }
    if (!ok) errs.push('BOOT TIMEOUT'); }
  let res = null;
  try { res = await require(path.resolve(scen))(p); } catch (e) { errs.push('SCEN ' + e.message); }
  const errText = await p.evaluate(() => document.getElementById('err') && document.getElementById('err').textContent);
  if (errText) errs.push('ERRBOX ' + errText);
  console.log(JSON.stringify(res, null, process.env.COMPACT ? 0 : 1));
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'NO ERRORS');
  await b.close();
})();
