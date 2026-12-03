/* ================================================================== THE STASH CASE + PACK ART (1.2.133, the owner sent 5 pictures: a
   black hard case, then weed packaging - a smell-proof bag with a window, holographic vape-cart boxes, candy-style edible and
   flower pouches - "make the box look like the first image ... when you open it you see weed themed packaging ... then you get
   your reward"). Our own designs and made-up names only (no real brand, logo or mascot).
   sj3Case(): a black rugged hard case for the 3D stage (sj3d.js): rounded shell, a seam lip, raised ribs over lid and base, two
   flip latches, a front handle, a pressure valve with a red ring, rear hinges, a STASH CASE plate, a size sticker (setLabel),
   grey pick-foam inside the base and egg-crate foam in the lid, six packs (pkgCanvas textures) hidden in the foam.
   It opens on a hinge: OPEN = the latches flip down and the lid cracks; POP = the lid swings back, the packs rise out of the foam.
   pkgCanvas(type, seed) draws a 300x400 pack: 'mylar' (black smell-proof bag, humidity box, icons, window of buds, tear line),
   'pouch' (dessert flower pouch: STASHIES, a frosted treat with sprinkles, 3.5G), 'gummy' (SOUR STASH GUMMIES, gummy bears and
   worms, 100MG), 'cart' (holographic CLOUD CARTS box with a window showing a cartridge). pkgFor(item) picks one by rarity
   (common bag, rare pouch, epic gummies, legendary+ cart). */
