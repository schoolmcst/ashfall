/* ================================================================== COSMETICS 3 (1.2.119, the owner: "add 1000 new skins and charms and
   cosmetics to the game with event packs and more in that area")
   1000 new items, all drawn by the existing painters (no image files):
   - 760 in the CHANCE BOXES: 360 camos (15 colour themes x 24 patterns), 160 finishes, 160 charms, 80 banners
   - 12 EVENT PACKS x 20 (240): each pack has its own PACK BOX (every pull is something you don't own yet, so 19 pulls finish a
     pack) and a 20th item for finishing it. Every pack also unlocks a TRACER colour and a KILL EFFECT when you own any of its
     items. The FEATURED pack (the season's pack, else one a week) is 25% off.
   - LOCKER: search by name, rarity filters and NEW markers, because the lists are long now.
   cosm3Make(COSM) runs from progress.js just before COS is built (function declarations are hoisted, so it is callable there;
   it uses no top-level consts of this file). Rarities 0-3 only. */
var COS3;
function cosm3Make(COSM) {
  let seed = 0x5eed420; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296), pick = a => a[(rnd() * a.length) | 0];
  const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return (Math.round(f(h + 1 / 3) * 255) << 16) | (Math.round(f(h) * 255) << 8) | Math.round(f(h - 1 / 3) * 255); };
  const hx = n => '#' + n.toString(16).padStart(6, '0'), slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '_'), used = new Set(COSM.map(c => c.id)), out = [];
  const add = it => { let id = it.id, k = 2; while (used.has(id)) id = it.id + '_' + k++; it.id = id; used.add(id); COSM.push(it); out.push(it); return it; };
  // colour themes: [name, base hue, spread, sat, light range, accent hue or null, neon]
  const TH = [['KUSH', 118, 22, 45, [14, 46], 95, 0], ['PURPLE', 275, 25, 50, [12, 48], 300, 0], ['DUNE', 36, 12, 38, [30, 72], 20, 0], ['CONCRETE', 210, 8, 8, [18, 68], null, 0],
    ['GLACIER', 200, 15, 40, [55, 92], 185, 0], ['JUNGLE', 100, 35, 50, [10, 40], 60, 0], ['DUSK', 15, 40, 70, [25, 62], 330, 0], ['TIDE', 205, 25, 60, [14, 55], 170, 0],
    ['VOLT', 95, 10, 90, [6, 20], 100, 1], ['MAGMA', 8, 15, 80, [6, 40], 30, 1], ['CANDY', 320, 60, 60, [62, 85], 190, 0], ['CHERRY', 350, 12, 65, [12, 50], 0, 0],
    ['MIDNIGHT', 230, 20, 45, [5, 30], 260, 0], ['MINT', 155, 20, 45, [40, 80], 170, 0], ['RUST', 22, 15, 55, [12, 45], 35, 0]];
  const pal = (th, n) => { const [, h, sp, s, [l0, l1], ah, neon] = th, c = []; for (let i = 0; i < n; i++) c.push(hsl(h + (rnd() - 0.5) * sp * 2, s * (0.7 + rnd() * 0.5), l0 + (l1 - l0) * (i / Math.max(1, n - 1)) * (0.8 + rnd() * 0.3)));
    if (ah !== null && n > 2) c[n - 1] = hsl(ah, neon ? 95 : Math.min(95, s + 25), neon ? 55 : Math.min(70, l1)); return c.sort(() => rnd() - 0.5); };
  const rarity = () => { const x = rnd(); return x < 0.45 ? 0 : x < 0.75 ? 1 : x < 0.93 ? 2 : 3; };
  const fancy = (r, neon) => r === 3 ? { anim: pick(['pulse', 'scroll', 'twinkle']), emis: 1.8 } : r === 2 && neon ? { emis: 1.4 } : null;
  // ---------- 360 camos
  const CP = [['blobs', 'BLOTCH'], ['leaves', 'CANOPY'], ['splinter', 'SHARDS'], ['digital', 'PIXELS'], ['tiger', 'TIGER'], ['stripes', 'STRIPE'], ['splat', 'SPLATTER'], ['fleck', 'FLECK'],
    ['multicam', 'MULTI'], ['topo', 'CONTOUR'], ['leopard', 'SPOTS'], ['zebra', 'ZEBRA'], ['waves', 'RIPPLE'], ['hex', 'HIVE'], ['tri', 'PRISM'], ['check', 'CHECKER'], ['dots', 'DOTS'],
    ['burlap', 'WEAVE'], ['fade', 'FADE'], ['scales', 'SCALES'], ['honey', 'COMB'], ['cracked', 'CRACKLE'], ['brush', 'STROKES'], ['glitch', 'GLITCH']];
  for (const th of TH) for (const [t, noun] of CP) { const r = rarity(), c = pal(th, 4), gx = { t, c }; if (r >= 2 || th[6]) gx.glowIdx = 3;
    add({ id: 'c3_' + slug(th[0] + ' ' + noun), name: th[0] + ' ' + noun, kind: 'camo', r, g: gx, m: fancy(r, th[6]) || undefined, c3: 1 }); }
  // ---------- 160 finishes
  const FP = [['solid', 'MATTE', { rough: 0.8, metal: 0.05 }], ['solid', 'ANODIZED', { rough: 0.3, metal: 0.75 }], ['facets', 'FACET', { rough: 0.25, metal: 0.6 }], ['damascus', 'DAMASCUS', { rough: 0.3, metal: 0.8 }],
    ['carbon', 'CARBON', { rough: 0.35, metal: 0.3 }], ['brush', 'BRUSHED', { rough: 0.35, metal: 0.85 }], ['marble', 'MARBLE', { rough: 0.2, metal: 0.1 }], ['holo', 'HOLO', { rough: 0.1, metal: 0.7 }],
    ['circuit', 'CIRCUIT', { rough: 0.4, metal: 0.4 }], ['plasma', 'PLASMA', { rough: 0.3, metal: 0.3 }], ['scales', 'SCALED', { rough: 0.4, metal: 0.5 }], ['stars', 'NEBULA', { rough: 0.3, metal: 0.3 }]];
  { const combos = []; for (const th of TH) for (const f of FP) combos.push([th, f]); combos.sort(() => rnd() - 0.5); let n = 0; for (const [th, [t, noun, m0]] of combos) { if (n >= 160) break; const name = th[0] + ' ' + noun; if (used.has('c3s_' + slug(name))) continue;
    const r = rarity(), c = pal(th, 3), gx = { t, c }; if (t === 'solid') gx.fx = pick(['grain', 'bands', null]) || undefined; if (t === 'stars') Object.assign(gx, { dense: 0.04, nebula: c[2] }); if (t === 'marble' || t === 'cracked') Object.assign(gx, { glow: r >= 2 ? c[2] : 0, vein: 0.1 });
    const mm = Object.assign({}, m0, fancy(r, th[6]) || {}); if (th[1] >= 20 && th[1] <= 60 && mm.metal > 0.4) mm.metal = 0.25;   // no gold-looking metal: gold is the weapon-grind reward
    add({ id: 'c3s_' + slug(name), name, kind: 'skin', r, g: gx, m: mm, c3: 1 }); n++; } }
  // ---------- 160 charms
  const SH = [['tag', 'TAG'], ['bullet', 'ROUND'], ['dice', 'DICE'], ['cube', 'CUBE'], ['grenade', 'FRAG'], ['skull', 'SKULL'], ['ball', 'BALL'], ['duck', 'DUCK'], ['heart', 'HEART'], ['tooth', 'TOOTH'],
    ['star', 'STAR'], ['crown', 'CROWN'], ['flame', 'FLAME'], ['bolt', 'BOLT'], ['gem', 'GEM'], ['coin', 'TOKEN'], ['orb', 'ORB'], ['leaf', 'LEAF'], ['lighter', 'LIGHTER'], ['brownie', 'BROWNIE'],
    ['grinder', 'GRINDER'], ['jar', 'JAR'], ['joint', 'JOINT'], ['bong', 'BONG']];
  { let n = 0; for (let i = 0; n < 160 && i < 5000; i++) { const th = TH[i % TH.length], [t, noun] = SH[(i * 7 + (i / TH.length | 0)) % SH.length], name = th[0] + ' ' + noun; if (used.has('c3c_' + slug(name))) continue;
    const r = rarity(), grey = th[3] < 15, c = [0, 1, 2].map(k => hsl(th[1] + (k === 2 && th[5] !== null ? th[5] - th[1] : (rnd() - 0.5) * 30), grey ? th[3] : Math.max(55, th[3] + 10), 32 + k * 14 + rnd() * 8)), o = {}; if (/^(tag|bullet|grinder)$/.test(t)) o.metal = 1; if (r === 3 && /^(gem|coin|orb|leaf|star)$/.test(t)) o.spin = 1; if (t === 'skull' && r >= 2) o.glowEyes = 1;
    add({ id: 'c3c_' + slug(name), name, kind: 'charm', r, g: Object.assign({ t, c }, o), c3: 1 }); n++; } }
  // ---------- 80 banners
  const BS = [['grad', 'HORIZON'], ['rays', 'SUNBURST'], ['grid', 'OUTRUN'], ['stars', 'COSMOS'], ['chevron', 'CHEVRON'], ['split', 'SPLIT']], EM = ['leaf', 'skull', 'star', 'bolt', 'flame', 'eye', 'crown', 'gem', 'wings', 'target', 'rad', 'shield', 'spade', 'phoenix'];
  { const combos = []; for (const th of TH) for (const b of BS) combos.push([th, b]); combos.sort(() => rnd() - 0.5); let n = 0; for (const [th, [t, noun]] of combos) { if (n >= 80) break; const name = th[0] + ' ' + noun; if (used.has('c3b_' + slug(name))) continue;
    const r = Math.min(3, rarity()), c = pal(th, 3).sort((a, b) => (a & 0xff) + ((a >> 8) & 0xff) - (b & 0xff) - ((b >> 8) & 0xff)).map(hx);
    add({ id: 'c3b_' + slug(name), name, kind: 'banner', r, g: { t, c: [c[0], c[2], c[1]], em: r >= 1 ? [pick(EM), c[2], c[0]] : undefined }, c3: 1 }); n++; } }
  // ---------- 12 EVENT PACKS x 20
  // [id, name, months (or null), hue set [h, s, l lo, l hi], accent, item names (19, the 20th is the finisher), tracer colour, kill effect puff colours, sticker texts]
  const PK = [
    ['frosty', 'FROSTY NUGS', [12, 1, 2], [195, 45, 55, 94], 160, ['SNOWBLIND', 'FROSTBITE', 'ICE CAPS', 'WHITE CHRISTMAS', 'POWDER DAY', 'SLEET', 'ICICLE', 'BLIZZARD BUD', 'POLAR VORTEX', 'SNOW ANGEL', 'FROSTED TIPS', 'COLD BREW', 'HOAR FROST', 'IGLOO', 'SKI LIFT', 'NORTHERN SKY', 'FIRESIDE', 'SNOWFALL', 'TUNDRA'], 0x9ae8ff, [0xe8f6ff, 0x9ae8ff], ['BRRR', 'SNOW']],
    ['fourtwenty', '4/20 FEST', [4], [110, 60, 18, 55], 50, ['FOUR TWENTY', 'HIGH NOON', 'FESTIVAL GREEN', 'SMOKE SIGNAL', 'PASS IT ON', 'GREEN SEA', 'TOKE BOAT', 'KIND BUD', 'SESSION', 'FAT ROLL', 'CROSS JOINT', 'GREEN TAPE', 'HEADY', 'HAPPY HOUR', 'THE LOUD', 'CLOUD CHASER', 'BIG SESH', 'GREEN FLAG', 'FIELD DAY'], 0x5dff7a, [0x5dff7a, 0xffd23a], ['420', 'SESH']],
    ['halloweed', 'HALLOWEED', [10], [28, 85, 8, 50], 275, ['PUMPKIN PATCH', 'JACK-O-BLUNT', 'GRAVEYARD', 'WITCHES BREW', 'HAUNTED', 'BONEYARD', 'CANDY CORN', 'NIGHT MARE', 'CREEPER', 'SPOOKY KUSH', 'COBWEB', 'CAULDRON', 'GHOST HIT', 'MOONLIT', 'TRICK OR TOKE', 'BAT CAVE', 'HOLLOW', 'FULL MOON', 'GHOUL'], 0xff7a1a, [0xff7a1a, 0x7a2cff], ['BOO', 'TOKE']],
    ['spring', 'SPRING BLOOM', [3, 5], [330, 55, 55, 88], 120, ['CHERRY BLOSSOM', 'FIRST BUD', 'APRIL SHOWERS', 'PETAL PUSHER', 'MEADOW', 'GREENHOUSE', 'LILAC', 'POLLEN', 'SPROUT', 'HONEYBEE', 'GARDEN PARTY', 'DAISY CHAIN', 'TULIP', 'FRESH CUT', 'MORNING DEW', 'BUTTERFLY', 'SEEDLING', 'BLOSSOM ROW', 'RAINBOW RAIN'], 0xff8ad0, [0xff8ad0, 0x7aff9a], ['BLOOM', 'BUD']],
    ['summer', 'SUMMER HAZE', [6, 7, 8], [20, 80, 40, 75], 185, ['HEATWAVE', 'BEACH BUM', 'SUNBURN', 'POOL PARTY', 'SALT WATER', 'BOARDWALK', 'MANGO SUN', 'PALM SHADE', 'TIKI', 'SURF WAX', 'SUNDOWNER', 'COCONUT', 'ICE POP', 'BEACH FIRE', 'LIFEGUARD', 'SAND DOLLAR', 'BONFIRE', 'TAN LINES', 'SUNSET STRIP'], 0xffa03a, [0xffa03a, 0x3ad8d0], ['SUN', 'HAZE']],
    ['neon', 'NEON NIGHTS', null, [300, 95, 6, 22], 185, ['MIDNIGHT DRIVE', 'LASER', 'AFTERHOURS', 'SYNTH', 'CHROME HEART', 'NIGHTCLUB', 'STROBE', 'BLACKLIGHT', 'HYPERDRIVE', 'SKYLINE', 'GRID RUNNER', 'VAPOR', 'PINK LASER', 'CYBER', 'LIGHT TRAIL', 'NIGHT SHIFT', 'GLOW STICK', 'BASS DROP', 'DEAD PIXEL'], 0xff2fd6, [0xff2fd6, 0x00e5ff], ['NEON', 'RAVE']],
    ['deepsea', 'DEEP SEA', null, [195, 70, 5, 40], 165, ['ABYSSAL', 'ANGLER', 'KRAKEN', 'CORAL REEF', 'JELLYFISH', 'TRENCH', 'SUNKEN', 'BARNACLE', 'LEVIATHAN', 'TIDE POOL', 'SEA GLASS', 'RIPTIDE', 'NAUTILUS', 'BIOGLOW', 'MANTA', 'WRECK', 'SIREN', 'UNDERTOW', 'BLUE HOLE'], 0x3adfd0, [0x3adfd0, 0x2a6aff], ['DEEP', 'GLUB']],
    ['space', 'SPACE CAKE', null, [265, 60, 4, 40], 310, ['LIFT OFF', 'ZERO GRAVITY', 'ORBITAL', 'MOON ROCK', 'STARDUST', 'COMET', 'NEBULA HAZE', 'BLACK HOLE', 'ASTEROID', 'GALAXY BRAIN', 'RED PLANET', 'SATELLITE', 'COSMIC KUSH', 'LIGHT YEAR', 'WARP SPEED', 'SPACE WALK', 'CRATER', 'PULSAR', 'STARSHIP'], 0xc070ff, [0xc070ff, 0xffffff], ['SPACE', 'ZERO G']],
    ['arcade', 'ARCADE BURNOUT', null, [0, 0, 6, 30], 50, ['HIGH SCORE', 'GAME OVER', 'PIXEL PUFF', 'TOKEN', 'CONTINUE', 'BOSS FIGHT', 'PLAYER TWO', 'COMBO', 'LEVEL UP', 'POWER UP', 'BONUS STAGE', 'CHEAT CODE', 'INSERT COIN', 'EXTRA LIFE', '8 BIT', 'JOYSTICK', 'SPEED RUN', 'KILL SCREEN', 'ATTRACT MODE'], 0xffe14d, [0xffe14d, 0xff3a6a], ['1UP', 'K.O.']],
    ['street', 'STREET ART', null, [0, 0, 10, 60], 0, ['TAG LINE', 'THROW UP', 'WILDSTYLE', 'BOMBER', 'SPRAY CAN', 'DRIP', 'WHEATPASTE', 'BACK ALLEY', 'MURAL', 'STENCIL', 'FAT CAP', 'SUBWAY', 'BLOCK PARTY', 'CORNER STORE', 'FIRE ESCAPE', 'BURNER', 'PIECE', 'BRICK WALL', 'NIGHT CREW'], 0xff3a3a, [0xff3a3a, 0x3ad8ff], ['TAG', 'DRIP']],
    ['munchies', 'MUNCHIES', null, [30, 75, 35, 80], 340, ['GLAZED', 'PIZZA NIGHT', 'NACHO', 'SPRINKLES', 'GUMMY', 'CHOCO CHIP', 'TACO RUN', 'SOUR CANDY', 'MILKSHAKE', 'POPCORN', 'CHEESE PUFF', 'FRIED', 'COOKIE DOUGH', 'SODA POP', 'LATE NIGHT', 'DRIVE THRU', 'SNACK ATTACK', 'BIRTHDAY CAKE', 'CEREAL'], 0xffb03a, [0xffb03a, 0xff6ad0], ['YUM', 'SNAX']],
    ['trip', 'TRIP TONIC', null, [0, 85, 25, 70], 180, ['KALEIDO', 'MELTDOWN', 'TIE DYE', 'FRACTAL', 'LAVA LAMP', 'THIRD EYE', 'MUSHROOM CAP', 'COLOUR STORM', 'WAVY', 'SPIRAL', 'DREAMSTATE', 'PRISM BREAK', 'MIND MELT', 'AURA', 'DOOR OF PERCEPTION', 'PEAK', 'CHAKRA', 'TRAILS', 'ASTRAL'], 0xff5aff, [0xff5aff, 0x5affd0], ['TRIP', 'WOAH']]];
  const packs = [];
  for (const [pid, pname, months, [h, s, l0, l1], ah, names, tcol, kcols, stx] of PK) {
    const rain = pid === 'trip' || pid === 'arcade' || pid === 'street', P = n => { const c = []; for (let i = 0; i < n; i++) { const hh = rain ? rnd() * 360 : h + (rnd() - 0.5) * 50; c.push(hsl(hh, s ? s * (0.7 + rnd() * 0.4) : (rain ? 85 : 8), l0 + (l1 - l0) * (i / Math.max(1, n - 1)))); } c[n - 1] = hsl(ah + (rain ? rnd() * 360 : 0), 90, 58); return c.sort(() => rnd() - 0.5); };
    const items = [], rs = [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3];   // 5 common, 6 rare, 5 epic, 3 legendary
    const kinds = ['camo', 'camo', 'camo', 'camo', 'camo', 'camo', 'camo', 'skin', 'skin', 'skin', 'skin', 'charm', 'charm', 'charm', 'charm', 'sticker', 'sticker', 'banner', 'banner'];
    let firstCamo = null;
    names.forEach((n, i) => { const kind = kinds[(i * 7) % 19], r = rs[i], base = { id: 'pk_' + pid + '_' + slug(n), name: n, kind, r, ev: pid, pack: pid };
      if (kind === 'camo') { const c = P(4), gx = { t: pick(CP)[0], c }; if (r >= 2) gx.glowIdx = 3; firstCamo = firstCamo || base.id; items.push(add(Object.assign(base, { g: gx, m: r >= 2 ? { anim: pick(['pulse', 'scroll', 'twinkle']), emis: r === 3 ? 2 : 1.4 } : undefined }))); }
      else if (kind === 'skin') { const [t, , m0] = pick(FP), c = P(3); items.push(add(Object.assign(base, { g: { t, c, dense: 0.04, nebula: c[2] }, m: Object.assign({}, m0, r >= 2 ? { anim: 'pulse', emis: 1.6 } : {}) }))); }
      else if (kind === 'charm') { const [t] = pick(SH); items.push(add(Object.assign(base, { g: { t, c: P(3), spin: r >= 2 ? 1 : undefined, glowEyes: t === 'skull' ? 1 : undefined } }))); }
      else if (kind === 'sticker') { const c = P(2).map(hx), tx = stx[i % 2]; items.push(add(Object.assign(base, { g: { t: 'sticker', d: i % 2 ? pick(EM) : 'text', c: [c[0], c[1]], txt: i % 2 ? undefined : tx } }))); }
      else { const c = P(3).map(hx); items.push(add(Object.assign(base, { g: firstCamo && i % 2 ? { t: 'pat', pat: firstCamo, c, em: [pick(EM), c[2], c[0]] } : { t: pick(BS)[0], c, em: [pick(EM), c[2], c[0], stx[0]] } }))); } });
    const fc = P(4), fin = add({ id: 'pk_' + pid + '_master', name: pname + ' MASTER', kind: 'skin', r: 3, ev: pid, pack: pid, fin: 1, g: { t: pick(['holo', 'plasma', 'circuit', 'marble']), c: fc, glow: fc[3], vein: 0.12 }, m: { anim: 'scroll', emis: 2.2, rough: 0.15, metal: 0.8 } });
    packs.push({ id: pid, name: pname, months, items, fin, tcol, kcols });
  }
  COS3 = { packs, n: out.length, items: out };
  return out.length;
}
/* ---------- the pack shop (1.2.120: earned by playing, opened one at a time, much cheaper than boxes)
   STASH PACKS: every match raises your pack chance (+2% after a loss, +1.5% after a win) and every win rolls it; getting one
   resets it to 2%, at 100% it is certain. Earned packs open on any event pack you choose. Buying a pull costs 250 DZ (the
   featured pack 190); the cheapest chance box is 500. Opening: click the pack, it shakes while its glow climbs the rarity
   colours up to the one inside, then it bursts open. Every pull is something you don't own yet. */
