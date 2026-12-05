// 1.2.157: gun prestige + leaf counter, build likes, range drills, part compare, more soldier looks, look online + killer
// picture, the cat in the lobby sets + its name, lobby weather, the jukebox, HORDE / PROP HUNT fly-ins, team awards, weekly recap.
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', bad = [], info = {}, only = (process.env.PART || '').split(',').filter(Boolean), on = k => !only.length || only.includes(k);
  const shot = n => p.screenshot({ path: path.join(out, 'p157_' + n + '.png') });
  await p.setViewportSize({ width: 1600, height: 900 });
  const skip = () => p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(SKIP|LATER)/.test(b.textContent.trim())) b.click(); });
  const toLobby = async () => { await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(1500); await skip();
    await p.evaluate(() => { const t = document.querySelector('.cod-tile.primary'); t && t.click(); }); await p.waitForTimeout(3500); await skip(); await p.waitForTimeout(800); };
  await X(p, () => { S.sqvox = false; });
  // ---------------- guns
  if (on('guns')) {
    info.pres = await X(p, () => {
      const id = 'kv47', st = grindStat(id); st.k = gsNeed(20) + 3; const L0 = gsLevel(id); const r = gp3Prestige(id);
      return { L0, r: r && r.n, L1: gsLevel(id), pres: gp3Pres(id), charm: !!PROG.owned.gp_ch_1, lock: slotsFor(ARM[id]).flatMap(s => attFor(ARM[id], s)).some(a => gsLocked(ARM[id], a)), raw: grindStat(id).k };
    });
    if (info.pres.L0 !== 20 || info.pres.pres !== 1 || info.pres.L1 !== 1 || !info.pres.charm || info.pres.lock) bad.push('prestige ' + JSON.stringify(info.pres));
    info.kc = await X(p, () => { const c = charmBuild('gp_ch_3'); return c && c.userData.body ? c.userData.body.children.length : -1; });
    info.likes = await X(p, () => {
      FRIENDS.length = 0; FRIENDS.push({ c: 'ABC123', n: 'DANKO', on: true, bd: [['kv47', { optic: 'red' }]] });
      gp3ReadLikes('ABC123', { bk: [[MYCODE, 'kv47']] }); return { lk: GP3.lk.kv47, best: Object.keys(GP3.lk) };
    });
    if (info.likes.lk !== 1) bad.push('likes ' + JSON.stringify(info.likes));
    await p.evaluate(() => window.__A.openLoadout()); await p.waitForTimeout(1500); await skip(); await p.waitForTimeout(300);
    await X(p, () => { const c = activeClass(); c.p = 'kv47'; L3_OPEN('ws', 'p'); }); await p.waitForTimeout(1500);
    info.star = await p.evaluate(() => !!document.querySelector('#l3 .l3-card[data-l3h="kv47"] .gp3-st') + '/' + !!document.querySelector('#l3 .gp3-ml'));
    if (info.star !== 'true/true') bad.push('weapon select star / most liked ' + info.star);
    await shot('ws_star');
    await X(p, () => { L3_OPEN('gs', 'p'); }); await p.waitForTimeout(1200);
    await X(p, () => l3Act('gs2:track')); await p.waitForTimeout(800);
    info.prRow = await p.evaluate(() => (document.querySelector('#l3 .gp3-pr') || {}).textContent || '');
    if (!/PRESTIGE 1/.test(info.prRow)) bad.push('prestige row ' + info.prRow);
    await shot('track_prestige');
    await X(p, () => l3Act('gs:builds')); await p.waitForTimeout(800);
    await X(p, () => l3Act('gp3:like:0')); await p.waitForTimeout(500);
    info.liked = await X(p, () => !!(PROG.blk && PROG.blk['ABC123|kv47']) && !!document.querySelector('#l3 .gp3-like.on') && socMyCard().bk.length);
    if (!info.liked) bad.push('like button');
    await shot('builds_likes');
    // part compare
    await X(p, () => { const d = l3Def(), sl = ['ammo', 'barrel'].find(s => slotsFor(d).includes(s)) || slotsFor(d)[0]; l3Act('dr:' + sl); }); await p.waitForTimeout(600);
    await X(p, () => { const d = l3Def(), sl = L3.drawer, a = attFor(d, sl).filter(x => x !== stockFor(d, sl)).pop(); l3Hover(a.id); GP3.cmp = true; gp3Cmp(); }); await p.waitForTimeout(800);
    info.cmp = await p.evaluate(() => { const c = document.getElementById('gp3Cmp'); return c && c.style.display !== 'none' ? [!!c.querySelector('svg'), c.querySelectorAll('.gp3-rows div').length] : null; });
    if (!info.cmp || !info.cmp[0] || info.cmp[1] !== 3) bad.push('part compare ' + JSON.stringify(info.cmp));
    await shot('compare');
    await X(p, () => { GP3.cmp = false; gp3Cmp(); L3.drawer = null; });
    // range drills
    await X(p, () => { window.FLY_OFF = 1; startRange(); }); await p.waitForTimeout(2500);
    info.drillH = await X(p, () => { gp3DrillStart('heads'); const D = GP3.dr; if (!D || !D.e) return 'no dummy'; for (let i = 0; i < 5; i++) damageEnemy(D.e, 30, i % 2 === 0 || i > 2, new THREE.Vector3(0, 0, 1)); gp3DrillTick(0.5); for (let i = 0; i < 5; i++) damageEnemy(GP3.dr ? GP3.dr.e : D.e, 30, true, new THREE.Vector3(0, 0, 1)); gp3DrillTick(0.2); return { dr: !!GP3.dr, best: PROG.rch && PROG.rch[WEAPONS[G.cur].def.id] }; });
    if (!info.drillH.best || !info.drillH.best.heads) bad.push('headshot drill ' + JSON.stringify(info.drillH));
    info.drillR = await X(p, () => { gp3DrillStart('reload'); for (let i = 0; i < 3; i++) { G.reloading = true; gp3DrillTick(0.4); G.reloading = false; gp3DrillTick(0.4); } return PROG.rch[WEAPONS[G.cur].def.id].reload; });
    if (!info.drillR) bad.push('reload drill');
    await X(p, () => { gp3DrillStart('strafe'); }); await p.waitForTimeout(1500); await shot('drill_strafe');
    await X(p, () => { pauseGame && pauseGame(); }); await p.waitForTimeout(800);
    info.pzDrills = await p.evaluate(() => document.querySelectorAll('#aimPz [data-gp3]').length);
    if (info.pzDrills !== 3) bad.push('pause drills ' + info.pzDrills);
    await shot('pause_drills');
    await X(p, () => { gp3DrillStop(true); leaveGame(); }); await p.waitForTimeout(800);
  }
  // ---------------- soldiers
  if (on('sol')) {
    await toLobby();
    await X(p, () => { window.SPL3_ALL = 1; PROG.look = { b: 0, t: 1, f: 1, h: 1, s: 0, u: -1, w: 2, g: 1, p: 1 }; PROG.look2 = { a: 1, m: 1, k: 1, v: 1 }; LR.sq[0].lookSig = ''; }); await p.waitForTimeout(2500);
    info.look2 = await X(p, () => { const e = LR.sq[0]; return { pack: !!e.spl3K, look: e.look && [e.look.a, e.look.m, e.look.k, e.look.v] }; });
    if (!info.look2.pack || String(info.look2.look) !== '1,1,1,1') bad.push('look2 ' + JSON.stringify(info.look2));
    await shot('lobby_look1');
    for (const [a, m, k, v] of [[2, 2, 2, 2], [3, 3, 3, 3], [4, 4, 4, 4]]) { await X(p, q => { PROG.look2 = { a: q[0], m: q[1], k: q[2], v: q[3] }; LR.sq[0].lookSig = ''; }, [a, m, k, v]); await p.waitForTimeout(2000); await shot('lobby_look' + a); }
    await X(p, () => { window.SPL3_ALL = 0; });
    info.locks = await X(p, () => ['a:4', 'v:4', 'k:4', 'm:4'].map(k => SPL3_API.locked(...k.split(':').map((x, i) => i ? +x : x))));
    await p.keyboard.press('KeyO'); await p.waitForTimeout(800);
    info.edRows = await p.evaluate(() => document.querySelectorAll('#solEd .sl3').length);
    if (info.edRows !== 4) bad.push('editor rows ' + info.edRows);
    await p.evaluate(() => { const b = document.querySelector('#solEd [data-sl3="k:1"]'); b && b.click(); }); await p.waitForTimeout(400);
    info.step = await X(p, () => PROG.look2.k);
    await shot('editor');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    info.net = await X(p, () => { const so = solNetLook(); return { n: so.length, body: SPL3_API.body({ so: so.slice(0, 8).concat([2]) }) }; });
    if (info.net.n !== 13 || info.net.body !== 'heavy') bad.push('net look ' + JSON.stringify(info.net));
    // killer picture on the death cam
    await X(p, () => { window.FLY_OFF = 1; startMatch('tdm', { score: 999, time: 0, perTeam: 4, skill: 'regular', custom: true, map: 'dustwater' }); }); await p.waitForTimeout(3000);
    await X(p, () => { G.holdT = 0; const k = enemies.find(e => e.entry && e.team !== M.myTeam && e.rig); G.killer = k; G.health = 0; startDeathCam(); }); await p.waitForTimeout(1500);
    info.kcPic = await p.evaluate(() => { const i = document.querySelector('.kc-card .kc-sol'); return i && i.style.display !== 'none' && /^data:image/.test(i.src); });
    if (!info.kcPic) bad.push('no killer picture');
    await shot('killcam');
    await X(p, () => leaveGame()); await p.waitForTimeout(800);
  }
  // ---------------- rooms: the cat in each set, its name, weather, the jukebox
  if (on('room')) {
    await toLobby();
    for (const k of ['mp', 'z', 'br', 'hh']) {
      await X(p, k => { LS.force = k; window.LS_WX = 'clear'; window.LS_TOD = 'dusk'; }, k); await p.waitForTimeout(2200);
      const c = await X(p, k => { const c = RL.cat; return { in: c.inSet, x: +(c.x - LS_OFF[k]).toFixed(2), y: c.y, vis: c.g.visible }; }, k);
      info['cat_' + k] = c; if (!c.in || !c.vis) bad.push('cat not in set ' + k + ' ' + JSON.stringify(c));
      await shot('cat_' + k);
    }
    // the name
    await X(p, () => { RL2.hov = true; rl3NameBox(true); }); await p.waitForTimeout(400);
    await p.fill('#rl3In', 'nugget'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    info.name = await X(p, () => rl3Name()); if (info.name !== 'NUGGET') bad.push('cat name ' + info.name);
    info.say = await X(p, () => { rl2Say(0, 'Anyone fed {cat}?'); const b = document.getElementById('rl2Bub'); return b && b.textContent; });
    if (!/Nugget/.test(info.say || '')) bad.push('cat line ' + info.say);
    // weather
    for (const wx of ['rain', 'snow', 'fog']) {
      await X(p, w => { LS.force = 'br'; window.LS_WX = w; window.LS_TOD = w === 'fog' ? 'morning' : 'dusk'; }, wx); await p.waitForTimeout(2500);
      info['wx_' + wx] = await X(p, () => ({ wx: RL3.wx, rain: !!RL3.rain, snow: !!RL3.snow, fog: +LS.sets.br.fog.density.toFixed(3) }));
      await shot('wx_br_' + wx);
    }
    if (!info.wx_rain.rain || !info.wx_snow.snow) bad.push('weather ' + JSON.stringify([info.wx_rain, info.wx_snow]));
    await X(p, () => { LS.force = 'hh'; window.LS_WX = 'snow'; window.LS_TOD = 'night'; }); await p.waitForTimeout(2200);
    info.wx_hh = await X(p, () => !!RL3.snowW); await shot('wx_hh_snow');
    // jukebox
    await X(p, () => { LS.force = 'mp'; window.LS_WX = 'clear'; }); await p.waitForTimeout(2200);
    info.radio = await X(p, () => { const a = S.radio || 'fm'; rl3RadioNext(); return [a, S.radio, !!RL3.radio, RL3.radioN]; });
    if (!info.radio[2] || info.radio[0] === info.radio[1]) bad.push('jukebox ' + JSON.stringify(info.radio));
    await X(p, () => { RL3.hovR = true; }); await p.waitForTimeout(1200); await shot('jukebox');
    await X(p, () => { RL3.hovR = false; LS.force = null; window.LS_WX = null; window.LS_TOD = null; });
  }
  // ---------------- fly-ins, team awards, weekly recap
  if (on('match')) {
    await X(p, () => { window.FLY_OFF = 0; leaveGame && M && M.mode && leaveGame(); }); await p.waitForTimeout(500);
    await X(p, () => { startMatch('hh', { map: 'greenhouse', hhKind: 'defend' }); }); await p.waitForTimeout(1500);
    info.hhFly = await X(p, () => ({ on: FLY.on, hh: FLY.hh }));
    if (!info.hhFly.on || !info.hhFly.hh) bad.push('HORDE fly-in ' + JSON.stringify(info.hhFly));
    await X(p, () => window.FLY_AT(2.4)); await p.waitForTimeout(2500); await shot('fly_hh');
    await X(p, () => { FLY.hold = null; leaveGame(); }); await p.waitForTimeout(800);
    await X(p, () => { startMatch('ph', { map: 'stackyard' }); }); await p.waitForTimeout(1500);
    info.phFly = await X(p, () => ({ on: FLY.on, ph: FLY.ph }));
    if (!info.phFly.on || !info.phFly.ph) bad.push('PROP HUNT fly-in ' + JSON.stringify(info.phFly));
    await X(p, () => window.FLY_AT(2.0)); await p.waitForTimeout(2500); await shot('fly_ph');
    await X(p, () => { FLY.hold = null; leaveGame(); window.FLY_OFF = 1; }); await p.waitForTimeout(800);
    // awards
    await X(p, () => { startMatch('tdm', { score: 999, time: 0, perTeam: 4, skill: 'regular', custom: true, map: 'dustwater' }); }); await p.waitForTimeout(3000);
    info.aw = await X(p, () => { M.entries.forEach((e, i) => { e.score = (i + 1) * 100; e.kills = i + 2; if (!e.isPlayer) e.aw = { hs: i, lg: 10 + i * 7, st: 0, bs: 1 + (i % 4) }; }); MS.heads = 2; MS.longest = 33; MS.bestStreak = 9; return mp3Awards().map(a => a.t + ':' + a.en.name); });
    if (info.aw.length < 4) bad.push('awards ' + JSON.stringify(info.aw));
    await X(p, () => { endMatch(M.entries.slice().sort((a, b) => b.score - a.score)[0]); }); await p.waitForTimeout(3500);
    info.awImgs = await p.evaluate(() => document.querySelectorAll('#resBoard .mp3-aw img').length);
    if (info.awImgs < 4) bad.push('award pictures ' + info.awImgs);
    await shot('awards');
    await X(p, () => leaveGame()); await p.waitForTimeout(800);
    // weekly recap
    info.week = await X(p, () => { grindStat('kv47').k += 40; const s = mp3Snap(); PROG.wr = Object.assign({}, s, { wk: '2026-11-23', k: s.k - 87, m: s.m - 9, w: s.w - 5, h: s.h - 21, g: Object.assign({}, s.g, { kv47: (s.g.kv47 || 0) - 40 }), clip: { n: 3, name: 'TRIPLE KILL · TEAM DEATHMATCH · DUSTWATER' } }); mp3WeekCheck(); window.WR_FORCE = 1; return PROG.wrLast; });
    if (!info.week || info.week.k !== 87 || info.week.gun !== 'kv47') bad.push('weekly ' + JSON.stringify(info.week));
    await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(3500); await skip(); await p.waitForTimeout(1500);
    info.tv = await p.evaluate(() => (document.getElementById('mdNs') || {}).textContent || '');
    if (!/LAST WEEK/.test(info.tv)) bad.push('recap not on the TV');
    await shot('recap_tv');
    await X(p, () => { window.WR_FORCE = 0; });
  }
  if (bad.length) throw new Error(bad.join('; ') + ' ' + JSON.stringify(info));
  return info;
};
