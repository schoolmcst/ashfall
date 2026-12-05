/* ================================================================== LOADING ANIMATIONS (1.2.161)
   Owner: "make loading screen animations for the game when loading into games, make them in depth".
   A full-screen canvas (#laCv) inside #loadscr, between the map picture and the text, draws a scene per mode from the
   map that is really loading (the collision boxes = a top-down plan, PLAYRECT, LAYOUT spawns / zones / sites / flags,
   the terrain heights on the island, the HORDE base, the campaign mission):
     mp   TACTICAL BRIEFING: the plan scans in, radar sweep, your spot + teammates, the enemy spawn, objectives with a
          hopping reticle, compass, scale, typed intel (area, players, wind, time), uplink meter.
     ph   the same briefing in purple, with question marks where the props could be.
     z    OUTBREAK (zombies + survival): flickering red plan, infection spreading in from the edges, blood drips,
          an ECG trace with a heartbeat, ROUND 1.
     br   LAST TOKE: the island shaded from the terrain, place names, THE HOTBOX CLOUD's flight path with the cloud
          drifting along it, the smoke ring closing, 16 PLAYERS / 1 LEFT.
     hh   HOTBOX HORDE: vines grow in from the corners with leaves, the base plan, THE MOTHER PLANT pulsing, the rifts
          with dashed paths crawling toward her.
     camp CASE FILE: VHS (tracking band, timecode, PLAY), a paper file with the plan printed on it, YOU ARE HERE, the
          mission title / place / time typed out, the brief and the task list.
   Every scene powers on like a CRT, has an outro (glitch slices + a bright line) when the screen goes, and sounds made
   with tone/burst. Any key or click skips it offline.
   Timing: matches that had a 5 s loading screen keep it; when the MAP FLY-IN runs (it used to hide the loading screen
   after 0.9 s) the fly-in now starts after the loading screen: FLY.t starts negative and the hold grows by the same.
   Zombies and the campaign had no loading screen: they get one (LA_DZ / LA_DC s) with a hold (nobody can be hurt,
   bots wait) and the first zombies break is pushed back by the same; the campaign card shows after it.
   LA {on, kind, t, D, hold}. window.LA_GET; LA_AT(sec) holds the clock (and the hold) for pictures; tests set LA_OFF.
   ================================================================== */
const LA = { on: false, kind: 'mp', t: 0, t0: 0, D: 5, hold: null, cv: null, plans: {}, out: -1, raf: 0, seed: 1, typed: 0, snd: {}, dom: false, last: 0 };
const LA_DZ = 4.6, LA_DC = 4.4;
const LA_PAL = {
  mp: { a: '#7dff9a', a2: 'rgba(125,255,154,', us: '#4fb4ff', them: '#ff8a3d', ink: 'rgba(160,255,190,', bg: [4, 12, 7] },
  ph: { a: '#e07dff', a2: 'rgba(224,125,255,', us: '#4fb4ff', them: '#ff8a3d', ink: 'rgba(235,180,255,', bg: [10, 5, 14] },
  z: { a: '#ff3b3b', a2: 'rgba(255,59,59,', us: '#7dff9a', them: '#ff3b3b', ink: 'rgba(255,120,110,', bg: [14, 3, 3] },
  br: { a: '#c9a2ff', a2: 'rgba(201,162,255,', us: '#7dff9a', them: '#ff8a3d', ink: 'rgba(220,200,255,', bg: [6, 5, 14] },
  hh: { a: '#b6ff5a', a2: 'rgba(182,255,90,', us: '#7dff9a', them: '#d070ff', ink: 'rgba(200,255,150,', bg: [5, 12, 4] },
  camp: { a: '#ffcf6a', a2: 'rgba(255,207,106,', us: '#e33', them: '#e33', ink: 'rgba(40,30,20,', bg: [10, 9, 8] },
};
function laWanted() { return !window.LA_OFF && !G.noRender && !G.bench && M && M.def; }
function laKind() {
  if (!M) return 'mp';
  if (M.mode === 'zomb' || M.mode === 'zombies' || M.mode === 'surv' || (typeof Z !== 'undefined' && Z.on)) return 'z';
  if (M.br) return 'br'; if (M.hh) return 'hh'; if (M.mode === 'camp') return 'camp'; if (M.ph) return 'ph';
  return 'mp';
}
const laNow = () => performance.now() / 1000;
function laT() { return LA.hold != null ? LA.hold : LA.gt; }   // game time: it moves with the hold
function laRnd(i) { let h = Math.imul((i + 1) ^ (LA.seed * 2654435761), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const laE = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const laOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

/* ---------- start / stop */
function laStart(D) {
  if (!laWanted()) return;
  const el = $('loadscr'); if (!el) return;
  LA.kind = laKind(); LA.D = D; LA.t0 = laNow(); LA.gt = 0; LA.hold = null; LA.out = -1; LA.on = true; LA.seed = (Math.random() * 1e9) | 0; LA.snd = {};
  let cv = $('laCv'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'laCv'; el.insertBefore(cv, el.querySelector('.ls-info')); }
  LA.cv = cv; el.dataset.la = LA.kind; el.classList.add('la'); el.classList.remove('la-gone');
  el.classList.remove('la-in'); void el.offsetWidth; el.classList.add('la-in');
  try { laInfo(); } catch (e) {}
  try { const sp = el.querySelector('#p7Ls .p7g span'); if (sp && LA.kind === 'camp' && CAMP.m && CAMP.m.tasks) sp.textContent = String(CAMP.m.tasks[0]).toLowerCase(); if (sp && LA.kind === 'z') sp.textContent = M.mode === 'surv' ? 'survive the waves for as long as you can' : 'survive the rounds · the doors cost points · the box has the guns'; } catch (e) {}
  if (!LA.raf) LA.raf = requestAnimationFrame(laLoop);
}
function laStop() { LA.on = false; const el = $('loadscr'); if (el) { el.classList.remove('la', 'la-in', 'la-outg'); delete el.dataset.la; } }
function laLoop() {
  LA.raf = 0;
  const el = $('loadscr');
  if (!LA.on || !el || el.classList.contains('hide')) { if (LA.on && el && el.classList.contains('hide')) laStop(); return; }
  try { laDraw(); } catch (e) { reportError(e); laStop(); return; }
  LA.raf = requestAnimationFrame(laLoop);
}

/* ---------- the map plan (cached per map + kind + rect) */
function laRect() {
  if (LA.kind === 'hh' && M.hh && M.hh.org) { const o = M.hh.org, r = 46; return [o.x - r, o.x + r, o.z - r, o.z + r]; }
  const p = PLAYRECT || [-44, 44, -44, 44], w = p[1] - p[0], d = p[3] - p[2], s = Math.max(w, d) * 1.06, cx = (p[0] + p[1]) / 2, cz = (p[2] + p[3]) / 2;
  return [cx - s / 2, cx + s / 2, cz - s / 2, cz + s / 2];
}
function laPlan() {
  const R = laRect(), key = curMap + '|' + LA.kind + '|' + R.map(v => v.toFixed(1)).join(',');
  if (LA.plans[key]) return LA.plans[key];
  const N = 640, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  const sx = N / (R[1] - R[0]), sz = N / (R[3] - R[2]), pal = LA_PAL[LA.kind], camp = LA.kind === 'camp';
  // the ground: terrain heights (hill shading, sea) when the map has them
  if (typeof TERR !== 'undefined' && TERR.on) {
    const n = 200, img = g.createImageData(n, n);
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
      const x = R[0] + (ix + 0.5) / n * (R[1] - R[0]), z = R[2] + (iz + 0.5) / n * (R[3] - R[2]), h = TH(x, z), hx = TH(x + 2, z) - h, hz = TH(x, z + 2) - h;
      const shade = clamp(0.55 - hx * 0.12 - hz * 0.08, 0.15, 1), o = (iz * n + ix) * 4;
      let r, gg, b;
      if (h < -0.4) { const dpt = clamp(-h / 8, 0, 1); r = 10; gg = 26 + 20 * (1 - dpt); b = 48 + 40 * (1 - dpt); }
      else if (LA.kind === 'br') { const k = clamp(h / 30, 0, 1); r = (40 + 70 * k) * shade + 10; gg = (70 + 60 * k) * shade + 8; b = (60 + 110 * k) * shade + 20; }
      else { r = 30 * shade; gg = 60 * shade; b = 40 * shade; }
      img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
    const t = document.createElement('canvas'); t.width = t.height = n; t.getContext('2d').putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(t, 0, 0, N, N);
  }
  // boxes, low first so the tall ones sit on top; brighter = taller
  const list = [];
  for (const b of boxes) {
    if (!b || b.maxx < R[0] || b.minx > R[1] || b.maxz < R[2] || b.minz > R[3]) continue;
    const w = b.maxx - b.minx, d = b.maxz - b.minz; if (w * d < 0.25 || w * d > 9000 || b.rail) continue;
    list.push(b);
  }
  list.sort((a, b) => a.top - b.top);
  const base = typeof TERR !== 'undefined' && TERR.on;
  for (const b of list) {
    const gnd = base ? TH((b.minx + b.maxx) / 2, (b.minz + b.maxz) / 2) : 0, h = clamp((b.top - gnd) / 9, 0, 1);
    const x = (b.minx - R[0]) * sx, y = (b.minz - R[2]) * sz, w = Math.max(1, (b.maxx - b.minx) * sx), d = Math.max(1, (b.maxz - b.minz) * sz);
    if (camp) { g.fillStyle = `rgba(40,32,22,${0.18 + h * 0.5})`; g.fillRect(x, y, w, d); continue; }
    g.fillStyle = pal.a2 + (0.06 + h * 0.3).toFixed(3) + ')'; g.fillRect(x, y, w, d);
    if (w > 3 && d > 3) { g.strokeStyle = pal.a2 + (0.25 + h * 0.55).toFixed(3) + ')'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, d - 1); }
  }
  LA.plans[key] = { c, R };
  return LA.plans[key];
}
// world -> screen inside the plan box
function laMap(B, x, z) { const R = B.R; return [B.x + (x - R[0]) / (R[1] - R[0]) * B.s, B.y + (z - R[2]) / (R[3] - R[2]) * B.s]; }

/* ---------- small drawing helpers */
function laText(g, s, x, y, o = {}) {
  g.font = `${o.w || 600} ${o.px || 13}px ${o.mono ? "'Consolas','Courier New',monospace" : "Bahnschrift,'Arial Narrow',sans-serif"}`;
  g.textAlign = o.al || 'left'; g.textBaseline = o.bl || 'alphabetic'; g.fillStyle = o.c || '#fff';
  if (o.ls) { try { g.letterSpacing = o.ls + 'px'; } catch (e) {} }
  g.fillText(s, x, y); if (o.ls) { try { g.letterSpacing = '0px'; } catch (e) {} }
}
// typed text: shows n characters at time t (cps chars a second from t0), with a block cursor while typing
function laType(s, t, t0, cps = 38) { const n = Math.floor((t - t0) * cps); if (n <= 0) return ''; return n >= s.length ? s : s.slice(0, n) + '█'; }
function laBlip(id, f, d, v, type) { if (LA.snd[id]) return; LA.snd[id] = 1; if (LA.hold != null) return; try { tone(f, d, v, type || 'sine'); } catch (e) {} }
function laNoise(id, d, cut, v) { if (LA.snd[id]) return; LA.snd[id] = 1; if (LA.hold != null) return; try { burst(d, cut, v); } catch (e) {} }
function laPin(g, x, y, col, t, label, o = {}) {
  const p = (t * 1.3) % 1;
  g.strokeStyle = col; g.globalAlpha = (1 - p) * 0.9; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6 + p * 22, 0, TAU); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = col; g.beginPath(); g.arc(x, y, o.r || 5, 0, TAU); g.fill();
  if (label) { g.fillStyle = 'rgba(0,0,0,.55)'; const w = label.length * 7.4 + 12; g.fillRect(x + 10, y - 22, w, 17); g.fillStyle = col; g.fillRect(x + 10, y - 22, 2, 17); laText(g, label, x + 16, y - 9, { px: 11, c: '#fff', ls: 1.5 }); }
}
function laTagBox(g, x, y, s, col, txt) {
  g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(x - s, y - s, s * 2, s * 2);
  g.fillStyle = col; g.globalAlpha = 0.18; g.fillRect(x - s, y - s, s * 2, s * 2); g.globalAlpha = 1;
  laText(g, txt, x, y + 5, { px: 14, w: 800, al: 'center', c: col });
}
function laBrackets(g, x, y, w, h, col, L = 18) {
  g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
  g.moveTo(x, y + L); g.lineTo(x, y); g.lineTo(x + L, y); g.moveTo(x + w - L, y); g.lineTo(x + w, y); g.lineTo(x + w, y + L);
  g.moveTo(x + w, y + h - L); g.lineTo(x + w, y + h); g.lineTo(x + w - L, y + h); g.moveTo(x + L, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h - L); g.stroke();
}