const PK3 = { cost: 250, base: 2, win: 1.5, loss: 2 };
function pk3Featured() { const P = COS3.packs, m = new Date().getMonth() + 1, ev = P.find(p => p.months && p.months.includes(m)); if (ev) return ev; const wk = Math.floor(Date.now() / (7 * 864e5)), rot = P.filter(p => !p.months); return rot[wk % rot.length]; }
function pk3Cost(p) { return pk3Featured() === p ? Math.round(PK3.cost * 0.75) : PK3.cost; }
function pk3Left(p) { return p.items.filter(c => !PROG.owned[c.id]); }
function pk3Roll(p) { const L = pk3Left(p); if (!L.length) return null; const w = L.map(c => [60, 27, 10, 3][c.r]); let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { if ((x -= w[i]) < 0) return L[i]; } return L[L.length - 1]; }
const pkHex = n => '#' + n.toString(16).padStart(6, '0');
const pk3Chance = () => (PROG.pkc == null ? PK3.base : PROG.pkc);
// after every finished match (won: true / false; null = a draw or a mode without a winner counts as a loss)
function pk3AfterMatch(won) {
  let c = pk3Chance(), got = false;
  if (won === true) { if (Math.random() * 100 < c || c >= 100) { got = true; PROG.pkt = (PROG.pkt | 0) + 1; c = PK3.base; } else c = Math.min(100, c + PK3.win); }
  else c = Math.min(100, c + PK3.loss);
  PROG.pkc = c; PK3.last = { got, chance: c, won: won === true }; try { saveProg(); } catch (e) {} return PK3.last;
}
const _pk3Xp = progMatchXP;
progMatchXP = function (won, partial) { const r = _pk3Xp.apply(this, arguments); try { if (!partial && r !== null && !(M && M.mode === 'range')) pk3AfterMatch(won === true || won > 0); } catch (e) {} return r; };
const _pk3Res = showResults;
showResults = function () { const r = _pk3Res.apply(this, arguments); setTimeout(() => { try { const L = PK3.last; PK3.last = null; const host = $('resMine'); if (!L || !host || $('pkRes')) return;
  host.insertAdjacentHTML('afterend', `<div id="pkRes" class="pk-res${L.got ? ' got' : ''}">${L.got ? '<b>STASH PACK EARNED</b><span>OPEN IT IN THE SHOP</span>' : `<b>STASH PACK CHANCE ${Math.round(L.chance * 10) / 10}%</b><span>${L.won ? 'NO PACK THIS TIME · ' : ''}+${L.won ? PK3.win : PK3.loss}% NEXT MATCH · WINS ROLL FOR A PACK</span>`}<i style="width:${L.got ? 100 : L.chance}%"></i></div>`); } catch (e) {} }, 60); return r; };
