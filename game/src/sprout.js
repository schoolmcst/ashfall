/* ================================================================== GREEN SPROUT (1.2.135, the owner sent a picture of an emerald
   rifle: "make an emerald skin that looks just like this ... a new type of skin called green sprout ... you have to get green sprout
   on every gun. It's not a universal camo and make it pretty rare to get").
   gs_sprout is its own type: a per-gun item like the grind camos (owned key 'gs_sprout@<gun>', ownsFor/camoFor/openBox/locker in
   progress.js know c.sprout, so it never goes on ALL WEAPONS and only shows on guns you got it for). The look: the painted body is
   crushed emerald (pattern 'memerald': crystals split by fractures, each a flat facet lit from its own angle, near-black bottle green
   to vivid emerald, dark seams, lit rims, a few white-hot glints that twinkle), and the bare steel (barrel, rails) plus the
   magazine, irons, bolt/slide (SPR_CHROME part names) turn into polished chrome (applyCamo wrapper).
   Drops: every box roll (STANDARD/ELITE/PRESTIGE boxes, every pack in a BULK CASE) has SPR.p = 0.5% to be GREEN SPROUT for a
   random gun you do not have it on yet (never a duplicate). Not in the shop, STASH PACKS or bundles. Loaded after mastery.js. */
const SPR = { p: 0.005, id: 'gs_sprout', chrome: null };
{ const it = { id: SPR.id, name: 'GREEN SPROUT', kind: 'camo', r: 3, sprout: 1, g: { t: 'memerald', c: [0x011a0e, 0x08884a, 0x2cf28c, 0xeafff2] }, m: { rough: 0.04, metal: 0.25, anim: 'twinkle', emis: 1.4 } };
  if (!COS[it.id]) { COSM.push(it); COS[it.id] = it; } }
const SPR_CHROME = new Set(['mag', 'irons', 'bolt', 'slide', 'cyl', 'lever']);
const sprGuns = () => lockerGuns().map(d => d.id), sprHas = gun => !!PROG.owned[secretKey(SPR.id, gun)];
const sprCount = () => sprGuns().filter(sprHas).length;
function sprPaint(c, N) {
  const R = makeRng(strHash('emerald')), C = c.g.c.map(hx3), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cl = v => Math.max(0, Math.min(1, v));
  // two layers of shards: big crystals (n) and the fractures inside them (n2); each shard is a flat facet tilted its own way
  const mk = n => { const P = []; for (let i = 0; i < n * n; i++) { const a = R() * Math.PI * 2; P.push({ x: 0.05 + R() * 0.9, y: 0.05 + R() * 0.9, nx: Math.cos(a), ny: Math.sin(a), b: R(), hot: R() < 0.045, ds: 1 + R() * 2.4, sx: 0.6 + R() * 0.9 }); } return P; };
  const L1 = { n: 12, P: mk(12) }, L2 = { n: 31, P: mk(31) };
  const vor = (L, u, v) => { const n = L.n, X = u * n, Y = v * n, gx = Math.floor(X), gy = Math.floor(Y); let d1 = 9, d2 = 9, bp = null, bdx = 0, bdy = 0;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const cx = ((gx + ox) % n + n) % n, cy = ((gy + oy) % n + n) % n, p = L.P[cy * n + cx], dx = (X - (gx + ox + p.x)) * p.sx, dy = Y - (gy + oy + p.y), d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; bp = p; bdx = dx; bdy = dy; } else if (d < d2) d2 = d; }
    return { p: bp, dx: bdx, dy: bdy, e: Math.sqrt(d2) - Math.sqrt(d1) }; };
  const fn = (u, v) => { const A = vor(L1, u, v), B = vor(L2, u, v);
    if (A.e < 0.03) return [C[0][0] * 0.5, C[0][1] * 0.5, C[0][2] * 0.5, 0];                // dark seam between crystals
    // facet light: the big crystal's tilt, broken up by the fracture planes inside it
    let sh = A.p.b * 0.55 + (A.dx * A.p.nx + A.dy * A.p.ny) * A.p.ds * 0.45 + (B.p.b - 0.5) * 0.45 + (B.dx * B.p.nx + B.dy * B.p.ny) * 0.5 + 0.12;
    sh = cl(sh); sh = sh * sh * (3 - 2 * sh);
    let col = sh < 0.55 ? mix(C[0], C[1], sh / 0.55) : mix(C[1], C[2], (sh - 0.55) / 0.45);
    if (B.e < 0.05) col = mix(col, sh > 0.5 ? C[2] : C[0], 0.45);                         // fracture line: bright on lit facets, dark on shaded
    if (A.e < 0.06 && A.dx * A.p.nx + A.dy * A.p.ny > 0) col = mix(col, C[2], 0.5);         // light caught on the lit rim of the crystal
    const hot = (A.p.hot && B.p.b > 0.55) || (B.p.hot && sh > 0.7);
    if (hot) col = mix(col, C[3], 0.7);
    const spark = hot ? 0.9 : sh > 0.95 ? 0.35 : 0;
    return [col[0], col[1], col[2], spark]; };
  const cc = document.createElement('canvas'); cc.width = cc.height = N; const cx = cc.getContext('2d'), img = cx.createImageData(N, N), em = new Float32Array(N * N); let any = false;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = fn(x / N, y / N), i = (y * N + x) * 4; img.data[i] = r[0]; img.data[i + 1] = r[1]; img.data[i + 2] = r[2]; img.data[i + 3] = 255; if (r[3] > 0) { em[y * N + x] = r[3]; any = true; } }
  cx.putImageData(img, 0, 0); let ec = null;
  if (any) { ec = document.createElement('canvas'); ec.width = ec.height = N; const ex = ec.getContext('2d'), ei = ex.createImageData(N, N); for (let i = 0; i < N * N; i++) { const k = em[i]; ei.data[i * 4] = img.data[i * 4] * k; ei.data[i * 4 + 1] = img.data[i * 4 + 1] * k; ei.data[i * 4 + 2] = img.data[i * 4 + 2] * k; ei.data[i * 4 + 3] = 255; } ex.putImageData(ei, 0, 0); }
  return { cc, ec };
}
{ const _sp = cosmPaint; cosmPaint = function (c, N) { return c && c.g && c.g.t === 'memerald' ? sprPaint(c, N) : _sp.apply(this, arguments); }; }
{ const _sm = cosmMat; cosmMat = function (id) { const had = !!COS_MAT[id], m = _sm.apply(this, arguments); if (id === SPR.id && m && !had) { m.envMapIntensity = 1.25; if ('clearcoat' in m) { m.clearcoat = 1; m.clearcoatRoughness = 0.04; } m.needsUpdate = true; } return m; }; }
function sprChrome() { return SPR.chrome || (SPR.chrome = new THREE.MeshStandardMaterial({ color: 0xe4e9ef, metalness: 1, roughness: 0.07, envMapIntensity: 1.45 })); }
{ const _ac = applyCamo; applyCamo = function (g, id) { const r = _ac.apply(this, arguments); try { if (g && id === SPR.id) { const steel = new Set([VM.steel, VM.steelStd].filter(Boolean)), ch = sprChrome();
  g.traverse(o => { if (!o.isMesh || o.userData.att) return; for (let p = o; p && p !== g; p = p.parent) if (p.name === 'attachments' || /^hand/.test(p.name)) return; if (o.userData.cBase === undefined) o.userData.cBase = o.material; let part = o; while (part.parent && part.parent !== g) part = part.parent; if (steel.has(o.userData.cBase) || SPR_CHROME.has(part.name)) o.material = ch; }); } } catch (e) {} return r; }; }
