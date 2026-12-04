/* ================================================================== GUN BALANCE 2.0 (1.2.151): the numbers behind every gun
   Loaded before armory.js: gbDerive(d) runs on each gun before it is frozen.
   1 TARGET TTK: each class has a target close-range kill time (ms, upper torso). A gun's own target moves with its
     LETHALITY lean. From the gun's fire rate (and burst timing) we pick the bullets-to-kill (BTK) that lands nearest
     that target, then the damage that kills in exactly that many (with headroom so +damage parts never drop one).
   2 STEPPED RANGE BANDS: crossing each band edge adds exactly one bullet (no smooth falloff). w.bands = [[metres, k]],
     k = band damage / close damage. Range parts stretch the edges.
   3 BODY ZONES per class: head, neck, upper torso, lower torso, limbs (hitboxes: head, neck, chest, stomach/hips, arms/legs).
   4 BALLISTICS: hitscan out to w.hs metres; past that the round is a real projectile (w.vel m/s, gravity) you have to lead.
   5 STAT BUDGET: every gun has a lean [L, H, C] (LETHALITY / HANDLING / CONTROL) that sums to 0, so nothing is best at
     everything. H moves ADS time, sprint-to-fire, move and aimed strafe speed; C moves recoil, aim sway and bullet speed.
   6 5 ATTACHMENTS per gun (attach.js), every part has a plus and a minus, stacking caps GB_CAP.
   7 RECOIL PATTERNS: a fixed kick pattern per gun (same every spray) + a little random wobble; aim sway when aiming
     (hold SPRINT while aimed to steady a DMR / sniper); flinch and visual kick by class. */