/* ---------- the frame */
function laDraw() {
  const cv = LA.cv, dpr = Math.min(1.5, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const t = laT(), pal = LA_PAL[LA.kind], k = clamp(t / LA.D, 0, 1);
  // the plan box: right side, clear of the class card (bottom-right) and the bar
  const s = Math.max(220, Math.min(W * 0.4, H - H * 0.08 - 300)), B = { x: W - W * 0.05 - s, y: H * 0.08, s };
  const P0 = laPlan(); B.R = P0.R; B.img = P0.c;
  // dark wash so the scene reads over the map picture
  const bg = pal.bg; g.fillStyle = `rgba(${bg[0]},${bg[1]},${bg[2]},${0.35 + 0.25 * laE(t / 0.6)})`; g.fillRect(0, 0, W, H);
  const fn = { mp: laMp, ph: laMp, z: laZ, br: laBr, hh: laHh, camp: laCamp }[LA.kind] || laMp;
  fn(g, W, H, t, k, B, pal);
  // READY stamp near the end
  if (LA.kind !== 'camp' && t > LA.D - 0.9 && LA.out < 0) {
    const u = laOut((t - (LA.D - 0.9)) / 0.25), cx = W * 0.05 + 100, cy = H * 0.27 + 255;
    g.save(); g.translate(cx, cy); g.rotate(-0.08); g.scale(1.6 - 0.6 * u, 1.6 - 0.6 * u); g.globalAlpha = u * 0.92;
    g.strokeStyle = pal.a; g.lineWidth = 3; g.strokeRect(-92, -26, 184, 52);
    laText(g, LA.kind === 'z' ? 'SURVIVE' : LA.kind === 'hh' ? 'DEFEND' : LA.kind === 'br' ? 'DROP IN' : 'READY', 0, 10, { px: 30, w: 800, al: 'center', c: pal.a, ls: 6 }); g.restore();
    laBlip('ready', 140, 0.18, 0.08, 'square');
  }
  laScan(g, W, H, t);
  // power on: a bright line opening into the picture
  if (t < 0.55) {
    const u = laOut(t / 0.55), hh = H * u;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, (H - hh) / 2); g.fillRect(0, (H + hh) / 2, W, (H - hh) / 2);
    g.fillStyle = pal.a; g.globalAlpha = 1 - u; g.fillRect(0, H / 2 - 1.5, W, 3); g.globalAlpha = 1;
    laNoise('on', 0.25, 2400, 0.05);
  }
  // outro: slices slide, a bright line sweeps
  if (LA.out >= 0) {
    const u = clamp((laNow() - LA.out) / 0.45, 0, 1);
    for (let i = 0; i < 9; i++) { const y = laRnd(i + 77) * H, h = 8 + laRnd(i + 91) * 40, dx = (laRnd(i + 13) - 0.5) * 160 * u; try { g.drawImage(cv, 0, y * dpr, W * dpr, h * dpr, dx, y, W, h); } catch (e) {} }
    g.fillStyle = pal.a; g.globalAlpha = (1 - u) * 0.8; g.fillRect(0, H * u - 2, W, 4); g.globalAlpha = 1;
  }
}
// scanlines + a slow rolling band over everything
function laScan(g, W, H, t) {
  g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
  const by = ((t * 0.18) % 1.2 - 0.1) * H, gr = g.createLinearGradient(0, by - 60, 0, by + 60);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.035)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, by - 60, W, 120);
}
// the plan: revealed top to bottom by a scan line between r0 and r1 seconds
function laPlanDraw(g, B, t, pal, r0 = 0.35, r1 = 1.7, a = 1) {
  const u = laE((t - r0) / (r1 - r0)), sy = B.y + B.s * u;
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(B.x - 8, B.y - 8, B.s + 16, B.s + 16);
  // grid
  g.strokeStyle = pal.a2 + '.08)'; g.lineWidth = 1; g.beginPath();
  for (let i = 0; i <= 16; i++) { const p = B.s * i / 16; g.moveTo(B.x + p, B.y); g.lineTo(B.x + p, B.y + B.s); g.moveTo(B.x, B.y + p); g.lineTo(B.x + B.s, B.y + p); }
  g.stroke();
  if (u > 0) {
    g.save(); g.beginPath(); g.rect(B.x, B.y, B.s, sy - B.y); g.clip(); g.globalAlpha = a; g.drawImage(B.img, B.x, B.y, B.s, B.s); g.restore();
    if (u < 1) { const gr = g.createLinearGradient(0, sy - 30, 0, sy); gr.addColorStop(0, pal.a2 + '0)'); gr.addColorStop(1, pal.a2 + '.35)'); g.fillStyle = gr; g.fillRect(B.x, sy - 30, B.s, 30);
      g.fillStyle = pal.a; g.fillRect(B.x - 6, sy - 1, B.s + 12, 2); laBlip('scan', 880, 0.08, 0.03, 'triangle'); }
  }
  laBrackets(g, B.x - 8, B.y - 8, B.s + 16, B.s + 16, pal.a);
  // edge ticks with coordinates
  const R = B.R; g.fillStyle = pal.a2 + '.55)';
  for (let i = 0; i <= 8; i++) { const p = B.s * i / 8; g.fillRect(B.x + p, B.y + B.s + 9, 1, 5); g.fillRect(B.x - 14, B.y + p, 5, 1);
    if (i % 2 === 0) { laText(g, String(Math.round(R[0] + (R[1] - R[0]) * i / 8)), B.x + p, B.y + B.s + 26, { px: 9, al: 'center', c: pal.a2 + '.6)', mono: 1 }); } }
  return u;
}
function laSweep(g, B, t, pal, speed = 1.3) {
  const cx = B.x + B.s / 2, cy = B.y + B.s / 2, r = B.s * 0.72, a = t * speed;
  g.save(); g.beginPath(); g.rect(B.x, B.y, B.s, B.s); g.clip();
  for (let i = 0; i < 14; i++) { const a0 = a - i * 0.05; g.fillStyle = pal.a2 + (0.11 * (1 - i / 14)).toFixed(3) + ')'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0 - 0.05, a0); g.closePath(); g.fill(); }
  g.strokeStyle = pal.a2 + '.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke();
  g.strokeStyle = pal.a2 + '.12)'; for (const f of [0.25, 0.5, 0.75]) { g.beginPath(); g.arc(cx, cy, B.s * f * 0.71, 0, TAU); g.stroke(); }
  g.restore();
  return a;
}
function laCompass(g, B, pal) {
  const x = B.x + B.s - 26, y = B.y + 30;
  g.strokeStyle = pal.a2 + '.7)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.stroke();
  g.fillStyle = pal.a; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 5, y + 3); g.lineTo(x - 5, y + 3); g.closePath(); g.fill();
  laText(g, 'N', x, y - 19, { px: 11, al: 'center', c: pal.a, w: 800 });
  // scale bar: 10 m
  const m10 = 10 / (B.R[1] - B.R[0]) * B.s, sx = B.x + 14, sy = B.y + B.s - 16;
  g.fillStyle = pal.a; g.fillRect(sx, sy, m10, 2); g.fillRect(sx, sy - 5, 2, 7); g.fillRect(sx + m10 - 2, sy - 5, 2, 7);
  laText(g, (B.R[1] - B.R[0] > 200 ? '' : '10 M'), sx + m10 + 8, sy + 4, { px: 10, c: pal.a, mono: 1 });
}
// the typed column on the left
function laIntel(g, lines, x, y, t, t0, pal, o = {}) {
  let tt = t0;
  for (let i = 0; i < lines.length; i++) {
    const s = lines[i]; if (!s) { tt += 0.1; continue; } const v = laType(s, t, tt, o.cps || 72); tt += s.length / (o.cps || 72) + 0.06;
    if (!v) break;
    if (v === s) laBlip('ln' + i, 1300 + i * 40, 0.025, 0.02, 'square');
    laText(g, v, x, y + i * (o.lh || 19), { px: o.px || 13, c: i === 0 ? pal.a : o.c || 'rgba(230,242,234,.85)', mono: 1, w: i === 0 ? 800 : 500 });
  }
}
function laClock() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function laInfo() {
  const m = MAPS[curMap] || {}, R = laRect(); LA.info = { name: (m.name || curMap || '').toUpperCase(), place: (m.place || '').toUpperCase(), area: Math.round(R[1] - R[0]) };
  const n = M.entries ? M.entries.length : 0; LA.info.n = n;
  LA.info.mine = M.def && M.def.teams ? M.entries.filter(e => e.team === M.myTeam).length : 1;
  LA.info.wind = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(laRnd(3) * 8) | 0] + ' ' + (3 + ((laRnd(4) * 18) | 0)) + ' KM/H';
}