// drops: 0.5% of every box roll, on a gun you don't have it for yet
{ const _rb = rollBox; rollBox = function (boxId) { if (!BOX_FORCE && Math.random() < SPR.p) { const left = sprGuns().filter(g => !sprHas(g)); if (left.length) return { it: COS[SPR.id], gun: pickR(left) }; } return _rb.apply(this, arguments); }; }
// the odds line under the bulk cases, and the locker label
{ const _bh = bkHtml; bkHtml = function () { const h = _bh.apply(this, arguments), n = sprCount(), t = sprGuns().length;
  return h.replace('<div class="bk-odds">', `<div class="spr-odds"><i></i><b>GREEN SPROUT</b><span>${SPR.p * 100}% A PACK · ONE GUN AT A TIME · NEVER A DUPLICATE</span><em>${n} / ${t} GUNS</em></div><div class="bk-odds">`); }; }
{ const _rl = renderLocker; renderLocker = function () { const r = _rl.apply(this, arguments); try { const sel = LK.sel && COS[LK.sel], box = $('lkInfo');
  if (LK.view === 'gun' && sel && sel.sprout && box && !box.querySelector('.spr-tag')) { const nm = box.querySelector('.lk-name small'); if (nm) nm.textContent = 'GREEN SPROUT · EMERALD + CHROME';
    box.insertAdjacentHTML('beforeend', `<div class="spr-tag">ONLY FOR THE ${ARM[LK.gun] ? ARM[LK.gun].name : 'GUN'} · NOT UNIVERSAL · COLLECT IT ON EVERY GUN · ${sprCount()} / ${sprGuns().length}</div>`); } } catch (e) {} return r; }; }
{ const st = document.createElement('style'); st.textContent = `.spr-odds{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 12px;border:1px solid rgba(63,227,154,.35);border-left:4px solid #3fe39a;border-radius:6px;background:linear-gradient(90deg,rgba(11,122,72,.28),rgba(0,0,0,.2));font-size:11px;letter-spacing:.08em}
.spr-odds i{width:22px;height:22px;border-radius:4px;background:linear-gradient(135deg,#02281a,#0b7a48 40%,#3fe39a 60%,#e6fff4 70%,#0b7a48);box-shadow:0 0 10px rgba(63,227,154,.6)}.spr-odds b{color:#3fe39a;letter-spacing:.2em;font-size:13px}.spr-odds em{margin-left:auto;font-style:normal;font-weight:800;color:#e6fff4}
.spr-tag{margin-top:6px;padding:6px 8px;border-left:3px solid #3fe39a;background:rgba(11,122,72,.22);font-size:10px;letter-spacing:.1em;color:#bfffe0}`; document.head.appendChild(st); }
window.SPR_GET = () => ({ SPR, count: sprCount(), guns: sprGuns(), has: sprHas });
window.SPR_APPLY = (g, id) => applyCamo(g, id);
window.SPR_LOCKER = () => renderLocker();
