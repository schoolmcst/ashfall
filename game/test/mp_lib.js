// shared setup for the desktop-app multiplayer tests: N game pages (each in its own browser), real WebRTC between them,
// the local stand-in signalling server (sigserver.js) in place of the public PeerJS one.
const fs = require('fs'), path = require('path');
// Playwright and Chromium live in different places in different containers: take the first that exists
const PW = ['/home/claude/.npm-global/lib/node_modules/playwright', '/opt/node-tools/node_modules/playwright', 'playwright'].find(m => { try { require.resolve(m); return true; } catch (e) { return false; } });
const { chromium } = require(PW);
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=WebRtcHideLocalIpsWithMdns,LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights', '--no-proxy-server'];
const EXE = process.env.CHROME || ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', ...(() => { try { return fs.readdirSync('/opt/pw-browsers').filter(d => /^chromium-\d+$/.test(d)).sort().reverse().map(d => '/opt/pw-browsers/' + d + '/chrome-linux64/chrome'); } catch (e) { return []; } })()].find(f => fs.existsSync(f));
let sigStarted = 0;
// opts.args: extra Chromium flags (fake microphone...), opts.ctx: extra browser-context options (permissions...)
async function mpPages(n, port = 39555, opts = {}) {
  if (sigStarted !== port) { await require('./sigserver.js')(port); sigStarted = port; }
  const html = fs.readFileSync(path.join(__dirname, '..', 'ashfall.html'), 'utf8'), three = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'three.min.js'), 'utf8');
  const initFn = ({ port, INTRO }) => {
    for (const t of ['blur', 'visibilitychange']) { window.addEventListener(t, e => e.stopImmediatePropagation(), true); document.addEventListener(t, e => e.stopImmediatePropagation(), true); }
    const W = window.WebSocket; window.WebSocket = function (u, p) { return new W(String(u).replace('wss://0.peerjs.com:443', 'ws://127.0.0.1:' + port), p); }; window.WebSocket.prototype = W.prototype; Object.assign(window.WebSocket, W);
    const lan = []; window.ASHFALL_APP = { version: '1.0.0', lan: { announce: g => { window.__ann = g; }, games: () => lan } };
    try { localStorage.setItem('ashfall.onb', '1'); localStorage.setItem('ashfall.newmodes', '9.9.9'); } catch (e) {}
    if (!INTRO) { window.BR_SKIPINTRO = 1; window.MD_NOINTRO = 1; window.TZ_OFF = 1; window.FLY_OFF = 1; window.LA_OFF = 1; window.PRO_OFF = 1; window.CD_OFF = 1; window.BC_OFF = 1; window.SLO_OFF = 1; }   // LAST TOKE warm-up and bong intro off unless a test asks (INTRO=1)
  };
  const route = r => { const u = r.request().url(); if (u.includes('three')) return r.fulfill({ body: three, contentType: 'application/javascript' }); if (u.startsWith('http://game.test/') || u.startsWith('http://localhost:39990/')) return r.fulfill({ body: html, contentType: 'text/html' }); if (u.startsWith('ws')) return r.continue(); return r.abort(); };
  const errs = [], pages = [], browsers = [];
  for (let i = 0; i < n; i++) {
    const bb = await chromium.launch({ executablePath: EXE, args: ARGS.concat(opts.args || []) }); browsers.push(bb);
    const ctx = await bb.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opts.ctx || {})); await ctx.addInitScript(initFn, { port, INTRO: !!process.env.INTRO }); await ctx.route('**/*', route);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(i + ' PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::|WebSocket|peerjs|ERR_/.test(m.text())) errs.push(i + ' CONSOLE ' + m.text()); });
    await p.goto('http://localhost:39990/index.html#debug'); pages.push(p);
  }
  for (const p of pages) await p.waitForFunction(() => window.__A && window.__A.G.state === 'menu', null, { timeout: 180000 });
  for (const [i, p] of pages.entries()) await p.evaluate(n => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); const A = window.__A; A.NET.nick = n; A.G.noRender = true; }, 'P' + (i + 1) + ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA'][i]);
  const close = async () => { for (const b of browsers) await b.close().catch(() => {}); };
  return { pages, errs, close, ev: (p, f, a) => p.evaluate(f, a) };
}
// the state of one page, for logging
const mpState = p => p.evaluate(() => { const A = window.__A, N = A.NET, M = A.M; return { st: A.G.state, scr: A.curScreen, mode: M && M.mode, def: M && M.def && M.def.name, online: !!(M && M.online), host: !!(N.room && N.room.host), rem: N.rem ? [...N.rem.values()].filter(r => !r.isBot).map(r => r.entry.name) : [], bots: N.rem ? [...N.rem.values()].filter(r => r.isBot).length : 0, lt: N.priv ? +(N.priv.lt || 0).toFixed(1) : null, started: N.priv ? !!N.priv.started : null, team: M && M.myTeam, map: A.curMap, hold: +(A.G.holdT || 0).toFixed(1), warm: N.hostWarm ? N.hostWarm.left : null }; });
// every page into one online mode through its lobby (as mp_allmodes.js does); returns { H, C } = the host's page and a joiner's page
async function mpJoin(pages, k, opts = {}) {
  const ev = (p, f, a) => p.evaluate(f, a), A = pages[0];
  for (const p of pages) await ev(p, ([k, sq]) => { const X = window.__A; try { X.leaveGame(); } catch (e) {} for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); X.LOBBY.playlist = [k]; X.LOBBY.mode = k; X.showScreen('menu'); X.actions('go-mp'); X.showScreen('menu'); if (k === 'rbr' || /^obr/.test(k)) { X.actions('br-play'); const L = X.BRLOB_GET(); L.net = 'on'; L.sq = sq; L.rk = k === 'rbr'; } X.toLobby(); }, [k, k === 'obr4' ? 4 : k === 'obr2' ? 2 : 1]);
  await A.waitForTimeout(1500);
  for (const [i, p] of pages.entries()) { await ev(p, () => window.__A.actions('lob-start')); await A.waitForTimeout(i ? 9000 : 9000); }
  for (const p of pages) await ev(p, () => { const N = window.__A.NET; if (N.priv) N.priv.lt = 0.5; });
  await A.waitForTimeout(4000);
  for (const p of pages) await ev(p, () => { const X = window.__A; X.G.holdT = Math.min(X.G.holdT, 0.3); if (X.curScreen === 'classpick') try { X.showScreen(null); } catch (e) {} });
  await A.waitForTimeout(opts.settle || 8000);
  let H = null; const C = [];
  for (const p of pages) { if (await ev(p, () => !!(window.__A.NET.room && window.__A.NET.room.host))) H = H || p; else C.push(p); }
  return { H, C: C[0], others: C };
}
// a small pass/fail list: check(name, ok, detail) prints as it goes; done() prints the totals and returns the fail count
function mpChecks() {
  const list = [];
  return { check(name, ok, detail) { list.push([name, !!ok]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? '  ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); return !!ok; },
    done() { const f = list.filter(x => !x[1]).length; console.log(f ? `${f} OF ${list.length} CHECKS FAILED` : `ALL ${list.length} CHECKS PASSED`); return f; } };
}
module.exports = { mpPages, mpState, mpJoin, mpChecks };