// buying or opening
function pk3Open(pid, free) {
  const p = COS3.packs.find(q => q.id === pid); if (!p) return; const it = pk3Roll(p), cost = pk3Cost(p); if (!it) return;
  if (free) return stpOpen(true); if (PROG.dz < cost) return; PROG.dz -= cost;
  PROG.owned[it.id] = Date.now(); PROG.boxes = (PROG.boxes | 0) + 1; PROG.drops.unshift({ id: it.id, gun: null, dup: false, t: Date.now() }); PROG.drops = PROG.drops.slice(0, 8);
  let fin = null; if (!pk3Left(p).length && !PROG.owned[p.fin.id]) { PROG.owned[p.fin.id] = Date.now(); fin = p.fin; }
  saveProg(); pk3Reveal(p, it, fin);
}
function pk3Reveal(p, it, fin, dup) {
  const old = $('pkOv'); if (old) old.remove(); const ov = document.createElement('div'); ov.id = 'pkOv'; if (p.stash) ov.classList.add('stash'); ov.style.setProperty('--pc', pkHex(p.tcol));
  ov.innerHTML = `<div class="pko-in"><small>${p.name}</small>${p.stash ? `<button class="pko-pack sjw" data-act="rw-pkcrack">${sjHtml()}<span class="pko-rays"></span></button><div class="pko-tip">CLICK THE JAR TO OPEN IT</div>` : `<button class="pko-pack" data-act="rw-pkcrack"><span class="pko-lid"></span><span class="pko-body"><b>${p.name}</b><em>EVENT BUNDLE</em></span><span class="pko-rays"></span></button><div class="pko-tip">CLICK THE PACK TO OPEN IT</div>`}
<div class="pko-res hide" style="--rc:${RAR[it.r].col}"><small>${RAR[it.r].name} ${kindName(it)}</small><div class="pko-big"><img src="${swatchUrl(it.id)}" alt=""></div><b>${it.name}</b><span>${p.stash ? (dup ? `DUPLICATE · <b class="pko-dz">+${dup} DZ</b>` : 'NEW ITEM') : `${p.items.length - pk3Left(p).length} / ${p.items.length} OF ${p.name}`}</span>
${fin ? `<div class="pko-fin" style="--rc:${RAR[3].col}"><img src="${swatchUrl(fin.id)}" alt=""><span>PACK COMPLETE · <b>${fin.name}</b> UNLOCKED</span></div>` : ''}
<div class="pko-acts"><button class="btn primary" data-act="rw-pkeq">EQUIP</button><button class="btn" data-act="rw-pkclose">OK</button></div></div></div>`;
  document.body.appendChild(ov); PK3.cur = { it, fin, cracked: false }; try { sfx.ui(); } catch (e) {} setTimeout(() => focusFirst('#pkOv .pko-pack'), 30);
}
function pk3Crack() {
  const ov = $('pkOv'), C = PK3.cur; if (!ov || !C || C.cracked) return; C.cracked = true; ov.classList.add('shake'); const pack = ov.querySelector('.pko-pack'), steps = [];
  for (let r = 0; r <= C.it.r; r++) steps.push(r); let i = 0;
  const step = () => { if (i < steps.length) { pack.style.setProperty('--gc', RAR[steps[i]].col); ov.dataset.r = steps[i]; try { sfx.click && sfx.click(); } catch (e) {} i++; setTimeout(step, 520); return; }
    ov.classList.remove('shake'); ov.classList.add('open'); try { (C.it.r >= 2 ? sfx.streak : sfx.ui)(); } catch (e) {}
    setTimeout(() => { const r = ov.querySelector('.pko-res'); pack.style.display = 'none'; if (r) r.classList.remove('hide'); focusFirst('#pkOv .pko-acts .btn'); }, ov.classList.contains('stash') ? 1500 : 450); };
  step();
}
function pk3Equip() {
  const C = PK3.cur; if (!C) return; const it = C.it;
  if (it.kind === 'camo' || it.kind === 'skin') { if (!equipCamoAll(it.id, C.gun)) { try { toast2('EQUIP ' + it.name + ' ON ITS GUN IN THE LOCKER'); } catch (e) {} pk3Close(); return; } }
  else if (it.kind === 'charm') { PROG.chm = PROG.chm || { all: null, guns: {} }; PROG.chm.all = it.id; }
  else if (it.kind === 'sticker') { PROG.stk = PROG.stk || { all: null, guns: {} }; PROG.stk.all = it.id; }
  else if (it.kind === 'banner') PROG.banner = it.id;
  saveProg(); try { toast2(it.name + ' EQUIPPED'); } catch (e) {} pk3Close();
}
function pk3Close() { const o = $('pkOv'); if (o) o.remove(); PK3.cur = null; if (curScreen === 'rewards') { renderRewards(); focusFirst('.stp [data-act^="rw-stp"]:not([disabled]), .pk3 [data-act^="rw-pk"]'); } }
function pk3Html() {
  const F = pk3Featured();
  return `<div class="pk3"><div class="pk3-h"><small>EVERY PULL IS NEW · FINISH ONE FOR ITS MASTER FINISH · OWN ANY ITEM FOR ITS TRACER + KILL EFFECT</small></div><div class="pk3-row">` + COS3.packs.map(p => {
    const got = p.items.length - pk3Left(p).length, done = !pk3Left(p).length, cost = pk3Cost(p), feat = p === F;
    return `<div class="pk3-c${feat ? ' feat' : ''}${done ? ' done' : ''}" style="--pc:${pkHex(p.tcol)}"><div class="pk3-art">${p.items.slice(0, 4).map(c => `<img src="${swatchUrl(c.id)}" alt="">`).join('')}</div>${feat ? '<em>FEATURED · 25% OFF</em>' : ''}<b>${p.name}</b>
<span class="pk3-bar"><i style="width:${got / p.items.length * 100}%"></i></span><small>${got} / ${p.items.length}${PROG.owned[p.fin.id] ? ' · MASTER ✓' : ''}</small>
<div class="pk3-b"><button class="btn${done ? '' : ' primary'}" data-act="rw-pk-${p.id}"${done || PROG.dz < cost ? ' disabled' : ''}>${done ? 'COMPLETE' : `PULL · ${dzIcon()}${cost.toLocaleString()}`}</button><button class="btn" data-act="rw-pks-${p.id}">CONTENTS</button></div></div>`; }).join('') + `</div></div>`;
}
/* ---------- THE STASH PACK (1.2.127, the owner: "make the packs like the ones in R6"): one pack for everything in the shop.
   Earned by playing (the chance above) or bought for DZ; a random item: COMMON 60% / RARE 27% / EPIC 10% / LEGENDARY 3%;
   a duplicate pays DZ back (RAR refund). Opened with the same crack-open overlay. */