/* ---------- MULTIPLAYER (and PROP HUNT): the tactical briefing */
function laMp(g, W, H, t, k, B, pal) {
  laPlanDraw(g, B, t, pal);
  const a = laSweep(g, B, t, pal); laCompass(g, B, pal);
  const I = LA.info, def = M.def || {}, ph = LA.kind === 'ph';
  // objectives: every zone of the mode, the live one brighter; a reticle hops between them
  const objs = [];
  try {
    if (M.mode === 'hp' || M.mode === 'koth') (LAYOUT.hp || []).forEach((p, i) => objs.push({ x: p.x, z: p.z, n: 'P' + (i + 1), on: M.hp ? M.hp.idx === i : i === 0 }));
    else if (M.mode === 'snd') (LAYOUT.sites || []).forEach(p => objs.push({ x: p.x, z: p.z, n: p.n || 'A', on: 1 }));
    else if (M.mode === 'ctf') (LAYOUT.flags || []).forEach((p, i) => objs.push({ x: p.x, z: p.z, n: i === M.myTeam ? 'OUR FLAG' : 'THEIR FLAG', on: 1, col: i === M.myTeam ? pal.us : pal.them }));
    else for (const mk of (typeof markerList === 'function' ? markerList() : [])) if (mk && mk.t && mk.t.length <= 3 && mk.t !== 'LOOT' && !mk.ping) objs.push({ x: mk.x, z: mk.z, n: mk.t, on: 1 });
  } catch (e) {}
  const tm = 1.4;
  if (t > tm) {
    // the enemy spawn: a hatched zone
    if (def.teams && LAYOUT.spawn && LAYOUT.spawn[1 - M.myTeam]) {
      const sp = LAYOUT.spawn[1 - M.myTeam], [x, y] = laMap(B, sp.x, sp.z), r = B.s * 0.09 * laOut((t - tm) / 0.4);
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.strokeStyle = pal.them; g.globalAlpha = 0.45; g.lineWidth = 2;
      for (let i = -12; i < 12; i++) { g.beginPath(); g.moveTo(x + i * 8 - r, y - r); g.lineTo(x + i * 8 + r, y + r); g.stroke(); } g.restore();
      g.strokeStyle = pal.them; g.lineWidth = 2; g.setLineDash([6, 5]); g.lineDashOffset = -t * 20; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.setLineDash([]);
      if (t > tm + 0.4) laText(g, 'HOSTILE SPAWN', x, y - r - 8, { px: 11, al: 'center', c: pal.them, ls: 2, w: 800 });
      laBlip('hs', 300, 0.12, 0.05, 'sawtooth');
    }
    // the other players: teammates as blue dots, enemies only as blips the sweep lights up (FFA: everyone)
    let i = 0;
    for (const e of (typeof enemies !== 'undefined' ? enemies : [])) {
      if (!e || !e.entry || e.dead) continue; const mate = def.teams && (e.team !== undefined ? e.team : e.entry.team) === M.myTeam; i++;
      if (!e.group) continue; const [x, y] = laMap(B, e.group.position.x, e.group.position.z); if (!isFinite(x)) continue;
      if (mate) { if (t > tm + 0.15 + i * 0.06) { g.fillStyle = pal.us; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } continue; }
      const ang = Math.atan2(y - (B.y + B.s / 2), x - (B.x + B.s / 2)), d = ((a - ang) % TAU + TAU) % TAU;
      if (d < 1.6 && !ph) { g.fillStyle = pal.them; g.globalAlpha = 1 - d / 1.6; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); g.globalAlpha = 1; }
    }
    // prop hunt: question marks where props could be
    if (ph) for (let j = 0; j < 14; j++) { const x = B.x + B.s * (0.1 + laRnd(j + 200) * 0.8), y = B.y + B.s * (0.1 + laRnd(j + 300) * 0.8), u = clamp((t - tm - j * 0.08) / 0.3, 0, 1);
      if (u > 0) { g.globalAlpha = u * (0.5 + 0.5 * Math.sin(t * 4 + j)); laText(g, '?', x, y, { px: 18, w: 800, al: 'center', c: pal.a }); g.globalAlpha = 1; } }
    // you
    const [px, py] = laMap(B, P.x, P.z);
    if (t > tm + 0.25) { laPin(g, px, py, pal.us, t, 'YOU'); g.save(); g.translate(px, py); g.rotate(-P.yaw + Math.PI); g.fillStyle = pal.us; g.globalAlpha = 0.35;
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 34, Math.PI / 2 - 0.45, Math.PI / 2 + 0.45); g.closePath(); g.fill(); g.restore(); laBlip('you', 660, 0.1, 0.05); }
  }
  // objective boxes and the hopping reticle
  objs.forEach((o, i) => { const tt = 2.1 + i * 0.18; if (t < tt) return; const [x, y] = laMap(B, o.x, o.z), u = laOut((t - tt) / 0.25);
    g.globalAlpha = o.on ? u : u * 0.45; laTagBox(g, x, y, 11 + (1 - u) * 14, o.col || pal.a, o.n.length > 3 ? '' : o.n); g.globalAlpha = 1;
    if (o.n.length > 3) laText(g, o.n, x, y - 18, { px: 11, al: 'center', c: o.col || pal.a, ls: 1.5, w: 800 }); laBlip('ob' + i, 990 + i * 60, 0.06, 0.04, 'triangle'); });
  if (objs.length && t > 2.4) {
    const n = objs.length, f = (t - 2.4) / 0.9, i0 = Math.floor(f) % n, i1 = (i0 + 1) % n, u = laE((f % 1) * 1.6);
    const [x0, y0] = laMap(B, objs[i0].x, objs[i0].z), [x1, y1] = laMap(B, objs[i1].x, objs[i1].z), x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; laBrackets(g, x - 20, y - 20, 40, 40, 'rgba(255,255,255,.85)', 9);
    g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x - 22, y); g.moveTo(x + 22, y); g.lineTo(x + 30, y); g.moveTo(x, y - 30); g.lineTo(x, y - 22); g.moveTo(x, y + 22); g.lineTo(x, y + 30); g.stroke();
    laText(g, `${Math.round(objs[i0].x)} / ${Math.round(objs[i0].z)}`, x + 26, y + 26, { px: 10, c: 'rgba(255,255,255,.8)', mono: 1 });
  }
  // the briefing column
  const teams = def.teams ? `SQUAD ${I.mine} · HOSTILES ${I.n - I.mine}` : `PLAYERS ${I.n} · EVERYONE IS A TARGET`;
  const lines = ph ? ['// PROP HUNT BRIEFING', `AREA ........ ${I.name}`, `SIZE ........ ${I.area} X ${I.area} M`, `TEAMS ....... ${teams}`, `PROPS ....... UNKNOWN`, `STATUS ...... ANYTHING COULD BE ONE`]
    : ['// TACTICAL BRIEFING', `AREA ........ ${I.name}`, `GRID ........ ${I.area} X ${I.area} M`, `FORCES ...... ${teams}`, `WIND ........ ${I.wind}`, `LOCAL TIME .. ${laClock()}`, `UPLINK ...... ${t > 3.2 ? 'SECURE' : 'ESTABLISHING'}`];
  laIntel(g, lines, W * 0.05, H * 0.27, t, 0.7, pal);
  laUplink(g, W * 0.05, H * 0.27 + lines.length * 19 + 16, t, k, pal);
}
// signal bars + a scrolling hex line under the briefing
function laUplink(g, x, y, t, k, pal) {
  if (t < 1) return;
  for (let i = 0; i < 12; i++) { const on = i < Math.round(k * 12) ; g.fillStyle = on ? pal.a : 'rgba(255,255,255,.12)'; g.fillRect(x + i * 9, y + 14 - i, 6, 4 + i); }
  let hex = ''; for (let i = 0; i < 28; i++) hex += '0123456789ABCDEF'[(laRnd(i + Math.floor(t * 12) * 31) * 16) | 0];
  laText(g, hex.replace(/(.{4})/g, '$1 '), x + 120, y + 14, { px: 11, c: pal.a2 + '.55)', mono: 1 });
}

