// 1.2.187: 30 more small details (polish187a/b/c.js). MAP=<id>, SHOTS=dir for pictures p187_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, map = process.env.MAP || 'spire', bad = [];
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = n => p.screenshot({ path: path.join(out, 'p187_' + n + '.png'), timeout: 120000 }).catch(() => {});
  const ok = (k, c) => { if (!c) bad.push(k); };
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  await ev(m => startMatch('tdm', { map: m }), map);
  await p.waitForTimeout(1500);
  await ev(() => { G.loadT = 0; G.holdT = 0; });
  await p.waitForTimeout(1200);
  await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; e.spawnProt = 0; } G.state = 'playing'; try { hideLoadScreen(); } catch (e) {} G.holdT = 0;
    let best = 0, bd = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, fx = -Math.sin(a), fz = -Math.cos(a); let d = 0; while (d < 30 && gridClear(P.x, P.z, P.x + fx * (d + 1), P.z + fz * (d + 1), P.y, P.y)) d++; if (d > bd) { bd = d; best = a; } }
    P.yaw = best; P.pitch = -0.05; });
  const eqGun = (fn) => ev(f => { const id = Object.keys(ARM).find(eval('(' + f + ')')); if (!id) return null; const nc = Object.assign({}, G.equipped); delete nc.only; delete nc.factory; nc.p = id; equipClass(nc); G.cur = 0; G.swapT = 0; G.reloading = false; return id; }, fn.toString());
  r.map = await ev(() => ({ map: curMap, cars: P86B.cars.length, leaks: P87B.leak.length, tvs: P87B.tv.length, radios: P87B.radio.length, doors: (MPL.doors || []).length, lamps: GL.lamps.length, grass: P87.grass ? P87.grass.size : 0 }));
  // 1 fire mode
  r.gunAr = await eqGun(k => ARM[k].cat === 'ar' && ARM[k].auto && !ARM[k].burst);
  r.fire = await ev(() => { const w = WEAPONS[G.cur], a0 = w.auto; P87_FIRE(); const a1 = w.auto; p87FmHud(); const tag = $('p87Fm').textContent; P87_FIRE(); return { a0, a1, a2: w.auto, tag }; });
  ok('firemode', r.fire.a0 === true && r.fire.a1 === false && r.fire.a2 === true && /SEMI/.test(r.fire.tag));
  // 2 empty reload snap
  r.snap = await ev(() => { const w = WEAPONS[G.cur]; w.ammo = 0; w.reserve = 200; G.reloading = false; P87.snapDone = false; startReload(); const empty = !!G.reloadEmpty; G.reloadT = (G.reloadDur || w.reload) * 0.1; animateViewmodel(0.016, 0, false, true); const s = P87.snapDone; G.reloading = false; w.ammo = w.magSize; return { empty, snap: s }; });
  ok('snap', r.snap.snap || !r.snap.empty);
  // 3 weight: an LMG lags more than a pistol for the same sway
  r.weight = await ev(() => { const k = WEAPONS[G.cur]; const t = (cat) => { const keep = k.def; k.def = Object.assign({}, keep, { cat }); G.swayX = 0.05; G.swayY = 0; G.ads = 0; animateViewmodel(0.016, 0, false, true); const x = viewmodel.position.x; k.def = keep; return x; };
    return +(t('lmg') - t('pi')).toFixed(4); });
  // 6 ammo display on the gun
  r.disp = await eqGun(k => (ARM[k].cat === 'ar' || ARM[k].cat === 'smg') && (() => { let h = 2166136261; for (const c of String(k)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 2 === 0; })());
  await p.waitForTimeout(600);
  r.dispOn = await ev(() => { animateViewmodel(0.016, 0, false, true); const u = gunObjs[G.cur].userData; return !!(u.p87d && u.p87d.visible); });
  ok('display', r.dispOn);
  await ev(() => { WEAPONS[G.cur].ammo = 7; }); await p.waitForTimeout(500); await shot('ammo_display');
  // 5 shell by shell
  r.gunSg = await eqGun(k => ARM[k].cat === 'sg' && (ARM[k].pellets || 0) > 1 && ARM[k].mag > 2 && !/mag|drum|box/i.test(ARM[k].name + (ARM[k].id || '')));
  r.shell = await ev(() => { const w = WEAPONS[G.cur]; if (!p87Tube(w)) return { tube: false, id: w.def.id };
    w.ammo = 1; w.reserve = 30; G.reloading = false; startReload(); const dur = G.reloadDur, sh = !!P87.sh; G.reloadT = dur - (0.3 + P87.sh.per * 2.1); p87ShellTick(); const a = w.ammo; return { tube: true, sh, dur: +dur.toFixed(2), ammo: a }; });
  ok('shells', !r.shell.tube || (r.shell.sh && r.shell.ammo === 3));
  await ev(() => { P87.shHud = 1; p87ShHud(); }); await p.waitForTimeout(300); await shot('shells');
  await ev(() => { G.reloading = false; P87.sh = null; });
  // 8 doors
  r.door = await ev(() => { const o = (MPL.doors || [])[0]; if (!o) return 'none on map'; const keep = [P.x, P.z, P.y, P.vx]; P.x = o.cx + 0.5; P.z = o.cz; P.y = o.y; P.vx = 7; P.vz = 0; o.p87k = 0; const v0 = o.v; p87Doors(0.016); const v1 = o.v; [P.x, P.z, P.y, P.vx] = keep; return { kicked: v1 < v0 }; });
  ok('door', r.door === 'none on map' || r.door.kicked);
  // 9 grass
  r.grass = await ev(() => { if (!P87.grass || !P87.grass.size) return 'no grass'; const [k, c] = P87.grass.entries().next().value; const [x, z] = k.split(',').map(Number); return p87InGrass(x + 0.5, z + 0.5, c.y); });
  // 12 grenade: bots run
  r.nadeFlee = await ev(() => { const e = enemies.find(q => q.entry && !isFriend(q)); if (!e) return 'no bot'; const p0 = e.group.position.clone(); e.iq = 1;
    const m = new THREE.Object3D(); m.position.set(p0.x + 1, p0.y + 0.1, p0.z); const g = { m, vx: 0, vy: 0, vz: 0, fuse: 1, kind: 'frag', by: null }; grenadesInFlight.push(g);
    for (let i = 0; i < 6; i++) p87BotsTick(0.1); grenadesInFlight.splice(grenadesInFlight.indexOf(g), 1); return { moved: +e.group.position.distanceTo(p0).toFixed(2), flee: P87.flee, dive: P87.dives }; });
  ok('nadeFlee', r.nadeFlee === 'no bot' || r.nadeFlee.moved > 0.5);
  // 14 first blood + 11 bodies
  r.fb = await ev(() => { const e = enemies.find(q => q.entry && !isFriend(q)); if (!e) return 'no bot'; e.hp = 5; e.spawnProt = 0; const s0 = G.score; damageEnemy(e, 100, false, null); return { fb: P87C.fb, ann: P87C.ann.slice(-1)[0], score: G.score - s0, bodies: P87.bodies.length }; });
  ok('firstblood', r.fb.fb && r.fb.ann === 'First blood'); ok('bodies', r.fb.bodies >= 1);
  await p.waitForTimeout(400); await shot('firstblood');
  r.alert = await ev(() => { const b = P87.bodies[P87.bodies.length - 1]; const m = enemies.find(q => q.entry && q.team === b.team && q.hp > 0); if (!m) return 'no mate'; m.tgt = null; m.group.position.set(b.x + 3, b.y, b.z); P87.bodyT = 0; p87BotsTick(0.1); return { alert: m.p87alertT > 0, n: P87.alerts }; });
  // 15 lead
  r.lead = await ev(() => { M.teamScore[M.myTeam] = (M.teamScore[1 - M.myTeam] || 0) + 5; P87C.lead = 0; P87C.leadT = -99; p87cLead(); return P87C.ann.slice(-1)[0]; });
  ok('lead', r.lead === 'Lead taken');
  // 16 time calls
  r.time = await ev(() => { const keep = p10Left; p10Left = () => 119; if (M.t < 21) M.t = 21; P87C.tc = {}; p87cTime(); p10Left = () => 29.5; p87cTime(); p10Left = keep; return P87C.ann.slice(-2); });
  ok('time', r.time[0] === 'Two minutes remaining' && r.time[1] === 'Thirty seconds');
  // 17 last enemy
  r.last = await ev(() => { const keep = M.def, foes = M.entries.filter(x => x.team !== M.myTeam), al = foes.map(x => x.alive); M.def = Object.assign({}, keep, { respawn: 0 }); foes.forEach((x, i) => { x.alive = i === 0; });
    p87cLast(0.1); p87cLast(21); const s = P87C.lastSaid; M.def = keep; foes.forEach((x, i) => { x.alive = al[i]; }); P87C.lastSaid = false; P87C.last = null; P87C.lastT = 0; return s; });
  ok('last', r.last === true);
  // 13 grenade arc: aim at your feet -> red + TOO CLOSE
  await ev(() => { G.grenades = 3; G.equip = 'frag'; P.pitch = -1.35; G.nadeHold = G.time - 0.5; }); await p.waitForTimeout(900);
  r.arc = await ev(() => { G.nadeHold = G.time - 0.5; nadeAimTick(); P.x = nadeRing.position.x + 1; P.z = nadeRing.position.z; nadeAimTick(); return { close: P87C.close, bounces: P87C.bounces.length, near: $('p87cNear') ? $('p87cNear').classList.contains('on') : false }; });
  ok('arc', r.arc.close && r.arc.near);
  await p.waitForTimeout(400); await shot('nade_close');
  await ev(() => { P.pitch = 0.25; G.nadeHold = G.time - 0.5; }); await p.waitForTimeout(900);
  r.arc2 = await ev(() => { G.nadeHold = G.time - 0.5; nadeAimTick(); P.x = nadeRing.position.x + 12; nadeAimTick(); return { close: P87C.close, bounces: P87C.bounces.length, rings: P87C.rings.filter(m => m.visible).length }; });
  ok('arcFar', !r.arc2.close);
  await p.waitForTimeout(400); await shot('nade_arc');
  await ev(() => { G.nadeHold = null; nadeAimShow(false); nadeAimTick(); P.pitch = -0.05; });
  // 26 silenced zip
  r.zip = await ev(() => { P87C.stealth = true; nmCrack(true, { vol: 1 }); P87C.stealth = false; return P87C.zips || 0; });
  ok('zip', r.zip >= 1);
  // 27 team-mate reload call
  r.rel = await ev(() => { const m = enemies.find(q => q.entry && isFriend(q) && q.pvp); if (!m) return 'no mate'; m.hp = 100; m.group.position.set(P.x + 3, P.y, P.z); m.tgt = enemies.find(q => !isFriend(q)); m.reloadT = 0; m.p87rl = false; P87C.relSay = 0; m.reloadT = 1; p87cRel(0.1); m.reloadT = 0; m.tgt = null; return P87C.rels || 0; });
  ok('rel', r.rel === 'no mate' || r.rel >= 1);
  // 28 gear hits
  r.gear = await ev(() => { const e = enemies.find(q => q.entry && !isFriend(q) && q.hp > 0); if (!e) return 'no bot'; e.hp = 1e9; const g0 = P87C.gear; damageEnemy(e, 10, true, null); damageEnemy(e, 10, false, null); return P87C.gear - g0; });
  ok('gear', r.gear === 'no bot' || r.gear >= 2);
  // 30 hard landing
  r.land = await ev(() => { const n0 = P87.landN; P.onGround = false; P.vy = -13; p87Land(0.016); P.onGround = true; P.vy = 0; p87Land(0.016); return P87.landN - n0; });
  ok('land', r.land === 1);
  await p.waitForTimeout(300); await shot('landing');
  // 19 tyre
  r.tyre = await ev(() => { let c = P86B.cars[0]; if (!c) { c = { x: P.x + 4, y: P.y, z: P.z, r: 2.5, along: true, cd: 0 }; P86B.cars.push(c); }
    const n0 = P87B.n.tyre; P86.inShoot = true; const pt = new THREE.Vector3(c.along ? c.x + 1.35 : c.x + 0.95, c.y + 0.35, c.along ? c.z + 0.95 : c.z + 1.35); hitEffects({ point: pt, object: Object.assign(new THREE.Object3D(), { material: MAT.concrete }) }, false); P86.inShoot = false; return { n: P87B.n.tyre - n0, jets: P87B.jets.length }; });
  ok('tyre', r.tyre.n === 1 && r.tyre.jets === 1);
  // 20 leak
  r.leak = await ev(() => { let L = P87B.leak[0], fake = false; if (!L) { fake = true; L = { x: P.x - Math.sin(P.yaw) * 3, z: P.z - Math.cos(P.yaw) * 3, y: P.y, r: 0.34, h: 0.9, kind: 'water' }; P87B.leak.push(L); }
    P86.inShoot = true; hitEffects({ point: new THREE.Vector3(L.x + L.r, L.y + 0.5, L.z), object: Object.assign(new THREE.Object3D(), { material: MAT.concrete }) }, false); P86.inShoot = false; for (let i = 0; i < 30; i++) p87bLeakTick(0.03);
    return { fake, holes: (P87B.leakHoles || []).length, drops: P87B.drops.filter(d => d.on).length }; });
  ok('leak', r.leak.holes >= 1 && r.leak.drops >= 1);
  await ev(() => { const L = P87B.leakHoles[0].L, h = P87B.leakHoles[0]; const d = 2.4; P.x = h.x + h.nx * d + h.nz * 1.2; P.z = h.z + h.nz * d - h.nx * 1.2; P.y = groundAt(P.x, P.z, L.y + 1.5); P.yaw = Math.atan2(-(h.x - P.x), -(h.z - P.z)); P.pitch = -0.2; });
  for (let i = 0; i < 4; i++) { await ev(() => { for (let i = 0; i < 6; i++) p87bLeakTick(0.03); }); }
  await p.waitForTimeout(300); await shot('leak');
  // 21 lamps flicker
  r.flick = await ev(() => { const L = GL.lamps.find(q => !q.p84dead); if (!L) return 'no lamps'; const n0 = P87B.n.flick + P87B.n.lampOut; p87bBlast({ x: L.x + 10, y: L.y, z: L.z }); const n = P87B.n.flick + P87B.n.lampOut - n0; for (let i = 0; i < 40; i++) p87bFlickTick(0.05); return { n, back: Math.abs(L.l.intensity - L.i0) < 1e-6 || !!L.kind }; });
  ok('flicker', r.flick === 'no lamps' || (r.flick.n >= 1 && r.flick.back));
  // 22 TV
  r.tv = await ev(() => { let t = P87B.tv.find(q => !q.dead), fake = false; if (!t) { fake = true; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); t = { x: P.x + fx * 2.5, y: P.y + 1.6, z: P.z + fz * 2.5, n: new THREE.Vector3(-fx, 0, -fz), w: 0.9, h: 0.55, up: new THREE.Vector3(0, 1, 0), dead: 0 }; P87B.tv.push(t); }
    const d = 1.8; P.x = t.x + t.n.x * d; P.z = t.z + t.n.z * d; P.y = Math.max(groundAt(P.x, P.z, t.y), t.y - 1.6); P.yaw = Math.atan2(t.n.x, t.n.z); P.pitch = Math.atan2(t.y - (P.y + 1.6), d);
    const n0 = P87B.n.tv; P86.inShoot = true; hitEffects({ point: new THREE.Vector3(t.x, t.y, t.z), object: Object.assign(new THREE.Object3D(), { material: MAT.concrete }) }, false); P86.inShoot = false; return { fake, n: P87B.n.tv - n0, pl: !!t.pl, w: +t.w.toFixed(2), h: +t.h.toFixed(2) }; });
  ok('tv', r.tv.n === 1);
  await p.waitForTimeout(300); await shot('tv_static');
  await ev(() => { for (let i = 0; i < 20; i++) p87bTvTick(0.1); }); await p.waitForTimeout(300); await shot('tv_cracked');
  // 23 radio
  r.radio = await ev(() => { const rr = P87B.radio[0]; if (!rr) return 'none on map'; const was = rr.on; P86.inShoot = true; hitEffects({ point: new THREE.Vector3(rr.x, rr.y + 0.1, rr.z), object: rr.body }, false); P86.inShoot = false; return { was, now: rr.on }; });
  ok('radio', r.radio === 'none on map' || (r.radio.was === 1 && r.radio.now === 0));
  if (r.radio !== 'none on map') { await ev(() => { const rr = P87B.radio[0]; rr.on = 1; rr.g.rotation.z = 0; rr.g.position.y = rr.y; rr.g.updateMatrixWorld(true); const a = 0.6; P.x = rr.x + Math.sin(a) * 1.4; P.z = rr.z + Math.cos(a) * 1.4; P.y = groundAt(P.x, P.z, rr.y); P.yaw = Math.atan2(Math.sin(a), Math.cos(a)); P.pitch = Math.atan2(rr.y + 0.1 - (P.y + 1.6), 1.4); }); await p.waitForTimeout(400); await shot('radio'); }
  // 24 rats
  r.rat = await ev(() => { const keep = [P.x, P.y, P.z]; let spawned = 0; for (let i = 0; i < 60 && !P87B.rats.some(q => q.on); i++) { P87B.ratT = 0; p87bRatTick(0.016); } const rt = P87B.rats.find(q => q.on); if (!rt) return 'no spot';
    spawned = 1; const p0 = rt.m.position.clone(); p87bRatFlee(rt, rt.m.position.x - rt.ax, rt.m.position.z - rt.az); for (let i = 0; i < 10; i++) p87bRatTick(0.05); return { spawned, ran: +rt.m.position.distanceTo(p0).toFixed(2) }; });
  ok('rat', r.rat === 'no spot' || r.rat.ran > 0.5);
  await ev(() => { p87bRatsClear(); let r = P87B.rats[0]; if (!r) { r = { m: p87bRatMesh() }; scene.add(r.m); P87B.rats.push(r); } const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); const gy = groundAt(P.x + fx * 1.3, P.z + fz * 1.3, P.y + 0.5); r.on = 1; r.flee = 0; r.life = 40; r.m.visible = true; r.m.scale.setScalar(1.6); r.m.position.set(P.x + fx * 1.3, gy, P.z + fz * 1.3); r.ax = 1; r.az = 0; r.y0 = gy; r.m.rotation.y = 0.8; r.ph = 0; P.pitch = -0.75; window.P87_NORATS = 1; });
  await p.waitForTimeout(400); await shot('rat'); await ev(() => { window.P87_NORATS = 0; p87bRatsClear(); P.pitch = -0.05; });
  // 25 wall dust
  r.dust = await ev(() => { const n0 = P87B.n.dust; P87B.dustT = 0; const o = Object.assign(new THREE.Object3D(), { material: MAT.concrete }); o.updateMatrixWorld(); hitEffects({ point: new THREE.Vector3(P.x - Math.sin(P.yaw) * 2, P.y + 1.4, P.z - Math.cos(P.yaw) * 2), object: o, face: { normal: new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)) } }, false); return P87B.n.dust - n0; });
  ok('dust', r.dust === 1);
  // 18 pause stats
  r.pause = await ev(() => { MS.kills = 7; MS.deaths = 3; MS.shots = 120; MS.hits = 51; MS.heads = 3; MS.bestStreak = 4; MS.longest = 46; renderPauseSide(); return $('p87cPs') ? $('p87cPs').textContent : ''; });
  ok('pause', /THIS MATCH/.test(r.pause) && /2\.33/.test(r.pause));
  await ev(() => { G.state = 'paused'; showScreen('pause'); renderPauseSide(); }); await p.waitForTimeout(500); await shot('pause_stats');
  await ev(() => { hideAll ? hideAll() : 0; }).catch(() => {});
  await ev(() => { try { $('pause').classList.add('hide'); } catch (e) {} G.state = 'playing'; });
  // 29 idle warning (online only: fake it, no kick)
  r.idle = await ev(() => { const keep = M.online; M.online = true; window.P87_IDLE = 1; P87C.idle = 0; p87cIdle(1.5); const on = $('p87cAfk') && $('p87cAfk').classList.contains('on'); const txt = on ? $('p87cAfk').textContent : ''; return { on, txt, keep }; });
  ok('idle', r.idle.on && /STILL THERE/.test(r.idle.txt));
  await p.waitForTimeout(300); await shot('idle');
  await ev(k => { P87C.idle = 0; window.P87_IDLE = 0; M.online = k; p87cIdle(0.01); }, r.idle.keep);
  // a few seconds of live play: nothing throws
  await ev(() => { for (const e of enemies) e.frozen = false; });
  await p.waitForTimeout(3000);
  r.errs = await ev(() => ({ a: P87.err || 0, b: P87B.err || 0, c: P87C.err || 0, box: (window.__errs || []).length }));
  ok('noErrors', !r.errs.a && !r.errs.b && !r.errs.c);
  console.log(JSON.stringify(r, null, 1));
  console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'ALL OK');
  await ev(() => toMenu());
};