/* the STASH PACK is a glass stash jar: navy screw lid, buds inside, a navy STASH label and a round seal (our own design) */
function sjHtml(tag) {
  return `<span class="sj"><span class="sj-smoke">${'<i></i>'.repeat(7)}</span><span class="sj-beam"></span><span class="sj-lid"><b>STASH</b></span><span class="sj-body"><span class="sj-buds"></span><span class="sj-label"><small>PREMIUM FLOWER</small><b>STASH</b></span><span class="sj-shine"></span></span>
<span class="sj-seal"><small>STASH PACK</small><b>1 PULL</b><small>ANY ITEM</small></span>${tag ? `<span class="sj-tag">${tag}</span>` : ''}</span>`;
}
const STP = { cost: 900, odds: [40, 38, 16, 6], p: { id: 'stash', name: 'STASH PACK', tcol: 0x5dff7a, items: [], stash: true } };
function stpPool(r) { return BOX_POOL.filter(c => c.r === r && c.kind !== 'sticker'); }
// premium packs never give a duplicate: the rolled rarity's unowned items, else the next rarity up (then down) that has one
function stpPick(odds) { let x = Math.random() * 100, r = 0; for (; r < 3; r++) { if ((x -= odds[r]) < 0) break; } while (!odds[r] && r < 3) r++;
  const lo = odds.findIndex(o => o > 0), order = [r]; for (let k = r + 1; k <= 3; k++) order.push(k); for (let k = r - 1; k >= lo; k--) order.push(k);
  for (const k of order) { const L = stpPool(k).filter(c => !PROG.owned[c.id]); if (L.length) return L[(Math.random() * L.length) | 0]; }
  const L = stpPool(r); return L[(Math.random() * L.length) | 0]; }