const GB_HP = 100;
// close-range target kill time in ms (upper torso) and band edges in metres per class
const GB_TTK = { ar: 270, smg: 245, lmg: 290, mr: 330, pi: 450 };
const GB_BANDS = { ar: [28, 48], smg: [12, 26], lmg: [32, 55], mr: [60], pi: [12, 25], sr: [], sg: [8, 16], la: [] };
// damage multipliers by zone: head, neck, upper torso, lower torso, limbs
const GB_ZONE = {
  ar: { head: 1.5, neck: 1.2, upper: 1, lower: 0.95, limb: 0.85 },
  smg: { head: 1.3, neck: 1.1, upper: 1, lower: 1, limb: 0.9 },
  lmg: { head: 1.4, neck: 1.15, upper: 1, lower: 0.95, limb: 0.85 },
  mr: { head: 1.8, neck: 1.4, upper: 1, lower: 0.9, limb: 0.8 },
  sr: { head: 2.0, neck: 1.5, upper: 1, lower: 0.9, limb: 0.75 },
  sg: { head: 1.25, neck: 1.1, upper: 1, lower: 1, limb: 0.85 },
  pi: { head: 1.5, neck: 1.2, upper: 1, lower: 0.95, limb: 0.85 },
  la: { head: 1, neck: 1, upper: 1, lower: 1, limb: 1 },
};
const GB_SRZ = { hawkeye: { lower: 1 }, warden: { lower: 1, limb: 0.85 } };   // which sniper one-shots the lower torso too
// hitbox zone name -> balance zone
const GB_ZMAP = { head: 'head', neck: 'neck', chest: 'upper', torso: 'upper', stomach: 'lower', hips: 'lower', arm: 'limb', leg: 'limb' };
// ballistics: hitscan distance (m) and muzzle velocity (m/s) per class
const GB_HS = { ar: 45, smg: 25, lmg: 50, mr: 60, sr: 80, sg: 30, pi: 25, la: 0 };
const GB_VEL = { ar: 520, smg: 330, lmg: 560, mr: 700, sr: 860, sg: 300, pi: 300, la: 0 };
const GB_G = 9.8;
// handling bases: sprint-to-fire (s), aimed strafe speed (x the normal aimed walk), aim sway (radians), flinch and visual kick
const GB_STF = { ar: 0.17, smg: 0.11, lmg: 0.3, mr: 0.22, sr: 0.3, sg: 0.14, pi: 0.08, la: 0.3 };
const GB_STRAFE = { ar: 1, smg: 1.15, lmg: 0.8, mr: 0.85, sr: 0.75, sg: 1.05, pi: 1.15, la: 0.8 };
const GB_SWAY = { ar: 0.0008, smg: 0.0006, lmg: 0.0012, mr: 0.003, sr: 0.0045, sg: 0, pi: 0.0007, la: 0.001 };
const GB_FLINCH = { ar: 1, smg: 0.8, lmg: 1, mr: 1.6, sr: 2.2, sg: 0.8, pi: 0.9, la: 1 };
const GB_VKICK = { ar: 1, smg: 0.85, lmg: 1.1, mr: 1.4, sr: 1.8, sg: 1.3, pi: 1.1, la: 1.2 };
// LETHALITY / HANDLING / CONTROL lean per gun (each row sums to 0)
const GB_LEAN = {
  marc: [0, 0, 0], kv47: [0.7, -0.2, -0.5], vanguard: [0.9, -0.6, -0.3], talon: [-0.4, 0, 0.4], gale: [0.4, -0.3, -0.1], striker: [-0.5, 0.8, -0.3], spectre: [-0.3, 0.3, 0],
  viper: [0, -0.2, 0.2], wasp: [0.6, 0.4, -1], kestrel: [-0.4, -0.1, 0.5], bulwark: [0.5, -0.4, -0.1], hornet: [-0.4, 0.8, -0.4], whisper: [-0.3, 0.1, 0.2],
  anvil: [0, 0, 0], titan: [0.6, -0.6, 0], hailstorm: [0.1, 0.3, -0.4],
  sentinel: [0, 0, 0], longhorn: [0.8, -0.2, -0.6], arbiter: [-0.3, 0, 0.3], crossbow: [0, 0, 0],
  hawkeye: [0.3, -0.3, 0], warden: [0.5, -0.7, 0.2], wraith: [-0.5, 0.8, -0.3],
  breacher: [0, 0, 0], rampart: [-0.3, 0.1, 0.2], coach: [0.6, 0, -0.6], mauler: [0, -0.5, 0.5],
  sidearm: [0, 0, 0], magnum: [0.6, -0.1, -0.5], stinger: [-0.3, 0.6, -0.3], deadeye: [0.4, -0.2, -0.2],
};
// shotguns: shots to kill up close, and the share of pellets that has to land for it
const GB_SG = { breacher: [1, 0.7], rampart: [1, 0.85], coach: [1, 0.65], mauler: [2, 0.7] };
// stacking caps on the summed attachment mods (after amplification); conversion ammo (slugs, flechettes) is exempt
const GB_CAP = { dmg: [-0.3, 0.08], range: [-0.5, 0.3], recoil: [-0.35, 2], ads: [-0.3, 2], move: [-0.3, 0.1], spread: [-0.45, 3], adsSpread: [-0.45, 3], reload: [-0.35, 2] };
const GB_PICKS = 5;
// time of the i-th shot (0-based) of a held trigger, with burst timing
function gbShotTime(d, i) {
  if (d.burst > 1) { const b = d.burst, gap = d.burstGap || 0.06; return Math.floor(i / b) * ((b - 1) * gap + d.interval) + (i % b) * gap; }
  return i * d.interval;
}
const gbTTK = (d, n) => gbShotTime(d, Math.max(0, n - 1)) * 1000;
// damage that kills in exactly n with room for the largest damage bonus (GB_CAP.dmg[1])
function gbDmgFor(n) { const lo = GB_HP / n; return n <= 1 ? lo * 1.01 : Math.min(lo * 1.03, GB_HP / (n - 1) / (1 + GB_CAP.dmg[1] + 0.02)); }
function gbDerive(d) {
  const cat = d.cat, ln = GB_LEAN[d.id] || [0, 0, 0], [L, H, C] = ln;
  d.lean = ln.slice(); d.zm = Object.assign({}, GB_ZONE[cat] || GB_ZONE.ar, cat === 'sr' ? GB_SRZ[d.id] || {} : {});
  d.zm.head *= 1 + 0.15 * L; d.head = d.zm.head;   // LETHALITY also means better headshots and longer bands
  // handling and control from the class base and the lean
  const base = CAT_BASE[cat] || CAT_BASE.ar;
  d.ads = base.ads * (1 - 0.15 * H); d.move = base.move * (1 + 0.035 * H);
  d.stf = GB_STF[cat] * (1 - 0.25 * H); d.strafe = GB_STRAFE[cat] * (1 + 0.12 * H);
  if (cat !== 'la') d.recoil = base.recoil * (1 - 0.22 * C) * (d.burst ? 0.8 : 1);
  d.sway = GB_SWAY[cat] * (1 - 0.35 * C); d.flinch = GB_FLINCH[cat]; d.vkick = GB_VKICK[cat];
  d.hs = GB_HS[cat]; d.vel = GB_VEL[cat] * (1 + 0.15 * C);
  if (d.proj || cat === 'la') { d.bandsAbs = null; return d; }
  // bands: class edges scaled by the gun's own reach (its RANGES entry against the class's)
  const reach = (d.eff && base.eff ? clamp(d.eff / base.eff, 0.6, 1.6) : 1) * (1 + 0.12 * L), edges = (GB_BANDS[cat] || []).map(m => Math.round(m * reach * 10) / 10);
  let ns;
  if (cat === 'sr') ns = [1];
  else if (cat === 'sg') { const [n0, f] = GB_SG[d.id] || [1, 0.7], pel = d.pellets || 9; d.dmg = GB_HP / (n0 * f * pel); d.sgN = n0; d.sgF = f;
    ns = edges.map((e, j) => n0 + j + 1); ns.unshift(n0);
    d.bandsAbs = [[edges[0] || 1e9, d.dmg]].concat(edges.map((e, j) => [edges[j + 1] || 1e9, d.dmg * n0 / (n0 + j + 1)])); d.btk = ns; d.edges = edges;
    d.eff = edges[0] || 999; d.fallMin = d.bandsAbs[d.bandsAbs.length - 1][1] / d.dmg; return d; }
  else {
    const target = (GB_TTK[cat] || 300) * (1 - 0.08 * L); let best = 1, bd = 1e9;
    for (let n = 1; n <= 12; n++) { const t = gbTTK(d, n), df = Math.abs(t - target); if (df < bd) { bd = df; best = n; } }
    if (cat === 'mr' && best < 2) best = 2;
    ns = [best]; for (let j = 0; j < edges.length; j++) ns.push(best + j + 1);
  }
  d.btk = ns; d.edges = edges;
  d.bandsAbs = ns.map((n, j) => [j < edges.length ? edges[j] : 1e9, cat === 'sr' ? 101 : gbDmgFor(n)]);
  d.dmg = d.bandsAbs[0][1];
  d.eff = edges.length ? edges[0] : 999; d.fallMin = d.bandsAbs[d.bandsAbs.length - 1][1] / d.dmg;
  return d;
}
// relative band table for live stats: [[edge metres, k]], edges stretched by range parts
const gbBands = (def, rangeK) => def.bandsAbs ? def.bandsAbs.map(([m, dm]) => [m >= 1e8 ? 1e9 : m * rangeK, dm / def.dmg]) : null;
function gbFallAt(w, dist) { const b = w.bands; if (!b) return null; for (const [m, k] of b) if (dist <= m) return k; return b[b.length - 1][1]; }
const gbZoneOf = ud => ud.head ? 'head' : GB_ZMAP[ud.zone] || null;
function gbZoneMul(w, ud) {
  if (ud.head) return w.head;
  const z = GB_ZMAP[ud.zone]; if (z && w.zm && w.zm[z] !== undefined) return w.zm[z];
  return ud.mult || 1;
}
// a gun's fixed recoil pattern: 40 shots of [up, sideways] multipliers (seeded by its id, the same every spray)
const GB_PAT = {};
function gbPattern(def) {
  if (GB_PAT[def.id]) return GB_PAT[def.id];
  let s = 0; for (const ch of def.id) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd1 = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const side = rnd1() < 0.5 ? -1 : 1, ph = rnd1() * 6.28, f = 0.35 + rnd1() * 0.3, A = def.cat === 'smg' ? 0.9 : def.cat === 'lmg' ? 0.7 : 0.6;
  const p = [], y = [];
  for (let i = 0; i < 40; i++) {
    p.push(i < 3 ? 1.15 - i * 0.05 : 0.9 + 0.25 * Math.sin(i * 0.7 + ph) * 0.5 + (rnd1() - 0.5) * 0.12);
    // first shots go nearly straight up, then the gun walks to one side and snakes back
    y.push(i < 3 ? (rnd1() - 0.5) * 0.15 : side * (A * Math.sin(i * f + ph) * 0.6 + Math.min(1, (i - 3) / 10) * 0.45) + (rnd1() - 0.5) * 0.18);
  }
  return (GB_PAT[def.id] = { p, y });
}