/* ---------- ZOMBIES / SURVIVAL: OUTBREAK */
function laZ(g, W, H, t, k, B, pal) {
  // flicker like a failing tube
  const fl = (Math.sin(t * 37) > 0.93 || (t % 1.7) < 0.05) ? 0.45 : 1;
  g.globalAlpha = fl; laPlanDraw(g, B, t, pal, 0.3, 1.5); g.globalAlpha = 1;
  // infection spreading in from points round the edge, toward the middle
  g.save(); g.beginPath(); g.rect(B.x, B.y, B.s, B.s); g.clip(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = laRnd(i + 400) * TAU, ex = B.x + B.s / 2 + Math.cos(a) * B.s * 0.46, ey = B.y + B.s / 2 + Math.sin(a) * B.s * 0.46, u = laOut((t - 0.9 - i * 0.12) / 3.2);
    if (u <= 0) continue;
    for (let j = 0; j < 5; j++) { const r = B.s * (0.05 + 0.12 * u) * (1 - j * 0.15), ox = Math.cos(a + Math.PI + (laRnd(i * 7 + j) - 0.5) * 1.8) * r * j * 0.5, oy = Math.sin(a + Math.PI + (laRnd(i * 9 + j) - 0.5) * 1.8) * r * j * 0.5;
      const gr = g.createRadialGradient(ex + ox, ey + oy, 0, ex + ox, ey + oy, r); gr.addColorStop(0, 'rgba(255,30,20,.13)'); gr.addColorStop(1, 'rgba(255,30,20,0)'); g.fillStyle = gr; g.fillRect(ex + ox - r, ey + oy - r, r * 2, r * 2); }
    if (u > 0.05) { g.globalCompositeOperation = 'source-over'; g.fillStyle = pal.a; g.fillRect(ex - 2, ey - 2, 4, 4); g.globalCompositeOperation = 'lighter'; }
  }
  g.restore();
  // you, in green: the last clean spot
  const [px, py] = laMap(B, P.x, P.z); if (t > 1.3) { laPin(g, px, py, pal.us, t, 'YOU'); laBlip('you', 520, 0.12, 0.05); }
  // blood drips from the top edge
  for (let i = 0; i < 26; i++) {
    const x = laRnd(i + 600) * (B.x - 30), sp = 0.35 + laRnd(i + 700) * 0.8, len = clamp((t - laRnd(i + 800) * 1.6) * sp, 0, 1) * (40 + laRnd(i + 900) * 180), w = 3 + laRnd(i + 1000) * 7;
    if (len <= 0) continue;
    const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(90,0,0,.95)'); gr.addColorStop(1, 'rgba(150,0,0,.85)');
    g.fillStyle = gr; g.fillRect(x - w / 2, 0, w, len); g.beginPath(); g.arc(x, len, w * 0.75, 0, TAU); g.fill();
  }
  // the heartbeat: an ECG trace under the plan
  const ex = B.x, ey = B.y + B.s + 52, ew = B.s, beat = 0.95;
  g.strokeStyle = pal.a; g.lineWidth = 2; g.shadowColor = pal.a; g.shadowBlur = 8; g.beginPath();
  for (let i = 0; i <= ew; i += 2) { const tt = t - (ew - i) / ew * 2.4, ph = ((tt % beat) + beat) % beat; let v = 0;
    if (ph < 0.05) v = -ph / 0.05 * 6; else if (ph < 0.09) v = -6 + (ph - 0.05) / 0.04 * 34; else if (ph < 0.13) v = 28 - (ph - 0.09) / 0.04 * 40; else if (ph < 0.17) v = -12 + (ph - 0.13) / 0.04 * 12; else if (ph > 0.3 && ph < 0.42) v = -Math.sin((ph - 0.3) / 0.12 * Math.PI) * 7;
    if (tt < 0) v = 0; const y = ey - v; if (i === 0) g.moveTo(ex + i, y); else g.lineTo(ex + i, y); }
  g.stroke(); g.shadowBlur = 0;
  const bpm = 92 + Math.round(k * 40); laText(g, bpm + ' BPM', ex + ew, ey - 18, { px: 13, w: 800, al: 'right', c: pal.a, mono: 1 });
  if (Math.floor(t / beat) !== LA.beat) { LA.beat = Math.floor(t / beat); if (LA.hold == null && t > 0.6) { try { tone(55, 0.12, 0.08, 'sine'); setTimeout(() => tone(48, 0.14, 0.06, 'sine'), 170); } catch (e) {} } }
  const I = LA.info, surv = M.mode === 'surv';
  laIntel(g, ['// OUTBREAK', `ZONE ........ ${I.name}`, `STATUS ...... QUARANTINE FAILED`, `INFECTED .... ${surv ? 'EVERY WAVE MORE' : 'UNCOUNTED'}`, `SURVIVORS ... ${typeof ZC !== 'undefined' && ZC.on ? 'YOUR CREW' : 'YOU'}`, `ADVICE ...... DO NOT GET BITTEN`], W * 0.05, H * 0.27, t, 0.7, pal);
  // ROUND 1 in big letters, shaking a little
  if (t > 2.2) { const u = laOut((t - 2.2) / 0.4), j = (laRnd(Math.floor(t * 20)) - 0.5) * 3;
    g.globalAlpha = u; laText(g, surv ? 'WAVE 1' : 'ROUND 1', W * 0.05 + j, H * 0.27 + 160 + j, { px: 46, w: 900, c: pal.a, ls: 6 }); g.globalAlpha = 1; laNoise('r1', 0.4, 300, 0.08); }
  // red vignette pulse with the beat
  const pul = Math.max(0, 1 - ((t % beat) / 0.3)), vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.9);
  vg.addColorStop(0, 'rgba(120,0,0,0)'); vg.addColorStop(1, `rgba(120,0,0,${0.25 + 0.2 * pul})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}

/* ---------- LAST TOKE: the island, the flight path, the ring */
function laBr(g, W, H, t, k, B, pal) {
  laPlanDraw(g, B, t, pal, 0.3, 1.6);
  laCompass(g, B, pal);
  const R = B.R, cx = (R[0] + R[1]) / 2, cz = (R[2] + R[3]) / 2, half = (R[1] - R[0]) / 2;
  // place names
  if (typeof STASH_POIS !== 'undefined' && curMap === 'stashisle') STASH_POIS.forEach((p, i) => { const tt = 1.5 + i * 0.07; if (t < tt) return;
    const [x, y] = laMap(B, p.x, p.z); g.globalAlpha = laOut((t - tt) / 0.3); g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, 4, 4);
    laText(g, p.name, x, y - 7, { px: 10, al: 'center', c: 'rgba(255,255,255,.9)', ls: 1.5, w: 800 }); g.globalAlpha = 1; });
  // THE HOTBOX CLOUD's path across the island
  const ang = laRnd(11) * TAU, ax = cx + Math.cos(ang) * half * 1.05, az = cz + Math.sin(ang) * half * 1.05, bx = cx - Math.cos(ang) * half * 1.05, bz = cz - Math.sin(ang) * half * 1.05;
  const [x0, y0] = laMap(B, ax, az), [x1, y1] = laMap(B, bx, bz), pu = laE((t - 1.2) / 0.8);
  if (pu > 0) {
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.setLineDash([10, 7]); g.lineDashOffset = -t * 30; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * pu, y0 + (y1 - y0) * pu); g.stroke(); g.setLineDash([]);
    // the cloud drifting along it, puffing
    const cu = clamp((t - 1.6) / (LA.D - 1.6), 0, 1), qx = x0 + (x1 - x0) * cu, qy = y0 + (y1 - y0) * cu;
    if (t > 1.6) { for (let i = 0; i < 7; i++) { const o = laRnd(i + 50) * TAU, r = 9 + laRnd(i + 60) * 8; g.fillStyle = `rgba(230,220,255,${0.55 - i * 0.05})`; g.beginPath(); g.arc(qx + Math.cos(o + t) * 10, qy + Math.sin(o + t) * 6, r, 0, TAU); g.fill(); }
      laText(g, 'THE HOTBOX CLOUD', qx, qy - 26, { px: 11, al: 'center', c: '#fff', ls: 2, w: 800 }); laBlip('cloud', 220, 0.4, 0.05, 'sine'); }
  }
  // the smoke ring: a big one closing to the first circle, the next one dashed
  const zc = { x: cx + (laRnd(21) - 0.5) * half * 0.6, z: cz + (laRnd(22) - 0.5) * half * 0.6 }, ru = laE((t - 2.0) / 1.6);
  if (ru > 0) {
    const [zx, zy] = laMap(B, zc.x, zc.z), r1 = B.s * (0.78 - 0.38 * ru), [ox, oy] = laMap(B, cx + (zc.x - cx) * (1 - ru), cz + (zc.z - cz) * (1 - ru));
    g.save(); g.beginPath(); g.rect(B.x, B.y, B.s, B.s); g.arc(ox, oy, r1, 0, TAU, true); g.clip(); g.fillStyle = 'rgba(150,70,210,.22)'; g.fillRect(B.x, B.y, B.s, B.s); g.restore();
    g.strokeStyle = pal.a; g.lineWidth = 3; g.beginPath(); g.arc(ox, oy, r1, 0, TAU); g.stroke();
    if (ru > 0.6) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.setLineDash([6, 6]); g.beginPath(); g.arc(zx, zy, B.s * 0.2, 0, TAU); g.stroke(); g.setLineDash([]); laText(g, 'NEXT', zx, zy - B.s * 0.2 - 6, { px: 10, al: 'center', c: '#fff', ls: 2 }); }
  }
  // drop markers: bodies falling out of the cloud as it passes
  const I = LA.info, n = Math.max(2, I.n || 16);
  for (let i = 0; i < n; i++) { const tt = 1.9 + i * (LA.D - 2.6) / n; if (t < tt) continue; const f = laRnd(i + 1500), cu = clamp((tt - 1.6) / (LA.D - 1.6), 0, 1);
    const qx = x0 + (x1 - x0) * cu, qy = y0 + (y1 - y0) * cu, dx = qx + (laRnd(i + 1600) - 0.5) * B.s * 0.35, dy = qy + (laRnd(i + 1700) - 0.5) * B.s * 0.35, u = laOut((t - tt) / 0.5);
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx + (dx - qx) * u, qy + (dy - qy) * u); g.stroke();
    g.fillStyle = i === 0 ? pal.us : f < 0.5 ? pal.them : '#ffd24a'; g.beginPath(); g.arc(qx + (dx - qx) * u, qy + (dy - qy) * u, i === 0 ? 5 : 3, 0, TAU); g.fill();
    if (i === 0 && u >= 1) laText(g, 'YOU', dx + 8, dy + 4, { px: 11, c: pal.us, w: 800, ls: 1.5 }); }
  const alive = Math.max(1, n - Math.floor(clamp((t - 2) / (LA.D - 2), 0, 1) * 0));
  laIntel(g, ['// LAST TOKE', `ISLAND ...... ${I.name}`, `SIZE ........ ${I.area} X ${I.area} M`, `PLAYERS ..... ${alive}${M.squad > 1 ? ' · ' + (M.squad === 2 ? 'DUOS' : 'SQUADS') : ''}`, `THE SMOKE ... CLOSING`, `WINNERS ..... ${M.squad > 1 ? '1 SQUAD' : '1'}`], W * 0.05, H * 0.27, t, 0.7, pal);
  // the big count
  if (t > 2.4) { const u = laOut((t - 2.4) / 0.4); g.globalAlpha = u; laText(g, `${n}`, W * 0.05, H * 0.27 + 190, { px: 64, w: 900, c: '#fff' }); laText(g, 'IN · 1 OUT', W * 0.05 + (String(n).length * 36) + 12, H * 0.27 + 190, { px: 22, w: 800, c: pal.a, ls: 3 }); g.globalAlpha = 1; }
}

/* ---------- HOTBOX HORDE: the base, the mother plant, the rifts, vines */
function laHh(g, W, H, t, k, B, pal) {
  laPlanDraw(g, B, t, pal, 0.3, 1.5);
  const Hh = M.hh || {}, pl = Hh.plant || (Hh.props && Hh.props.find && Hh.props.find(o => o.k === 'plant')) || Hh.org || { x: 0, z: 0 };
  const [px, py] = laMap(B, pl.x, pl.z);
  // rifts with dashed paths crawling in
  (Hh.rifts || []).forEach((r, i) => { const tt = 1.6 + i * 0.2; if (t < tt) return; const [rx, ry] = laMap(B, r.x, r.z), u = laE((t - tt) / 1.2);
    const cx = clamp(rx, B.x + 8, B.x + B.s - 8), cy = clamp(ry, B.y + 8, B.y + B.s - 8);
    g.strokeStyle = pal.them; g.lineWidth = 2; g.setLineDash([5, 6]); g.lineDashOffset = t * 25; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (px - cx) * u * 0.85, cy + (py - cy) * u * 0.85); g.stroke(); g.setLineDash([]);
    for (let j = 0; j < 3; j++) { g.strokeStyle = pal.them; g.globalAlpha = 0.8 - j * 0.22; g.beginPath(); g.arc(cx, cy, 6 + j * 5 + Math.sin(t * 5 + j) * 2, t * 3 + j, t * 3 + j + 4.2); g.stroke(); } g.globalAlpha = 1;
    laText(g, 'RIFT', cx, cy - 22, { px: 11, al: 'center', c: pal.them, w: 800, ls: 2 }); laBlip('rf' + i, 180 - i * 20, 0.3, 0.05, 'sawtooth'); });
  // THE MOTHER PLANT: a glowing leaf, beating slowly
  if (t > 1.2) { const u = laOut((t - 1.2) / 0.5), pu = 1 + Math.sin(t * 3) * 0.06, gr = g.createRadialGradient(px, py, 0, px, py, 60 * u);
    gr.addColorStop(0, pal.a2 + '.45)'); gr.addColorStop(1, pal.a2 + '0)'); g.fillStyle = gr; g.fillRect(px - 60, py - 60, 120, 120);
    g.save(); g.translate(px, py); g.scale(u * pu, u * pu); laLeaf(g, 0, 6, 26, -Math.PI / 2, pal.a); g.restore();
    laText(g, 'THE MOTHER PLANT', px, py + 34, { px: 11, al: 'center', c: pal.a, w: 800, ls: 2 }); laBlip('mp', 392, 0.2, 0.05); }
  // you
  if (t > 1.4) { const [yx, yy] = laMap(B, P.x, P.z); laPin(g, yx, yy, '#4fb4ff', t, 'YOU'); }
  // vines growing in from the four corners over the whole screen
  laVines(g, B, t, pal);
  const I = LA.info, mi = Hh.mi >= 0 && typeof HH_MISSIONS !== 'undefined' ? HH_MISSIONS[Hh.mi] : null;
  laIntel(g, ['// HOTBOX HORDE', `GROUND ...... ${Hh.base ? 'YOUR BASE' : I.name}`, `JOB ......... ${Hh.base ? 'GROW · SELL · BUILD' : String(Hh.kind || 'defend').toUpperCase()}`, `CREW ........ ${(M.entries || []).length || 4}`, `RIFTS ....... ${(Hh.rifts || []).length || 3}`, `WAVES ....... ${Hh.waves || 5}`].concat(mi && mi.name ? [`MISSION ..... ${String(mi.name).toUpperCase()}`] : []), W * 0.05, H * 0.27, t, 0.7, pal);
}
function laLeaf(g, x, y, s, rot, col) {   // a fan leaf with 7 fingers
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col;
  for (let i = -3; i <= 3; i++) { const a = i * 0.36, L = s * (1 - Math.abs(i) * 0.18); g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -L * 0.16, L, 0); g.quadraticCurveTo(L * 0.5, L * 0.16, 0, 0); g.fill(); g.restore(); }
  g.restore();
}
function laVines(g, B, t, pal) {   // they climb along the plan's frame from its corners
  const x0 = B.x - 8, y0 = B.y - 8, x1 = B.x + B.s + 8, y1 = B.y + B.s + 8, corners = [[x0, y1, -Math.PI / 2], [x1, y0, Math.PI], [x0, y0, 0], [x1, y1, -Math.PI / 2], [x0, y1, 0], [x1, y0, Math.PI / 2]];
  corners.forEach((c, ci) => {
    for (let b = 0; b < 3; b++) {
      if (b > 1) continue; const seed = ci * 10 + b, L = 120 + laRnd(seed + 2000) * B.s * 0.45, grow = laOut((t - 0.3 - b * 0.25) / 2.6) * L; if (grow <= 0) continue;
      let x = c[0], y = c[1], a = c[2] + (laRnd(seed + 2100) - 0.5) * 0.35;
      g.strokeStyle = 'rgba(40,90,30,.95)'; g.lineWidth = 6 - b; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y);
      const pts = [];
      for (let d = 0; d < grow; d += 6) { a += Math.sin(d * 0.05 + seed) * 0.05; x += Math.cos(a) * 6; y += Math.sin(a) * 6; g.lineTo(x, y); if (d % 42 < 6 && d > 20) pts.push([x, y, a, d]); }
      g.stroke();
      for (const p of pts) { const s = clamp((grow - p[3]) / 40, 0, 1) * (9 + laRnd(p[3] + seed) * 7); if (s > 1) laLeaf(g, p[0], p[1], s, p[2] + (p[3] % 84 < 42 ? -1.2 : 1.2), pal.a2 + '.85)'); }
    }
  });
}

/* ---------- CAMPAIGN: the case file on tape */
function laCamp(g, W, H, t, k, B, pal) {
  const m = (typeof CAMP !== 'undefined' && CAMP.m) || {};
  // the paper file, sliding in and turned a little
  const u = laOut((t - 0.4) / 0.7), fx = B.x - 30, fy = B.y - 20 + (1 - u) * H * 0.6, fw = B.s + 60, fh = B.s + 110;
  g.save(); g.translate(fx + fw / 2, fy + fh / 2); g.rotate(0.03 - (1 - u) * 0.2); g.translate(-fw / 2, -fh / 2);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(10, 12, fw, fh);
  const pg = g.createLinearGradient(0, 0, fw, fh); pg.addColorStop(0, '#e9dfc6'); pg.addColorStop(1, '#d4c7a6'); g.fillStyle = pg; g.fillRect(0, 0, fw, fh);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,70,40,${0.03 + laRnd(i + 3000) * 0.05})`; g.fillRect(laRnd(i + 3100) * fw, laRnd(i + 3200) * fh, 2 + laRnd(i) * 30, 1 + laRnd(i + 1) * 2); }
  // the plan printed on it
  g.globalAlpha = 0.9; g.drawImage(B.img, 30, 60, B.s, B.s); g.globalAlpha = 1; g.strokeStyle = 'rgba(40,30,20,.6)'; g.lineWidth = 1; g.strokeRect(30, 60, B.s, B.s);
  laText(g, 'CASE FILE · ' + (m.id || 'M').toUpperCase(), 30, 38, { px: 20, w: 800, c: '#2a2016', mono: 1 });
  laText(g, 'EVIDENCE PHOTO 1 OF 1', 30, fh - 22, { px: 11, c: '#5a4a36', mono: 1 });
  // YOU ARE HERE: a red marker circle drawn on
  const Bp = { x: 30, y: 60, s: B.s, R: B.R }, [px, py] = laMap(Bp, P.x, P.z), cu = clamp((t - 1.5) / 0.6, 0, 1);
  if (cu > 0) { g.strokeStyle = '#c21'; g.lineWidth = 3; g.beginPath(); g.ellipse(px, py, 22, 16, -0.3, -1, -1 + cu * TAU * 1.05); g.stroke();
    if (cu >= 1) { laText(g, 'YOU ARE HERE', px + 26, py - 14, { px: 14, w: 800, c: '#c21', mono: 1 }); } laBlip('mk', 1500, 0.04, 0.02, 'square'); }
  // a CONFIDENTIAL stamp
  if (t > 2.3) { const su = laOut((t - 2.3) / 0.18); g.save(); g.translate(fw - 120, 40); g.rotate(-0.2); g.scale(2 - su, 2 - su); g.globalAlpha = su * 0.8;
    g.strokeStyle = '#b11'; g.lineWidth = 3; g.strokeRect(-80, -18, 160, 36); laText(g, 'CONFIDENTIAL', 0, 7, { px: 18, w: 900, al: 'center', c: '#b11', mono: 1 }); g.restore(); laNoise('stamp', 0.12, 500, 0.12); }
  g.restore();
  // the typed brief on the left
  const tasks = (m.tasks || []).slice(0, 5).map((s, i) => `  ${i + 1}. ${s}`);
  const brief = String(m.brief || '').toUpperCase(), wrap = [];
  { let line = ''; for (const w of brief.split(' ')) { if ((line + ' ' + w).length > 46) { wrap.push(line); line = w; } else line = line ? line + ' ' + w : w; } if (line) wrap.push(line); }
  const lines = [`// ${m.title || 'MISSION'}`, `${m.place || ''}`, `${m.when || ''}`, ''].concat(wrap.slice(0, 5), [''], tasks.length ? ['TASKS:'].concat(tasks) : []);
  laIntel(g, lines, W * 0.05, H * 0.24, t, 0.5, { a: pal.a, a2: pal.a2 }, { cps: 130, c: 'rgba(240,232,214,.9)', lh: 18 });
  // VHS: PLAY + timecode, tracking band, colour bleed
  const tc = Math.floor(t * 30), ss = Math.floor(tc / 30), ff = tc % 30;
  laText(g, '▶ PLAY', B.x - 70, 40, { px: 20, w: 800, al: 'right', c: '#fff', mono: 1 });
  laText(g, `SP  00:${String(ss).padStart(2, '0')}:${String(ff).padStart(2, '0')}`, B.x - 70, 64, { px: 15, al: 'right', c: '#fff', mono: 1 });
  const by = ((t * 0.37) % 1) * H; g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, by, W, 14);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${laRnd(i + Math.floor(t * 24) * 50) * 0.35})`; g.fillRect(laRnd(i + 1 + Math.floor(t * 24) * 77) * W, by + laRnd(i + 5) * 14, 2 + laRnd(i + 9) * 40, 1); }
  if (t < 1.0) { g.fillStyle = 'rgba(30,60,160,.25)'; g.fillRect(0, 0, W, H); laText(g, 'TRACKING', W / 2, H / 2, { px: 22, al: 'center', c: '#fff', mono: 1, ls: 4 }); }
}

/* ---------- hooks */
// matches with a loading screen: start the scene; with the fly-in the loading screen now plays out first
const _laHold = matchHold;
matchHold = function () {
  const r = _laHold.apply(this, arguments);
  try {
    if (laWanted()) {
      let D = LOAD_SECS;
      if (typeof FLY !== 'undefined' && FLY.on && !FLY.zomb) { const ext = Math.max(0, LOAD_SECS - FLY_T.SHOW); FLY.t = -ext; G.holdT += ext; G.loadT += ext; LA.ext = ext; } else LA.ext = 0;
      LA.loadT0 = G.loadT; laStart(D);
    }
  } catch (e) { reportError(e); }
  return r;
};
// zombies: a hold of its own (the fly-in starts after it when it runs)
const _laZs = zombStart;
zombStart = function () {
  const r = _laZs.apply(this, arguments);
  try { if (laWanted() && !(typeof ZC !== 'undefined' && ZC.on && ZC.client)) {
    const D = LA_DZ; if (typeof FLY !== 'undefined' && FLY.on && FLY.zomb) { FLY.t = -(D - FLY_T.SHOW); G.holdT += D - FLY_T.SHOW; Z.breakT += D - FLY_T.SHOW; }
    else { G.holdT = Math.max(G.holdT || 0, D); G.pickShown = true; Z.breakT += D; }
    G.loadT = D; LA.loadT0 = D; LA.quiet = true; LA.ext = 0; showLoadScreen(); laStart(D); } } catch (e) { reportError(e); }
  return r;
};
// the campaign: a hold, then the mission card
const _laCs = campStart;
campStart = function () {
  const r = _laCs.apply(this, arguments);
  try { if (laWanted() && !(typeof ccClient === 'function' && ccClient())) { const D = LA_DC; G.holdT = Math.max(G.holdT || 0, D); G.loadT = D; G.pickShown = true; LA.loadT0 = D; LA.quiet = true; LA.camp = true; LA.ext = 0;
    const c = $('campCardEl'); if (c) c.remove(); showLoadScreen(); laStart(D); } } catch (e) { reportError(e); }
  return r;
};
// the bar follows the real hold; LA_AT keeps the hold from running out while a picture is taken; no GO banner after a quiet hold
const _laUH = updateHold;
updateHold = function (dt) {
  if (LA.on && LA.hold != null) { G.loadT += dt; G.holdT += dt; } else if (LA.on) LA.gt += dt;
  const end = LA.quiet && G.holdT - dt <= 0, sb = showBanner;
  if (end) showBanner = function () {};
  let r; try { r = _laUH.apply(this, arguments); } finally { if (end) { showBanner = sb; LA.quiet = false; if (LA.camp) { LA.camp = false; try { if (CAMP.m) campCard(CAMP.m); } catch (e) {} } } }
  try { const bar = $('lsBar'); const L0 = LA.loadT0 - (LA.ext || 0); if (bar && L0 > 0 && G.loadT > 0) bar.style.width = (clamp(1 - (G.loadT - (LA.ext || 0)) / L0, 0, 1) * 100).toFixed(1) + '%'; } catch (e) {}
  return r;
};
// the outro plays while the screen fades
const _laHide = hideLoadScreen;
hideLoadScreen = function () {
  const el = $('loadscr');
  if (LA.on && el && !el.classList.contains('hide') && LA.out < 0) { LA.out = laNow(); el.classList.add('la-outg'); laNoise('out', 0.3, 1800, 0.05); setTimeout(() => { const e2 = $('loadscr'); if (e2 && e2.classList.contains('hide')) laStop(); }, 700); }
  return _laHide.apply(this, arguments);
};
// leaving the match: stop
const _laLeave = typeof leaveGame === 'function' ? leaveGame : null;
if (_laLeave) leaveGame = function () { LA.quiet = false; LA.camp = false; laStop(); return _laLeave.apply(this, arguments); };
// any key / click skips the rest of it (offline)
function laSkip() {
  if (!LA.on || LA.out >= 0 || LA.hold != null || !M || M.online || laT() < 0.7 || !(G.loadT > 0)) return;
  const rem = Math.max(0, LA.D - laT()); if (rem <= 0.05) return;
  G.loadT = Math.max(0.0001, G.loadT - rem); G.holdT = Math.max(0.0001, G.holdT - rem); LA.gt += rem;
  if (typeof FLY !== 'undefined' && FLY.on && FLY.t < FLY_T.SHOW) FLY.t = Math.min(FLY_T.SHOW, FLY.t + rem);
  try { if (M.mode === 'zomb' && typeof Z !== 'undefined') Z.breakT = Math.max(0, Z.breakT - rem); } catch (e) {}
}
addEventListener('keydown', e => { if (!e.repeat && e.key !== 'Escape') laSkip(); }, true);
addEventListener('pointerdown', () => laSkip(), true);
(() => {
  const s = document.createElement('style');
  s.textContent = `#laCv{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