function stpRoll() { return stpPick(STP.odds); }
function stpOpen(free) {
  if (free) { if (!(PROG.pkt > 0)) return; } else if (PROG.dz < STP.cost) return;
  const it = stpRoll(); if (!it) return; if (free) PROG.pkt--; else PROG.dz -= STP.cost;
  const dup = PROG.owned[it.id] ? RAR[it.r].refund : 0; if (dup) PROG.dz += dup; else PROG.owned[it.id] = Date.now();
  PROG.boxes = (PROG.boxes | 0) + 1; PROG.drops.unshift({ id: it.id, gun: null, dup: !!dup, t: Date.now() }); PROG.drops = PROG.drops.slice(0, 8);
  saveProg(); pk3Reveal(STP.p, it, null, dup);
}
function stpHtml() {
  const tok = PROG.pkt | 0, ch = pk3Chance(), all = BOX_POOL.filter(c => c.kind !== 'sticker'), own = all.filter(c => PROG.owned[c.id]).length;
  return `<div class="stp"><div class="stp-pack">${sjHtml(tok ? tok + ' TO OPEN' : '')}</div>
<div class="stp-t"><small>THE STASH PACK</small><b>ONE PACK · EVERY ITEM IN THE SHOP</b><div class="stp-prem"><span>PREMIUM</span><span>NEVER A DUPLICATE</span><span>BETTER ODDS THAN BULK CASES</span><span>3D OPENING</span></div><p>EARN THEM BY PLAYING: EVERY LOSS ADDS ${PK3.loss}%, EVERY WIN ${PK3.win}% AND ROLLS FOR A PACK. EVERY PULL IS AN ITEM YOU DON'T HAVE YET.</p>
<div class="stp-earn"><b>${tok}</b><span>PACK${tok === 1 ? '' : 'S'} TO OPEN</span><i><u style="width:${ch}%"></u></i><span>NEXT PACK CHANCE ${Math.round(ch * 10) / 10}%</span></div>
<div class="stp-odds">${STP.odds.map((o, r) => `<span style="--rc:${RAR[r].col}"><b>${o}%</b>${RAR[r].name}</span>`).join('')}</div>
<div class="stp-b"><button class="sh-b${tok ? '' : ' ghost'}" data-act="rw-stp-open"${tok ? '' : ' disabled'}>OPEN${tok ? ' · ' + tok : ''}</button><button class="sh-b${tok ? ' ghost' : ''}" data-act="rw-stp-buy"${PROG.dz < STP.cost ? ' disabled' : ''}>BUY · ${dzIcon()}${STP.cost}</button><span class="sh-note">${own} / ${all.length} COLLECTED</span></div></div></div>`;
}
function pk3Contents(pid) {
  const p = COS3.packs.find(q => q.id === pid); if (!p) return; const old = $('boxSee'); if (old) old.remove(); const ov = document.createElement('div'); ov.id = 'boxSee';
  ov.innerHTML = `<div class="bs-in" style="--bc:${pkHex(p.tcol)}"><div class="bs-h"><div><small>EVENT PACK</small><b>${p.name}</b></div><span>${dzIcon()}${pk3Cost(p).toLocaleString()}</span><button class="btn" data-act="rw-see-close">CLOSE</button></div><div class="bs-body"><div class="bs-grid">` +
    p.items.concat([p.fin]).map(c => `<div class="bs-t${PROG.owned[c.id] ? ' own' : ''}" style="--rc:${RAR[c.r].col}"><img src="${swatchUrl(c.id)}" alt=""><b>${c.name}</b><small>${RAR[c.r].name} ${kindName(c)}${c.fin ? ' · FINISH THE PACK' : ''}${PROG.owned[c.id] ? ' · OWNED' : ''}</small></div>`).join('') + `</div></div></div>`;
  document.body.appendChild(ov); setTimeout(() => focusFirst('#boxSee button'), 30);
}
const _pk3Render = renderRewards;
renderRewards = function () { const r = _pk3Render.apply(this, arguments); try { const b = $('rwBox'); if (b && COS3) b.insertAdjacentHTML('afterbegin', stpHtml()); } catch (e) { reportError(e); } return r; };
const _pk3Act = lockerAct;
lockerAct = function (act) {
  let m = /^rw-pk-(\w+)$/.exec(act); if (m) { pk3Open(m[1], false); return true; }
  m = /^rw-pkf-(\w+)$/.exec(act); if (m) { pk3Open(m[1], true); return true; }
  m = /^rw-pks-(\w+)$/.exec(act); if (m) { pk3Contents(m[1]); return true; }
  if (act === 'rw-stp-open') { stpOpen(true); return true; }
  if (act === 'rw-stp-buy') { stpOpen(false); return true; }
  if (act === 'rw-pkcrack') { pk3Crack(); return true; }
  if (act === 'rw-pkeq') { pk3Equip(); return true; }
  if (act === 'rw-pkclose') { pk3Close(); return true; }
  m = /^lk-3r(\d|a)$/.exec(act); if (m) { LK.rf = m[1] === 'a' ? null : +m[1]; renderLocker(); return true; }
  if (act === 'lk-3new') { LK.newOnly = !LK.newOnly; renderLocker(); return true; }
  return _pk3Act.apply(this, arguments);
};
/* ---------- tracers + kill effects from the packs */
(() => { try { for (const p of COS3.packs) { TRACERS.push({ id: 'pk_' + p.id, n: p.name, col: p.tcol, need: 'pack:' + p.id }); KILLFX.push({ id: 'pk_' + p.id, n: p.name, need: 'pack:' + p.id, cols: p.kcols }); } } catch (e) {} })();
const _pk3Ok = styleOk;
styleOk = function (need) { if (typeof need === 'string' && need.startsWith('pack:')) { const p = COS3.packs.find(q => q.id === need.slice(5)); return !!p && p.items.concat([p.fin]).some(c => PROG.owned[c.id]); } return _pk3Ok.apply(this, arguments); };
function pk3Need(need) { const p = COS3.packs.find(q => q.id === need.slice(5)); return 'ANY ' + (p ? p.name : '') + ' ITEM'; }
const _pk3Kfx = kfxBurst;
kfxBurst = function (e) { const r = _pk3Kfx.apply(this, arguments); try { const id = PROG.kfx || ''; if (!id.startsWith('pk_') || !e || !e.group || !styleOk('pack:' + id.slice(3))) return r; const K = KILLFX.find(k => k.id === id); const p = e.group.position;
  for (let i = 0; i < 7; i++) puff(p.x + rnd(-0.5, 0.5), p.y + 1 + Math.random() * 0.6, p.z + rnd(-0.5, 0.5), { color: K.cols[i % 2], size: 0.22 + Math.random() * 0.2, grow: 0.8, life: 0.9, vy: 1.1, op: 0.85 }); } catch (err) {} return r; };