const PKG = { cache: {} };
const PKG_STRAIN = ['STASH KUSH', 'GREEN GAS', 'MOON MINT', 'NIGHT OWL', 'LEMON HAZE', 'GRAPE APE-X', 'SKUNK No.9', 'PINE TAR OG'];
const PKG_TREAT = [['Frosted', 'FUNFETTI', ['#ff4f7b', '#ff9f1c'], '#bfe6ff'], ['Berry', 'CRUNCH', ['#8a3cff', '#ff4fa3'], '#ffd6f0'], ['Cream', 'PUFFS', ['#2a8cff', '#20d0c0'], '#fff3c4'], ['Mango', 'SORBET', ['#ff7a1a', '#ffd21a'], '#d8ffd0']];
const PKG_GUM = [['#ffe23a', '#2a5cff', '#ff3d8a'], ['#ff6fb5', '#7a2cff', '#ffe23a'], ['#8dff3a', '#ff3d3d', '#2a5cff'], ['#5ad8ff', '#ff3d8a', '#ffe23a']];
const PKG_CART = [['GRAPE', 'GAS', '#7a2cff'], ['MANGO', 'HAZE', '#ff7a1a'], ['LEMON', 'CLOUD', '#e0c000'], ['BERRY', 'BLAST', '#ff2f6d'], ['MINT', 'FROST', '#18b8a8']];
function pkgRR(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function pkgBag(x) { x.beginPath(); x.moveTo(26, 14); x.lineTo(274, 14); x.quadraticCurveTo(282, 14, 282, 24); x.lineTo(288, 380); x.quadraticCurveTo(289, 392, 276, 392); x.lineTo(24, 392); x.quadraticCurveTo(11, 392, 12, 380); x.lineTo(18, 24); x.quadraticCurveTo(18, 14, 26, 14); x.closePath(); }
function pkgCrimp(x, col) { x.save(); pkgBag(x); x.clip(); x.fillStyle = col; for (let i = 14; i < 290; i += 3) x.fillRect(i, 14, 1.2, 16); x.restore(); }
function pkgGloss(x, R) { x.save(); pkgBag(x); x.clip(); for (let i = 0; i < 4; i++) { const cx = 40 + R() * 220, g = x.createLinearGradient(cx - 26, 0, cx + 26, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${0.06 + R() * 0.12})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(cx - 26, 0); x.quadraticCurveTo(cx + 30 * (R() - 0.5), 200, cx - 26, 400); x.lineTo(cx + 26, 400); x.quadraticCurveTo(cx + 30 * (R() - 0.5), 200, cx + 26, 0); x.fill(); } x.restore(); }
function pkgLeaf(x, cx, cy, s, col) { if (typeof sj3LeafLogo === 'function') sj3LeafLogo(x, cx, cy, s, col); }
function pkgWarn(x, cx, cy, s, fg, bg) { x.save(); x.translate(cx, cy); x.beginPath(); x.moveTo(0, -s); x.lineTo(s * 0.9, s * 0.6); x.lineTo(-s * 0.9, s * 0.6); x.closePath(); x.fillStyle = bg; x.fill(); x.lineWidth = s * 0.14; x.strokeStyle = fg; x.stroke(); pkgLeaf(x, 0, s * 0.35, s * 0.62, fg); x.restore(); }
function pkgBuds(x, a, b, w, h, R) {
  x.save(); pkgRR(x, a, b, w, h, 10); x.clip(); x.fillStyle = '#15160e'; x.fillRect(a, b, w, h);
  for (let n = 0; n < 16; n++) { const cx = a + R() * w, cy = b + 12 + R() * (h - 4), rr = 14 + R() * 14;
    for (let k = 0; k < 26; k++) { const px = cx + (R() - 0.5) * rr * 1.6, py = cy + (R() - 0.5) * rr * 1.2, pr = 3 + R() * 7, g = x.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 0, px, py, pr); const l = 30 + R() * 22; g.addColorStop(0, `hsl(${85 + R() * 25},${30 + R() * 20}%,${l + 18}%)`); g.addColorStop(1, `hsl(${80 + R() * 20},${25 + R() * 15}%,${l - 12}%)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(220,120,40,.85)'; x.lineWidth = 1.1; for (let k = 0; k < 8; k++) { const px = cx + (R() - 0.5) * rr * 1.4, py = cy + (R() - 0.5) * rr; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (R() - 0.5) * 8, py - 4, px + (R() - 0.5) * 10, py - 6); x.stroke(); }
    x.fillStyle = 'rgba(245,250,235,.75)'; for (let k = 0; k < 40; k++) x.fillRect(cx + (R() - 0.5) * rr * 1.5, cy + (R() - 0.5) * rr * 1.1, 1, 1); }
  const gl = x.createLinearGradient(a, b, a + w, b + h); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(0.35, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(255,255,255,.05)'); x.fillStyle = gl; x.fillRect(a, b, w, h); x.restore();
}
function pkgArc(x, txt, cx, cy, rad, size, fill, stroke, lw) { x.save(); x.font = `900 ${size}px Arial Black, Arial`; x.textAlign = 'center'; x.lineJoin = 'round'; const tot = x.measureText(txt).width, ang = tot / rad; let a = -ang / 2;
  for (const ch of txt) { const cw = x.measureText(ch).width; a += cw / 2 / rad; x.save(); x.translate(cx + Math.sin(a) * rad, cy - Math.cos(a) * rad + rad); x.rotate(a); if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.strokeText(ch, 0, 0); } x.fillStyle = fill; x.fillText(ch, 0, 0); x.restore(); a += cw / 2 / rad; } x.restore(); }
function pkgCanvas(type, seed) {
  const key = type + seed; if (PKG.cache[key]) return PKG.cache[key];
  const c = document.createElement('canvas'); c.width = 300; c.height = 400; const x = c.getContext('2d'), R = sj3Rng(1 + seed * 7919 % 2147483646);
  if (type === 'mylar') {
    pkgBag(x); const g = x.createLinearGradient(0, 0, 300, 0); [['#040404', 0], ['#1d1d20', 0.2], ['#070707', 0.45], ['#2b2b30', 0.63], ['#060606', 0.86], ['#161618', 1]].forEach(([c2, o]) => g.addColorStop(o, c2)); x.fillStyle = g; x.fill(); pkgCrimp(x, 'rgba(255,255,255,.08)');
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(18, 40, 266, 7); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(18, 47, 266, 1);
    x.setLineDash([7, 5]); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(26, 30); x.lineTo(252, 30); x.stroke(); x.setLineDash([]);
    x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.beginPath(); x.arc(262, 26, 3, 0, 7); x.arc(262, 34, 3, 0, 7); x.moveTo(264, 27); x.lineTo(276, 33); x.moveTo(264, 33); x.lineTo(276, 27); x.stroke();
    const acc = ['#7dff5a', '#c38bff', '#ffb347', '#5ad8ff'][seed % 4];
    x.strokeStyle = acc; x.lineWidth = 2.5; x.strokeRect(36, 62, 96, 30); x.fillStyle = acc; x.font = '800 20px Arial'; x.textAlign = 'center'; x.fillText('58%-62%', 84, 84); x.fillStyle = '#fff'; x.font = '900 19px Arial'; x.textAlign = 'left'; x.fillText('HUMIDITY', 36, 114);
    ['WEIGHT', 'FRESH', 'TERPENES'].forEach((t, i) => { const cx = 180 + i * 38; x.strokeStyle = acc; x.lineWidth = 2; x.beginPath(); x.arc(cx, 76, 13, 0, 7); x.stroke(); x.fillStyle = acc; if (i === 0) x.fillRect(cx - 6, cx * 0 + 74, 12, 8); if (i === 1) { x.beginPath(); x.moveTo(cx, 68); x.quadraticCurveTo(cx + 8, 80, cx, 84); x.quadraticCurveTo(cx - 8, 80, cx, 68); x.fill(); } if (i === 2) pkgLeaf(x, cx, 82, 13, acc); x.fillStyle = '#fff'; x.font = '700 7px Arial'; x.textAlign = 'center'; x.fillText(t, cx, 100); });
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 27px Arial'; x.fillText(PKG_STRAIN[seed % PKG_STRAIN.length], 150, 170); x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '700 13px Arial'; x.fillText('3.5 G  ·  INDOOR  ·  HAND TRIMMED', 150, 192);
    pkgLeaf(x, 150, 236, 30, 'rgba(255,255,255,.18)');
    pkgBuds(x, 38, 262, 224, 104, R); x.strokeStyle = acc; x.lineWidth = 3; pkgRR(x, 38, 262, 224, 104, 10); x.stroke(); pkgGloss(x, R);
  } else if (type === 'pouch') {
    const T = PKG_TREAT[seed % PKG_TREAT.length]; pkgBag(x); x.fillStyle = '#f4f6fa'; x.fill(); pkgCrimp(x, 'rgba(0,0,0,.08)');
    const g = x.createLinearGradient(0, 40, 0, 380); g.addColorStop(0, T[3]); g.addColorStop(0.55, '#ffffff'); g.addColorStop(1, T[3]); x.fillStyle = g; pkgRR(x, 30, 40, 240, 340, 16); x.fill();
    x.fillStyle = T[2][0]; x.beginPath(); x.ellipse(150, 72, 66, 19, 0, 0, 7); x.fill(); x.font = 'italic 900 26px Georgia, serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.35)'; x.strokeText('Stashies', 150, 81); x.fillStyle = '#fff'; x.fillText('Stashies', 150, 81);
    x.font = 'italic 800 30px Georgia, serif'; x.fillStyle = T[2][1]; x.fillText(T[0], 150, 126);
    const tg = x.createLinearGradient(0, 130, 0, 175); tg.addColorStop(0, T[2][0]); tg.addColorStop(1, T[2][1]); pkgArc(x, T[1], 150, 168, 260, 44, tg, '#3a0a1a', 9); pkgArc(x, T[1], 150, 168, 260, 44, tg, '#fff', 3); pkgArc(x, T[1], 150, 168, 260, 44, tg);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(150, 300, 112, 26, 0, 0, 7); x.fill(); x.fillStyle = '#f2f2f2'; x.beginPath(); x.ellipse(150, 294, 112, 24, 0, 0, 7); x.fill();
    for (let i = 0; i < 3; i++) { const bx = 62 + i * 60, by = 226 + Math.abs(i - 1) * 10, cg = x.createLinearGradient(0, by, 0, by + 58); cg.addColorStop(0, '#ffd36a'); cg.addColorStop(1, '#e8962a'); x.fillStyle = cg; pkgRR(x, bx, by, 56, 58, 12); x.fill();
      x.fillStyle = '#fffaf2'; x.beginPath(); x.moveTo(bx, by + 16); for (let k = 0; k <= 8; k++) x.lineTo(bx + k * 7, by + 12 + (k % 2 ? 9 : 0)); x.lineTo(bx + 56, by + 4); x.quadraticCurveTo(bx + 28, by - 8, bx, by + 4); x.fill();
      for (let k = 0; k < 22; k++) { x.save(); x.translate(bx + 6 + R() * 44, by + 2 + R() * 12); x.rotate(R() * 3); x.fillStyle = ['#ff3d6e', '#2a8cff', '#ffe23a', '#3ad17a', '#b45cff', '#ff8a1a'][(R() * 6) | 0]; x.fillRect(-3, -1, 6, 2.4); x.restore(); } }
    x.fillStyle = '#e8202a'; x.beginPath(); x.arc(64, 344, 22, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 15px Arial'; x.fillText('3.5G', 64, 349);
    x.fillStyle = '#222'; x.font = '800 11px Arial'; x.textAlign = 'left'; x.fillText('CANNABIS FLOWER', 94, 340); x.font = '700 10px Arial'; x.fillText('NET WT 3.5G (0.125 OZ)', 94, 354);
    pkgWarn(x, 246, 342, 18, '#111', '#fff');
  } else if (type === 'gummy') {
    const G = PKG_GUM[seed % PKG_GUM.length]; pkgBag(x); const g = x.createLinearGradient(0, 0, 300, 400); g.addColorStop(0, G[0]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = G[0]; x.fill(); x.fillStyle = 'rgba(255,255,255,.18)'; x.fill(); pkgCrimp(x, 'rgba(0,0,0,.12)');
    x.save(); x.translate(56, 58); x.rotate(-0.12); x.fillStyle = '#fff'; pkgRR(x, -36, -14, 72, 28, 4); x.fill(); x.fillStyle = '#e8202a'; x.font = '900 18px Arial'; x.textAlign = 'center'; x.fillText('NEW!', 0, 7); x.restore();
    pkgArc(x, 'SOUR', 162, 104, 220, 50, '#fff', G[1], 11); pkgArc(x, 'SOUR', 162, 104, 220, 50, '#fff');
    pkgArc(x, 'STASH', 150, 156, 240, 56, G[2], '#1a1030', 12); pkgArc(x, 'STASH', 150, 156, 240, 56, G[2]);
    x.save(); x.translate(160, 186); x.rotate(-0.08); x.fillStyle = G[1]; pkgRR(x, -96, -16, 192, 32, 6); x.fill(); x.fillStyle = '#fff'; x.font = '900 22px Arial'; x.textAlign = 'center'; x.fillText('GUMMIES', 0, 8); x.restore();
    const bear = (bx, by, col, rot) => { x.save(); x.translate(bx, by); x.rotate(rot); x.fillStyle = col; x.globalAlpha = 0.9; for (const [a, b, r] of [[0, -16, 10], [-8, -25, 4.5], [8, -25, 4.5], [0, 2, 14], [-12, -6, 5], [12, -6, 5], [-8, 16, 6], [8, 16, 6]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-4, -18, 3, 5, -0.4, 0, 7); x.fill(); x.restore(); };
    const cols = ['#ff3d3d', '#2a8cff', '#3ad17a', '#ff8a1a', '#b45cff', '#ffe23a'];
    for (let i = 0; i < 7; i++) bear(50 + R() * 200, 236 + R() * 70, cols[(R() * 6) | 0], (R() - 0.5) * 1.2);
    for (let i = 0; i < 2; i++) { const y0 = 250 + i * 50, ax = 40 + R() * 40; x.lineCap = 'round'; x.lineWidth = 11; x.strokeStyle = cols[(i * 2) % 6]; x.beginPath(); x.moveTo(ax, y0); x.bezierCurveTo(ax + 40, y0 - 30, ax + 80, y0 + 30, ax + 120, y0 - 6); x.stroke(); x.lineWidth = 5; x.strokeStyle = cols[(i * 2 + 3) % 6]; x.stroke(); }
    x.fillStyle = '#fff'; pkgRR(x, 34, 330, 90, 40, 5); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#111'; x.font = '900 18px Arial'; x.textAlign = 'center'; x.fillText('100MG', 79, 352); x.font = '700 9px Arial'; x.fillText('INFUSED', 79, 364);
    x.fillStyle = 'rgba(0,0,0,.65)'; x.font = '800 10px Arial'; x.fillText('ASSORTED SOUR FLAVOURS', 190, 352); pkgWarn(x, 250, 336, 15, '#111', '#fff'); pkgGloss(x, R);
  } else {   // cart box
    const C = PKG_CART[seed % PKG_CART.length]; x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(278, 30, 12, 356);
    const hx = 30, hy = 22, hw = 248, hh = 360; let g; if (x.createConicGradient) { g = x.createConicGradient(seed, 150, 200); ['#ff9ad5', '#ffe08a', '#9dffb0', '#8ad8ff', '#c79aff', '#ff9ad5'].forEach((c2, i, A) => g.addColorStop(i / (A.length - 1), c2)); } else { g = x.createLinearGradient(hx, hy, hx + hw, hy + hh); ['#ff9ad5', '#ffe08a', '#9dffb0', '#8ad8ff', '#c79aff'].forEach((c2, i, A) => g.addColorStop(i / (A.length - 1), c2)); }
    x.fillStyle = g; x.fillRect(hx, hy, hw, hh);
    for (let i = -8; i < 12; i++) { const sg = x.createLinearGradient(hx + i * 40, 0, hx + i * 40 + 30, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.beginPath(); x.rect(hx, hy, hw, hh); x.clip(); x.translate(0, 0); x.transform(1, 0, -0.6, 1, 120, 0); x.fillStyle = sg; x.fillRect(hx + i * 40, hy, 30, hh); x.restore(); }
    x.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 900; i++) x.fillRect(hx + R() * hw, hy + R() * hh, 1, 1);
    x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(hx, hy, hw, 10); x.fillRect(hx, hy + hh - 8, hw, 8);
    x.fillStyle = '#fff'; pkgRR(x, 62, 42, 176, 40, 20); x.fill(); x.strokeStyle = '#1a2a5a'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#1a2a5a'; x.font = 'italic 900 26px Georgia, serif'; x.textAlign = 'center'; x.fillText('Cloud Carts', 150, 70);
    // cloud + stars
    x.fillStyle = 'rgba(255,255,255,.9)'; for (const [a, b, r] of [[80, 140, 22], [104, 128, 26], [130, 140, 20], [104, 148, 20]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.fillStyle = C[2]; for (const [a, b] of [[60, 108], [148, 112], [70, 176]]) { x.save(); x.translate(a, b); x.beginPath(); for (let k = 0; k < 10; k++) { const rr2 = k % 2 ? 4 : 10, an = k / 10 * Math.PI * 2; x.lineTo(Math.sin(an) * rr2, -Math.cos(an) * rr2); } x.fill(); x.restore(); }
    // window with the cartridge
    x.fillStyle = 'rgba(20,20,30,.85)'; pkgRR(x, 180, 104, 76, 236, 10); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#111'; pkgRR(x, 202, 116, 32, 34, 8); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(206, 120, 5, 26);
    const og = x.createLinearGradient(0, 170, 0, 290); og.addColorStop(0, 'rgba(255,190,60,.55)'); og.addColorStop(1, 'rgba(200,110,10,.95)'); x.fillStyle = 'rgba(230,240,255,.25)'; pkgRR(x, 200, 150, 36, 140, 6); x.fill(); x.fillStyle = og; pkgRR(x, 202, 188, 32, 100, 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(205, 154, 4, 130); x.fillStyle = '#cfd4dc'; x.fillRect(215, 154, 6, 134);
    const mg = x.createLinearGradient(200, 0, 236, 0); mg.addColorStop(0, '#8a8f98'); mg.addColorStop(0.5, '#eef2f6'); mg.addColorStop(1, '#7a808a'); x.fillStyle = mg; x.fillRect(200, 290, 36, 26); x.fillStyle = '#5a606a'; for (let k = 0; k < 4; k++) x.fillRect(200, 294 + k * 5, 36, 1.5);
    x.save(); x.translate(100, 262); x.rotate(-0.1); x.textAlign = 'center'; x.lineJoin = 'round'; for (const [t, y, sz] of [[C[0], 0, 40], [C[1], 46, 48]]) { x.font = `900 ${sz}px Arial Black, Arial`; x.lineWidth = 10; x.strokeStyle = C[2]; x.strokeText(t, 0, y); x.lineWidth = 4; x.strokeStyle = '#fff'; x.strokeText(t, 0, y); x.fillStyle = C[2]; x.fillText(t, 0, y); } x.restore();
    x.fillStyle = '#1a2a5a'; x.font = '800 11px Arial'; x.textAlign = 'left'; x.fillText('1 G  ·  LIVE RESIN CART', 42, 364); pkgWarn(x, 156, 356, 13, '#111', '#fff');
  }
  PKG.cache[key] = c; return c;
}
const PKG_URL = {}; function pkgUrl(type, seed) { const k = type + seed; return PKG_URL[k] || (PKG_URL[k] = pkgCanvas(type, seed).toDataURL()); }
function pkgFor(it) { const h = strHash(it.id || 'x'), r = it.r | 0; return { type: r >= 3 ? 'cart' : r === 2 ? 'gummy' : r === 1 ? 'pouch' : 'mylar', seed: Math.abs(h) % 97 }; }

/* ----------------------------------------------------------------- the hard case (3D) */
function sj3Case() {
  const g = new THREE.Group(), W = 3.0, D = 2.0, HB = 0.95, HL = 0.55;
  const pebble = sj3Canvas(256, 256, (x, w) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, w); const R = sj3Rng(41); for (let i = 0; i < 5000; i++) { const v = (100 + R() * 80) | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.arc(R() * w, R() * w, 0.6 + R() * 1.6, 0, 7); x.fill(); } }, true);
  pebble.wrapS = pebble.wrapT = THREE.RepeatWrapping; pebble.repeat.set(2, 2);
  const pl = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.62, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.55, bumpMap: pebble, bumpScale: 0.006, envMapIntensity: 0.18 });
  const plD = pl.clone(); plD.color.set(0x030304); plD.bumpMap = null;
  const rbox = (w, h, d, r, mat) => { const bs = Math.min(0.035, h / 4), s = new THREE.Shape(), a = w / 2 - bs, b = d / 2 - bs, rr = Math.min(r, a, b);
    s.moveTo(-a + rr, -b); s.lineTo(a - rr, -b); s.quadraticCurveTo(a, -b, a, -b + rr); s.lineTo(a, b - rr); s.quadraticCurveTo(a, b, a - rr, b); s.lineTo(-a + rr, b); s.quadraticCurveTo(-a, b, -a, b - rr); s.lineTo(-a, -b + rr); s.quadraticCurveTo(-a, -b, -a + rr, -b);
    const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * bs), bevelEnabled: true, bevelThickness: bs, bevelSize: bs, bevelSegments: 3, curveSegments: 8 }); geo.rotateX(-Math.PI / 2); geo.translate(0, bs, 0); return new THREE.Mesh(geo, mat); };
  // base
  const base = new THREE.Group(); g.add(base); base.add(rbox(W, HB, D, 0.22, pl));
  const lip = rbox(W + 0.07, 0.09, D + 0.07, 0.26, plD); lip.position.y = HB - 0.12; base.add(lip);
  const foot = rbox(W - 0.1, 0.06, D - 0.1, 0.2, plD); foot.position.y = -0.01; base.add(foot);
  const RX = [-(W / 2 - 0.32), -(W / 2 - 0.78), W / 2 - 0.78, W / 2 - 0.32];
  for (const x0 of RX) { const r1 = rbox(0.13, HB - 0.16, 0.06, 0.03, pl); r1.position.set(x0, 0.06, D / 2 - 0.01); base.add(r1); const r2 = r1.clone(); r2.position.z = -D / 2 - 0.05; base.add(r2); }
  // valve + handle on the base front
  const vg = new THREE.Group(); vg.position.set(0, 0.36, D / 2 + 0.005); base.add(vg);
  const vb = new THREE.Mesh(sj3Knurl(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 64, 1), 24, 0.012), plD); vb.rotation.x = Math.PI / 2; vb.position.z = 0.035; vg.add(vb);
  const vr = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 48), new THREE.MeshStandardMaterial({ color: 0xd01818, roughness: 0.4 })); vr.position.z = 0.072; vg.add(vr);
  const vc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 32), new THREE.MeshPhysicalMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.3 })); vc.rotation.x = Math.PI / 2; vc.position.z = 0.075; vg.add(vc);
  const hg = new THREE.Group(); hg.position.set(0, HB - 0.16, D / 2 + 0.02); base.add(hg);
  for (const sx of [-0.55, 0.55]) { const post = rbox(0.14, 0.2, 0.12, 0.03, plD); post.position.set(sx, -0.12, 0.04); hg.add(post); }
  const bar = rbox(1.22, 0.13, 0.12, 0.05, pl); bar.position.set(0, -0.3, 0.12); hg.add(bar);
  for (const sx of [-0.56, 0.56]) { const arm = rbox(0.1, 0.24, 0.1, 0.03, pl); arm.position.set(sx, -0.3, 0.1); hg.add(arm); }
  // latches (hinged at the bottom on the base)
  const latches = [];
  for (const sx of [-(W / 2 - 0.55), W / 2 - 0.55]) { const lg = new THREE.Group(); lg.position.set(sx, HB - 0.32, D / 2 + 0.04); base.add(lg); latches.push(lg);
    const plate = rbox(0.36, 0.6, 0.07, 0.05, pl); plate.position.set(0, 0, 0.0); lg.add(plate); const hook = rbox(0.3, 0.07, 0.12, 0.03, plD); hook.position.set(0, 0.53, -0.04); lg.add(hook);
    for (const yy of [0.18, 0.3, 0.42]) { const gr = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.01), new THREE.MeshBasicMaterial({ color: 0x050505 })); gr.position.set(0, yy, 0.075); lg.add(gr); }
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 16), plD); pin.rotation.z = Math.PI / 2; pin.position.set(0, 0.02, 0.02); lg.add(pin); }
  for (const sx of [-0.9, 0, 0.9]) { const hi = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 20), plD); hi.rotation.z = Math.PI / 2; hi.position.set(sx, HB - 0.02, -D / 2 - 0.04); base.add(hi); }
  // foam in the base, with packs below it
  const foamTex = sj3Canvas(512, 340, (x, w, h) => { x.fillStyle = '#1b1c1e'; x.fillRect(0, 0, w, h); const R = sj3Rng(9); for (let yy = 0; yy < h; yy += 13) for (let xx = 0; xx < w; xx += 13) { const v = 52 + (R() * 16) | 0; x.fillStyle = `rgb(${v},${v},${v + 2})`; x.fillRect(xx + 1.5, yy + 1.5, 10, 10); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(xx + 1.5, yy + 1.5, 10, 2); } });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, D - 0.2), new THREE.MeshStandardMaterial({ map: foamTex, roughness: 1 })); foam.rotation.x = -Math.PI / 2; foam.position.y = HB + 0.003; base.add(foam);
  const pkgs = []; const sideM = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.8 });
  const spots = [[-1.0, -0.35, 0.12], [-0.34, -0.4, -0.06], [0.34, -0.38, 0.08], [1.0, -0.33, -0.1], [-0.68, 0.38, -0.12], [0.0, 0.42, 0.04], [0.68, 0.38, 0.1]];
  const types = ['mylar', 'cart', 'gummy', 'pouch', 'pouch', 'mylar', 'gummy'];
  spots.forEach(([px, pz, rz], i) => { const tx = new THREE.CanvasTexture(pkgCanvas(types[i], i * 13 + 5)); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 4; const fm = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.45, transparent: true, alphaTest: 0.3 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.025), [sideM, sideM, sideM, sideM, fm, fm]); m.rotation.set(-0.18, 0, rz); const by = HB - 0.44; m.position.set(px, by, pz); m.userData.by = by; base.add(m); pkgs.push(m); });
  // lid on a hinge at the back top edge
  const lid = new THREE.Group(); lid.position.set(0, HB, -D / 2); g.add(lid);
  const lm = rbox(W, HL, D, 0.22, pl); lm.position.z = D / 2; lid.add(lm);
  const lip2 = rbox(W + 0.07, 0.09, D + 0.07, 0.26, plD); lip2.position.set(0, 0.03, D / 2); lid.add(lip2);
  for (const x0 of RX) { const r1 = rbox(0.13, 0.05, D - 0.12, 0.03, pl); r1.position.set(x0, HL, D / 2); lid.add(r1); const r2 = rbox(0.13, HL - 0.06, 0.06, 0.03, pl); r2.position.set(x0, 0.03, D + 0.0); lid.add(r2); }
  const crate = sj3Canvas(256, 256, (x, w) => { for (let yy = 0; yy < w; yy++) for (let xx = 0; xx < w; xx += 4) { const v = 40 + 22 * Math.sin(xx / w * Math.PI * 12) * Math.sin(yy / w * Math.PI * 12); x.fillStyle = `rgb(${v | 0},${v | 0},${(v + 2) | 0})`; x.fillRect(xx, yy, 4, 1); } });
  const lf = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.2, D - 0.2), new THREE.MeshStandardMaterial({ map: crate, roughness: 1 })); lf.rotation.x = Math.PI / 2; lf.position.set(0, -0.003, D / 2); lid.add(lf);
  // plate and size sticker on the lid
  const plate = sj3Canvas(512, 160, (x, w, h) => { x.fillStyle = '#d8dde4'; pkgRR(x, 4, 4, w - 8, h - 8, 14); x.fill(); x.fillStyle = '#111'; pkgRR(x, 12, 12, w - 24, h - 24, 10); x.fill(); x.fillStyle = '#ffd21a'; x.beginPath(); x.arc(70, 80, 40, 0, 7); x.fill(); sj3LeafLogo(x, 70, 104, 46, '#111');
    x.fillStyle = '#fff'; x.font = '900 54px Arial'; x.textAlign = 'left'; x.fillText('STASH', 130, 80); x.font = '800 24px Arial'; x.fillText('CASE  ·  SMELL-PROOF', 132, 116); x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '700 14px Arial'; x.fillText('WATERTIGHT · CRUSHPROOF · BULK', 132, 138); });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.31), new THREE.MeshPhysicalMaterial({ map: plate, roughness: 0.35, metalness: 0.3, clearcoat: 0.5 })); pm.rotation.x = -Math.PI / 2; pm.position.set(-0.05, HL + 0.004, D * 0.32); lid.add(pm);
  const stC = document.createElement('canvas'); stC.width = 512; stC.height = 200; const stT = new THREE.CanvasTexture(stC); stT.encoding = THREE.sRGBEncoding;
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), new THREE.MeshStandardMaterial({ map: stT, roughness: 0.6 })); sm.rotation.x = -Math.PI / 2; sm.position.set(0, HL + 0.004, D * 0.72); lid.add(sm);
  const setLabel = (name, sub, col) => { const x = stC.getContext('2d'), w = 512, h = 200; x.clearRect(0, 0, w, h); x.fillStyle = '#f4f1e8'; pkgRR(x, 4, 4, w - 8, h - 8, 12); x.fill(); x.fillStyle = col || '#5dff7a'; x.fillRect(4, 4, 30, h - 8); x.fillStyle = '#111'; x.font = '900 70px Arial'; x.textAlign = 'left'; x.fillText(name || 'BULK', 56, 96); x.font = '800 34px Arial'; x.fillText(sub || '', 58, 150); x.fillStyle = 'rgba(0,0,0,.4)'; x.font = '700 18px Arial'; x.fillText('HANDLE WITH CARE · KEEP SEALED', 58, 182); stT.needsUpdate = true; };
  setLabel('THE ZIP', '32 PACKS · 28 G', '#ffb02e');
  const M = { id: 'case', g, lid, lidY: 0, hinge: true, mouth: HB + 0.05, innerY: HB + 0.5, beamW: 1.35, look: 0.75, dist: 7.4, camY: 3.3, turns: 0, rise: 0, fly: new THREE.Vector3(), setLabel, pkgs, latches, W, D, HB, base };
  M.reset = () => { lid.position.set(0, HB, -D / 2); lid.rotation.set(0, 0, 0); for (const l of latches) l.rotation.x = 0; for (const p of pkgs) p.position.y = p.userData.by; };
  M.latch = a => { for (const l of latches) l.rotation.x = a; };
  M.unscrew = u => { const a = Math.min(1, u / 0.5), e = a * a * (3 - 2 * a); for (const l of latches) l.rotation.x = e * 1.35; const b = Math.max(0, (u - 0.5) / 0.5); lid.rotation.x = -b * 0.16 + (b > 0 ? Math.sin(b * 30) * 0.008 : 0); };
  M.popAnim = u => { const e = Math.min(1, u / 0.7), c1 = 1.5, k = 1 + (c1 + 1) * Math.pow(e - 1, 3) + c1 * Math.pow(e - 1, 2); lid.rotation.x = -0.16 - k * 1.75;
    pkgs.forEach((p, i) => { const q = Math.min(1, Math.max(0, (u - 0.15 - i * 0.06) / 0.45)); p.position.y = p.userData.by + Math.sqrt(q) * 0.62; }); };
  return M;
}
window.PKG_URL = pkgUrl;