#loadscr.la .ls-info{z-index:2}
#loadscr.la.la-in .ls-info>*{animation:laIn .6s cubic-bezier(.2,.8,.2,1) both}#loadscr.la.la-in .ls-info>*:nth-child(2){animation-delay:.12s}#loadscr.la.la-in .ls-info>*:nth-child(3){animation-delay:.22s}
#loadscr.la.la-in #p7Ls .p7g{animation:laInL .6s .35s cubic-bezier(.2,.8,.2,1) both}#loadscr.la.la-in #p7Ls .p7c{animation:laInR .6s .5s cubic-bezier(.2,.8,.2,1) both}#loadscr.la.la-in #p7Ls .p7b{animation:laInU .5s .2s both}
@keyframes laIn{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}@keyframes laInL{from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:none}}
@keyframes laInR{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}}@keyframes laInU{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:none}}
#loadscr.la-outg{transform:scale(1.04);transition:opacity .45s,transform .45s ease-in}
#loadscr.la .ls-map{font-size:clamp(38px,5vw,64px)}
#loadscr.la .ls-info{max-width:48vw!important}
#loadscr[data-la=z] .ls-mode,#loadscr[data-la=z] #p7Ls .p7g,#loadscr[data-la=z] #p7Ls .p7c{border-color:#ff3b3b!important;color:#ffb0a8}#loadscr[data-la=z] #p7Ls small,#loadscr[data-la=z] .p7bt b{color:#ff5a4a!important}
#loadscr[data-la=z] .p7seg i.on{background:#ff3b3b!important;box-shadow:0 0 8px rgba(255,59,59,.6)!important}#loadscr[data-la=z] .ls-tip{border-color:#ff3b3b!important}#loadscr[data-la=z] .ls-tip em{color:#ff5a4a!important}
#loadscr[data-la=br] .ls-mode,#loadscr[data-la=br] #p7Ls .p7g,#loadscr[data-la=br] #p7Ls .p7c{border-color:#c9a2ff!important;color:#e5d6ff}#loadscr[data-la=br] #p7Ls small,#loadscr[data-la=br] .p7bt b{color:#c9a2ff!important}
#loadscr[data-la=br] .p7seg i.on{background:#c9a2ff!important;box-shadow:0 0 8px rgba(201,162,255,.6)!important}#loadscr[data-la=br] .ls-tip{border-color:#c9a2ff!important}#loadscr[data-la=br] .ls-tip em{color:#c9a2ff!important}
#loadscr[data-la=ph] .ls-mode,#loadscr[data-la=ph] #p7Ls .p7g{border-color:#e07dff!important;color:#f0c8ff}#loadscr[data-la=ph] .p7seg i.on{background:#e07dff!important}
#loadscr[data-la=hh] .ls-mode,#loadscr[data-la=hh] #p7Ls .p7g{border-color:#b6ff5a!important;color:#ddffb0}#loadscr[data-la=hh] .p7seg i.on{background:#b6ff5a!important}
#loadscr[data-la=camp] .ls-mode,#loadscr[data-la=camp] #p7Ls .p7g{border-color:#ffcf6a!important;color:#ffe6b0}#loadscr[data-la=camp] .p7seg i.on{background:#ffcf6a!important;box-shadow:0 0 8px rgba(255,207,106,.5)!important}
#loadscr[data-la=camp] #p7Ls small,#loadscr[data-la=camp] .p7bt b,#loadscr[data-la=camp] .ls-tip em{color:#ffcf6a!important}#loadscr[data-la=camp] .ls-tip{border-color:#ffcf6a!important}
#loadscr[data-la=camp] #lsImg{filter:sepia(.5) saturate(.7) contrast(1.1) blur(1px)}`;
  document.head.appendChild(s);
})();
window.LA_GET = () => LA; window.LA_AT = s => { LA.hold = s; if (s != null) { if (LA.loadT0 > 0) G.loadT = Math.max(0.02, LA.loadT0 - s); try { laDraw(); } catch (e) {} } };