/* ---------- the locker: search, rarity filter, NEW */
const _pk3Lk = renderLocker;
renderLocker = function () {
  const r = _pk3Lk.apply(this, arguments);
  try { if (LK.view === 'guns') return r; const f = $('lkFilters'); if (!f || f.querySelector('.lk3')) return r;
    f.insertAdjacentHTML('beforeend', `<span class="lk3"><input id="lk3q" placeholder="SEARCH" value="${(LK.q || '').replace(/"/g, '')}" autocomplete="off"><button class="cod-tab${LK.rf == null ? ' on' : ''}" data-act="lk-3ra">ALL</button>${[0, 1, 2, 3].map(i => `<button class="cod-tab${LK.rf === i ? ' on' : ''}" data-act="lk-3r${i}" style="color:${RAR[i].col}">${RAR[i].name}</button>`).join('')}<button class="cod-tab${LK.newOnly ? ' on' : ''}" data-act="lk-3new">NEW</button><em id="lk3n"></em></span>`);
    const q = $('lk3q'); q.oninput = () => { LK.q = q.value; lk3Filter(); }; q.onkeydown = ev => ev.stopPropagation(); lk3Filter(); } catch (e) { reportError(e); }
  return r;
};
function lk3Filter() {
  const q = (LK.q || '').trim().toUpperCase(), seen = PROG.seen || (PROG.seen = {}); let shown = 0, tot = 0;
  for (const t of document.querySelectorAll('#lkGrid [data-lk]')) { const c = COS[t.dataset.lk]; if (!c) continue; tot++;
    const isNew = !seen[c.id] && PROG.owned[c.id] && PROG.owned[c.id] > 1; t.classList.toggle('lk3-new', !!isNew);
    const ok = (!q || c.name.includes(q)) && (LK.rf == null || c.r === LK.rf) && (!LK.newOnly || isNew); t.style.display = ok ? '' : 'none'; if (ok) shown++; }
  const n = $('lk3n'); if (n) n.textContent = `${shown} / ${tot}`;
}
// picking a tile marks it seen
document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('#lkGrid [data-lk]'); if (t) { (PROG.seen || (PROG.seen = {}))[t.dataset.lk] = 1; t.classList.remove('lk3-new'); try { saveProg(); } catch (e) {} } }, true);
(() => { const st = document.createElement('style'); st.textContent = `
.stp{display:flex;gap:28px;align-items:center;padding:18px 22px;margin-bottom:14px;border:1px solid rgba(93,255,122,.35);border-radius:10px;background:radial-gradient(circle at 15% 50%,rgba(93,255,122,.18),transparent 55%),#0f1424;--pc:#5dff7a;--gc:#5dff7a}
.stp-pack{position:relative;width:180px;height:215px;flex:none;display:flex;justify-content:center}.stp-pack .pko-body{inset:32px 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:0 8px}.stp-pack .pko-lid{top:14px}.stp-t{display:flex;flex-direction:column;gap:8px;flex:1}.stp-t>small{color:#5dff7a;letter-spacing:.3em;font-size:11px}
.stp-t>b{font-size:24px;letter-spacing:.06em}.stp-t p{margin:0;font-size:12px;opacity:.75;letter-spacing:.04em}.stp-earn{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center;max-width:420px}.stp-earn b{grid-row:span 2;font-size:30px;color:#5dff7a}
.stp-earn span{font-size:11px;letter-spacing:.1em;opacity:.8}.stp-earn i{display:block;height:5px;background:rgba(255,255,255,.12)}.stp-earn u{display:block;height:100%;background:#5dff7a}
.stp-odds{display:flex;gap:8px;flex-wrap:wrap}.stp-odds span{border:1px solid var(--rc);border-radius:5px;padding:5px 10px;font-size:11px;letter-spacing:.08em;display:flex;flex-direction:column;color:var(--rc)}.stp-odds b{font-size:16px}.stp-odds small{opacity:.7;color:#ccd}
.stp-b{display:flex;gap:10px;align-items:center}.stp-prem{display:flex;gap:6px;flex-wrap:wrap}.stp-prem span{font-size:10px;letter-spacing:.14em;padding:3px 8px;border-radius:3px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#dfe6f2}.stp-prem span:first-child{background:linear-gradient(90deg,#5dff7a,#4aa3ff,#b36bff);color:#071018;border:0;font-weight:800}
.stp,.sjp{position:relative;overflow:hidden}.stp::after,.sjp::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.07) 50%,transparent 60%) -100% 0/250% 100% no-repeat;animation:stpSheen 5s ease-in-out infinite}@keyframes stpSheen{0%,60%{background-position:150% 0}100%{background-position:-100% 0}}.stp-b .sh-b{min-width:150px}.pko-dz{color:#5dff7a}
.sjw{--gc:#5dff7a}.sj{position:relative;display:block;width:200px;height:236px;filter:drop-shadow(0 0 22px color-mix(in srgb,var(--gc) 55%,transparent))}
.sj-lid{position:absolute;left:10px;right:10px;top:0;height:64px;border-radius:16px 16px 7px 7px;z-index:3;display:flex;align-items:center;justify-content:center;transform-origin:50% 100%;
 background:linear-gradient(180deg,rgba(255,255,255,.14),transparent 30%),repeating-linear-gradient(90deg,rgba(0,0,0,.0) 0 7px,rgba(0,0,0,.18) 7px 8px) 0 52px/100% 12px no-repeat,linear-gradient(90deg,#0d1830,#2a4670 28%,#1b3052 62%,#0b1428);box-shadow:inset 0 -5px 0 rgba(0,0,0,.4),0 4px 8px rgba(0,0,0,.4)}
.sj-lid b{font-size:13px;letter-spacing:.55em;color:rgba(150,180,225,.55);text-shadow:0 1px 0 rgba(0,0,0,.6);margin-left:.55em}
.sj-body{position:absolute;left:6px;right:6px;top:58px;bottom:0;border-radius:8px 8px 24px 24px;overflow:hidden;z-index:2;border:1px solid rgba(255,255,255,.28);
 background:linear-gradient(90deg,rgba(255,255,255,.22),rgba(255,255,255,.05) 18%,rgba(255,255,255,.02) 72%,rgba(255,255,255,.18)),rgba(190,210,230,.08)}
.sj-buds{position:absolute;inset:0;background:
 radial-gradient(ellipse 9px 7px at 10% 12%,#9bbf55,#5e7d26 70%,transparent 72%),radial-gradient(ellipse 11px 8px at 24% 6%,#86aa45,#4f6c1f 70%,transparent 72%),radial-gradient(ellipse 8px 10px at 37% 14%,#a3c45e,#5a7a25 70%,transparent 72%),
 radial-gradient(ellipse 12px 8px at 52% 7%,#8db04b,#4d6a1e 70%,transparent 72%),radial-gradient(ellipse 9px 9px at 66% 13%,#9cbc57,#587822 70%,transparent 72%),radial-gradient(ellipse 11px 7px at 80% 6%,#88ab47,#4f6c1f 70%,transparent 72%),
 radial-gradient(ellipse 9px 8px at 93% 13%,#a0c05a,#5c7b24 70%,transparent 72%),radial-gradient(ellipse 12px 9px at 8% 90%,#8db04b,#4b671d 70%,transparent 72%),radial-gradient(ellipse 10px 10px at 22% 96%,#a3c45e,#56751f 70%,transparent 72%),
 radial-gradient(ellipse 13px 9px at 38% 89%,#88ab47,#4a661c 70%,transparent 72%),radial-gradient(ellipse 10px 8px at 54% 96%,#9cbc57,#55741f 70%,transparent 72%),radial-gradient(ellipse 12px 10px at 70% 90%,#8db04b,#4b671d 70%,transparent 72%),
 radial-gradient(ellipse 10px 8px at 86% 96%,#a0c05a,#587822 70%,transparent 72%),radial-gradient(ellipse 9px 9px at 97% 88%,#86aa45,#4f6c1f 70%,transparent 72%),
 linear-gradient(#3e5a1a,#2f4613 30%,#2f4613 70%,#3e5a1a);opacity:.95}
.sj-buds::after{content:'';position:absolute;inset:0;background:radial-gradient(circle,rgba(255,250,230,.8) 0 .8px,transparent 1.2px) 0 0/7px 6px,radial-gradient(circle,rgba(230,130,40,.9) 0 1px,transparent 1.4px) 3px 2px/13px 11px;opacity:.3}
.sj-label{position:absolute;left:0;right:0;top:30%;height:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
 background:linear-gradient(90deg,#0b1730,#1c3254 40%,#13254a 75%,#0a142a);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 -1px 0 rgba(0,0,0,.5)}
.sj-label small{font-size:11px;font-weight:800;letter-spacing:.08em;color:#9cc4ff}.sj-label b{font-size:34px;font-weight:900;letter-spacing:.2em;color:#fff;margin-left:.2em;line-height:1}
.sj-shine{position:absolute;left:12%;top:0;bottom:0;width:9%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.28),transparent);opacity:.8}
.sj-seal{position:absolute;right:-12px;top:66px;z-index:4;width:76px;height:76px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#0e1d38;
 background:radial-gradient(circle at 35% 30%,#fff3c4,#f2d27a 55%,#d7aa45);border:3px solid #0e1d38;box-shadow:0 0 0 3px var(--gc),0 3px 10px rgba(0,0,0,.5);transform:rotate(-8deg)}
.sj-seal small{font-size:7.5px;font-weight:800;letter-spacing:.08em}.sj-seal b{font-size:15px;font-weight:900;line-height:1.1}
.sj-tag{position:absolute;left:50%;bottom:-12px;transform:translateX(-50%);z-index:5;background:#5dff7a;color:#06130a;font-size:11px;font-weight:800;letter-spacing:.12em;padding:3px 10px;border-radius:4px;white-space:nowrap}
.sj-beam{position:absolute;left:18%;right:18%;top:30px;height:0;z-index:1;background:linear-gradient(0deg,var(--gc),transparent);opacity:0;filter:blur(6px)}
.sj-smoke{position:absolute;left:0;right:0;top:40px;height:0;z-index:5;pointer-events:none}.sj-smoke i{position:absolute;left:50%;top:0;width:46px;height:46px;margin-left:-23px;border-radius:50%;opacity:0;
 background:radial-gradient(circle,rgba(210,240,210,.75),rgba(150,200,150,.25) 55%,transparent 70%)}
#pkOv.stash .pko-pack{width:auto;height:auto;border:0;outline:none;background:none;box-shadow:none}#pkOv.stash .pko-pack:focus-visible .sj-label{box-shadow:0 0 0 2px #fff}#pkOv.stash.shake .pko-pack{animation:sjTwist .16s infinite}@keyframes sjTwist{0%,100%{transform:rotate(0)}30%{transform:rotate(-2.5deg) translateY(-2px)}70%{transform:rotate(2.5deg)}}
#pkOv.stash.open .pko-pack{transform:none;opacity:1}#pkOv.stash.open .sj-lid{animation:sjUnscrew 1s cubic-bezier(.4,.1,.3,1) forwards}
@keyframes sjUnscrew{0%{transform:none}18%{transform:translateY(-4px) rotate(-6deg) scaleX(.97)}36%{transform:translateY(-10px) rotate(5deg) scaleX(.95)}54%{transform:translateY(-18px) rotate(-7deg)}100%{transform:translate(-120px,-260px) rotate(-55deg);opacity:0}}
#pkOv.stash.open .sj-beam{animation:sjBeam 1.2s .35s ease-out forwards}@keyframes sjBeam{0%{height:0;top:30px;opacity:0}40%{opacity:.9}100%{height:420px;top:-390px;opacity:0}}
#pkOv.stash.open .sj-smoke i{animation:sjPuff 1.3s ease-out forwards}@keyframes sjPuff{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:.85}100%{opacity:0;transform:translate(var(--dx),-170px) scale(2.6)}}
.sj-smoke i:nth-child(1){--dx:-70px;animation-delay:.3s!important}.sj-smoke i:nth-child(2){--dx:-30px;animation-delay:.38s!important}.sj-smoke i:nth-child(3){--dx:10px;animation-delay:.34s!important}.sj-smoke i:nth-child(4){--dx:50px;animation-delay:.42s!important}
.sj-smoke i:nth-child(5){--dx:80px;animation-delay:.5s!important}.sj-smoke i:nth-child(6){--dx:-50px;animation-delay:.55s!important}.sj-smoke i:nth-child(7){--dx:25px;animation-delay:.6s!important}
#pkOv.stash .pko-rays{z-index:0}#pkOv.stash .pko-pack .sj{transform:scale(1.4);margin:50px 40px 40px}.stp-pack .sj{transform:scale(.82);transform-origin:50% 40%}
.pk3{margin-top:14px}.pk3-h{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.pk3-earn{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center;min-width:300px}.pk3-earn b{grid-row:span 2;font-size:28px;color:#5dff7a}.pk3-earn span{font-size:11px;letter-spacing:.06em}
.pk3-earn i{display:block;height:5px;background:rgba(255,255,255,.12)}.pk3-earn u{display:block;height:100%;background:#5dff7a}
.pk-res{margin:10px auto 0;max-width:520px;padding:8px 12px;border:1px solid rgba(255,255,255,.15);background:rgba(0,0,0,.35);position:relative;overflow:hidden;text-align:center}
.pk-res b{display:block;letter-spacing:.08em}.pk-res span{font-size:11px;opacity:.75;letter-spacing:.05em}.pk-res i{position:absolute;left:0;bottom:0;height:3px;background:#5dff7a}
.pk-res.got{border-color:#5dff7a;box-shadow:0 0 18px rgba(93,255,122,.35)}.pk-res.got b{color:#5dff7a}
#pkOv{position:fixed;inset:0;z-index:300;background:radial-gradient(circle at 50% 45%,rgba(20,24,20,.92),rgba(0,0,0,.96));display:flex;align-items:center;justify-content:center}
.pko-in{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}.pko-in>small{letter-spacing:.3em;opacity:.7}
.pko-pack{--gc:#a7b0b6;position:relative;width:220px;height:280px;border:0;padding:0;background:none;cursor:pointer;transition:transform .5s,opacity .4s}
.pko-body{position:absolute;inset:40px 0 0;background:linear-gradient(160deg,color-mix(in srgb,var(--pc) 55%,#111),#0d0f0e 70%);border:2px solid var(--gc);box-shadow:0 0 30px var(--gc),inset 0 0 40px rgba(0,0,0,.6);display:flex;flex-direction:column;justify-content:center;gap:6px;transition:box-shadow .3s,border-color .3s}
.pko-body b{font-size:20px;letter-spacing:.08em;color:#fff}.pko-body em{font-style:normal;font-size:11px;letter-spacing:.3em;color:var(--pc)}
.pko-lid{position:absolute;left:-6px;right:-6px;top:20px;height:36px;background:linear-gradient(#2a2d2b,#151716);border:2px solid var(--gc);transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .45s;z-index:2}
.pko-rays{position:absolute;left:50%;top:50%;width:10px;height:10px;border-radius:50%;background:var(--gc);opacity:0;transform:translate(-50%,-50%);transition:all .45s}
#pkOv.shake .pko-pack{animation:pkoShake .12s infinite}@keyframes pkoShake{0%{transform:translate(0,0) rotate(0)}25%{transform:translate(-3px,1px) rotate(-1.5deg)}75%{transform:translate(3px,-1px) rotate(1.5deg)}}
#pkOv.open .pko-lid{transform:translateY(-160px) rotate(-18deg);opacity:0}#pkOv.open .pko-rays{width:900px;height:900px;opacity:.0;box-shadow:0 0 120px 60px var(--gc)}#pkOv.open .pko-pack{transform:scale(.6);opacity:.25;pointer-events:none}
#pkOv.open .pko-tip{display:none}.pko-tip{font-size:12px;letter-spacing:.2em;opacity:.7;animation:pkoBlink 1.2s infinite}@keyframes pkoBlink{50%{opacity:.25}}
.pko-res{display:flex;flex-direction:column;align-items:center;gap:6px;animation:pkoIn .45s ease-out}.pko-res.hide{display:none}@keyframes pkoIn{from{transform:scale(.6);opacity:0}}
.pko-res small{color:var(--rc);letter-spacing:.2em;font-weight:700}.pko-res>b{font-size:26px;letter-spacing:.06em}.pko-res>span{font-size:11px;opacity:.7;letter-spacing:.08em}
.pko-big{width:190px;height:190px;border:2px solid var(--rc);box-shadow:0 0 40px var(--rc);background:#0b0c0d}.pko-big img{width:100%;height:100%;object-fit:cover}
.pko-fin{display:flex;align-items:center;gap:8px;border:1px solid var(--rc);padding:6px 10px;background:rgba(0,0,0,.4)}.pko-fin img{width:40px;height:40px}.pko-fin span{font-size:12px}
.pko-acts{display:flex;gap:10px;margin-top:8px;justify-content:center}.pko-acts .btn{min-width:150px;text-align:center}.pk3-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px;margin-top:6px}
.pk3-c{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-top:3px solid var(--pc);padding:8px;display:flex;flex-direction:column;gap:4px;position:relative}
.pk3-c.feat{box-shadow:0 0 0 1px var(--pc),0 0 18px color-mix(in srgb,var(--pc) 35%,transparent)}.pk3-c.done{opacity:.7}
.pk3-c em{position:absolute;top:6px;right:6px;font-style:normal;font-size:10px;background:var(--pc);color:#000;padding:1px 5px;font-weight:700}
.pk3-art{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}.pk3-art img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:3px}
.pk3-c b{font-size:13px;letter-spacing:.05em}.pk3-bar{height:4px;background:rgba(255,255,255,.1)}.pk3-bar i{display:block;height:100%;background:var(--pc)}
.pk3-b{display:grid;grid-template-columns:1fr;gap:4px}.pk3-b .btn{font-size:10px;padding:5px 6px;letter-spacing:.06em;white-space:nowrap;overflow:hidden;min-width:0;text-overflow:ellipsis}
.lk3{display:inline-flex;gap:4px;align-items:center;margin-left:auto;flex-wrap:wrap}.lk3 input{background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.18);color:#fff;padding:4px 8px;width:130px;font:inherit;font-size:12px}
.lk3 .cod-tab{font-size:11px;padding:3px 7px}.lk3 em{font-style:normal;font-size:11px;opacity:.65;min-width:56px}
.lk-t.lk3-new::after{content:'NEW';position:absolute;top:3px;left:3px;font-size:9px;background:#5dff7a;color:#000;padding:0 3px;font-weight:700}.lk-t{position:relative}`; document.head.appendChild(st); })();
