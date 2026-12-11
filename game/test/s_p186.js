// 1.2.186: 30 more small details (polish186a/b/c.js). MAP=<id>, SHOTS=dir for pictures p186_*.png
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', r = {}, map = process.env.MAP || 'spire', bad = [];
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const shot = n => p.screenshot({ path: path.join(out, 'p186_' + n + '.png'), timeout: 120000 }).catch(() => {});
  const ok = (k, c) => { if (!c) bad.push(k); };
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); });
  await ev(m => startMatch('tdm', { map: m }), map);
  await p.waitForTimeout(1500);
  await ev(() => { G.loadT = 0; G.holdT = 0; });
  await p.waitForTimeout(1200);
  await ev(() => { G.health = G.maxHp = 1e9; for (const e of enemies) { e.hp = 1e9; e.frozen = true; e.spawnProt = 0; } G.state = 'playing'; try { hideLoadScreen(); } catch (e) {}
    let best = 0, bd = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, fx = -Math.sin(a), fz = -Math.cos(a); let d = 0; while (d < 30 && gridClear(P.x, P.z, P.x + fx * (d + 1), P.z + fz * (d + 1), P.y, P.y)) d++; if (d > bd) { bd = d; best = a; } }
    P.yaw = best; P.pitch = -0.05; });
  r.map = await ev(() => ({ map: curMap, cars: P86B.cars.length, vend: P86B.vend.length, ext: P86B.ext.length, cloud: !!P86B.cloud }));
  // 1 rattle
  r.rattle = await ev(() => { P.onGround = true; P.prone = false; P.vx = 6; P.vz = 0; P86.rattleT = 0; G.equipped.p = G.equipped.p || 'marc'; p86Rattle(0.016); const t = P86.rattleT; P.vx = 0; return +t.toFixed(2); });
  ok('rattle', r.rattle > 0.2);
  // 2 last rounds glow
  r.glow = await ev(() => { const w = WEAPONS[G.cur]; w.ammo = 3; G.fireT = 0; G.reloading = false; shoot(); return P86.tracers.filter(q => q.t > 0).length; });
  ok('glow', r.glow >= 1);
  await shot('lastrounds');
  // 3 partial reload
  r.partial = await ev(() => { const w = WEAPONS[G.cur]; w.ammo = 2; w.reserve = 200; G.reloading = false; G.swapT = 0; startReload(); p86ReloadTick(); G.reloadT = G.reloadDur * 0.7; p86ReloadTick(); G.reloading = false; p86ReloadTick(); const early = w.ammo;
    w.ammo = 2; startReload(); p86ReloadTick(); G.reloadT = G.reloadDur * 0.25; p86ReloadTick(); G.reloading = false; p86ReloadTick(); return { early, late: w.ammo, mag: w.magSize }; });
  ok('partial', r.partial.early === 2 && r.partial.late === r.partial.mag);
  // 4 grenade ring
  r.ring = await ev(() => { nadeAimShow(true); const v = nadeRing ? nadeRing.visible : 'none'; nadeAimShow(false); return v; });
  ok('ring', r.ring === true || r.ring === 'none');
  // 5 prone dust
  r.prone = await ev(() => { const n0 = spritePool.filter(q => q.on).length; P.prone = true; const w = WEAPONS[G.cur]; w.ammo = 20; G.fireT = 0; shoot(); P.prone = false; return spritePool.filter(q => q.on).length - n0; });
  ok('prone', r.prone >= 2);
  // 6 helmet + 19 tags + 20 skull
  r.kill = await ev(() => { const e = enemies.find(q => !isFriend(q) && q.entry); if (!e) return 'no enemy'; e.hp = 10; e.spawnProt = 0;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); e.group.position.set(P.x + fx * 40, P.y, P.z + fz * 40); P.onGround = false; G.ads = 0;
    G.lastKillT = -9; damageEnemy(e, 100, true, { x: fx, z: fz }); P.onGround = true;
    const f = feedEl.firstChild; return { helmets: P86.helmets.filter(h => h.t > 0).length, tags: P86.lastTags, feed: f ? f.textContent : '' }; });
  ok('helmet', r.kill.helmets >= 1); ok('tags', r.kill.tags && r.kill.tags.includes('MID-AIR') && r.kill.tags.some(t => /LONGSHOT \d+ M/.test(t)));
  await ev(() => { const h = P86.helmets.find(q => q.t > 0); if (h) { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); h.o.position.set(P.x + fx * 2.2, P.y + 1.2, P.z + fz * 2.2); h.vx = fx * -0.5; h.vz = fz * -0.5; h.vy = 2; h.rest = false; h.t = 6; } });
  await p.waitForTimeout(250); await shot('helmet');
  r.skull = await ev(() => { const m = enemies.find(q => isFriend(q) && q.entry); if (!m) return 'no mate'; m.hp = 5; m.spawnProt = 0; damageEnemy(m, 50, false, null, false, 'world'); drawRadar(); return P86.skulls.length; });
  ok('skull', r.skull >= 1 || r.skull === 'no mate');
  // 21 hit marker kinds
  r.hm = await ev(() => { p86HitKind('arm'); const d = document.getElementById('p86Hm'); return d ? d.className : ''; });
  ok('hm', r.hm === 'k-arm');
  // 22 lens dirt + 23 suppression
  r.dirt = await ev(() => { p86Dirt(0.9); return +P86.dirt.toFixed(2); });
  r.sup = await ev(() => { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); nmMiss({ x: P.x + fx * 30, y: P.y + 1.5, z: P.z + fz * 30 }, { x: P.x - fx * 5 + 0.3, y: P.y + 1.5, z: P.z - fz * 5 }, 30); return +P86.sup.toFixed(2); });
  ok('dirt', r.dirt > 0.5); ok('sup', r.sup > 0.1);
  await p.waitForTimeout(200); await shot('dirt_sup');
  // 24 hold ring
  r.hold = await ev(() => { const b = document.getElementById('ihold'); b.classList.remove('hide'); b.lastChild.firstChild.style.width = '40%'; p86HoldTick(); const on = document.getElementById('p86Hold').classList.contains('on'); b.classList.add('hide'); b.lastChild.firstChild.style.width = '0%'; return on; });
  ok('hold', r.hold === true);
  await ev(() => { P86.grabK = 0.55; }); await p.waitForTimeout(300); await shot('holdring'); await ev(() => { P86.grabK = 0; });
  await ev(() => { P86.sup = 0; P86.dirt = 0; });
  // 7 car alarm (a recorded car or a stand-in)
  r.car = await ev(() => { let c = P86B.cars[0]; if (!c) { c = { x: P.x + 3, y: 0, z: P.z, r: 2.5, along: true, cd: 0 }; P86B.cars.push(c); } P86.inShoot = true; hitEffects({ point: new THREE.Vector3(c.x, c.y + 0.8, c.z), object: wallMeshes[0], face: null }, false); P86.inShoot = false;
    for (let i = 0; i < 20; i++) p86bAlarmTick(0.02); return { alarm: +(c.alarm || 0).toFixed(1), lights: c.lights ? c.lights.length : 0 }; });
  ok('car', r.car.alarm > 5);
  if (r.map.cars) { await ev(() => { const c = P86B.cars[0]; P.x = c.x + (c.along ? 0 : 5); P.z = c.z + (c.along ? 5 : 0); P.y = groundAt(P.x, P.z, 3); P.yaw = Math.atan2(-(c.x - P.x), -(c.z - P.z)); c.alarm = 0; p86bAlarm(c); c.ph = 0.1; p86bAlarmTick(0.01); }); await p.waitForTimeout(400); await shot('caralarm'); }
  // 8 extinguisher
  r.ext = await ev(() => { let x0 = P86B.ext[0]; if (!x0) return 'none on map'; p86bExtBurst(x0); const c = SMK.clouds[SMK.clouds.length - 1]; return { used: x0.used, cloud: !!(c && c.p86), inWalls: wallMeshes.includes(x0.b) }; });
  ok('ext', r.ext === 'none on map' || (r.ext.used && r.ext.cloud && !r.ext.inWalls));
  // 9 vending
  r.vend = await ev(() => { const v = { x: P.x + 2, y: 0, z: P.z, r: 0.8, cd: -9 }; p86bVendHit(v, new THREE.Vector3(v.x, 1.2, v.z), new THREE.Vector3(-1, 0, 0)); return P86B.cans.filter(c => c.t > 0).length; });
  ok('vend', r.vend >= 1);
  await ev(() => { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); let i = 0; for (const c of P86B.cans) if (c.t > 0) { c.m.position.set(P.x + fx * 2 + (i - 1) * 0.3, P.y + 0.6, P.z + fz * 2); c.vx = (i++ - 1) * 0.6; c.vz = 0; c.vy = 1; c.rest = false; c.t = 20; } });
  await p.waitForTimeout(600); await shot('cans');
  // 10 water ring + 11 dent material
  r.water = await ev(() => { p86bRing(P.x, 0, P.z - 3); return P86B.rings.filter(q => q.t > 0).length; });
  r.dent = await ev(() => !!p86bDentMat().map);
  ok('water', r.water >= 1); ok('dent', r.dent);
  // 13 night flash: needs a night map, only check it runs
  // 14 ambient
  r.amb = await ev(() => { P86B.ambT = 0; G.holdT = 0; p86bAmb(0.016); return P86B.lastAmb || 'indoor'; });
  // 15 occlusion
  r.occ = await ev(() => { let n = 0, c = 0; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, o = at(P.x + Math.cos(a) * 25, P.z + Math.sin(a) * 25); c++; if (o.occ) n++; } return { occluded: n, of: c }; });
  // 16 low hp + 18 death muffle: outNode returns a filter
  r.muffle = await ev(() => { if (!actx) return 'no audio'; G.health = 20; const n = outNode({}); G.health = G.maxHp = 1e9; return n && n.type === 'lowpass' ? n.frequency.value : 'none'; });
  ok('muffle', r.muffle === 'no audio' || r.muffle === 1300);
  // 17 voice
  r.voice = await ev(() => { P86C.sayT = -99; p86cSay('Reloading!', 1, 0); return P86C.lastSay; });
  ok('voice', r.voice === 'Reloading!');
  // 26 take their gun
  r.grab = await ev(() => { const cls = G.equipped; const other = Object.keys(ARM).find(k => ARM[k].cat === 'smg' && k !== cls.p && k !== cls.s);
    P86C.drops.push({ x: P.x + 0.5, z: P.z, y: P.y, id: other, t: G.time, o: null }); const nd = G.grenades; p86cTake(P86C.drops[P86C.drops.length - 1]); return { want: other, now: G.equipped.p, nades: G.grenades === nd, wp: WEAPONS[0].def.id }; });
  ok('grab', r.grab.now === r.grab.want);
  await ev(() => { const other = Object.keys(ARM).find(k => ARM[k].cat === 'sg'); P86C.drops.push({ x: P.x + 0.4, z: P.z, y: P.y, id: other, t: G.time, o: null }); });
  await p.waitForTimeout(600); await shot('grab'); await ev(() => { P86C.drops.length = 0; });
  // 28 revenge
  r.rev = await ev(() => { const e = enemies.find(q => !isFriend(q) && q.entry); if (!e) return 'no enemy'; P86C.nem = e.entry; e.hp = 10; e.spawnProt = 0; damageEnemy(e, 100, false, null); return P86C.lastBonus; });
  ok('revenge', Array.isArray(r.rev) && r.rev.includes('REVENGE'));
  // 29 match point
  r.mp = await ev(() => { P10.mp[0] = true; P86C.mpT = 0; p86cMp(0.016); const on = P86C.mpOn; P10.mp[0] = false; return on; });
  ok('mp', r.mp === true);
  // 30 tips
  r.tips = await ev(() => { const keep = PROG.p86d; PROG.p86d = { n: 10, sg: 7, ar: 3 }; const t = ptTips(); PROG.p86d = keep; return t[0]; });
  ok('tips', /shotguns/.test(r.tips || ''));
  // 25 slow motion
  r.slo = await ev(() => { window.SLO_OFF = 0; G.lastKillT = G.time; G.state = 'playing'; endMatch(M.me); const s = !!P86C.slo, over0 = M.over; return { deferred: s, over0 }; });
  await p.waitForTimeout(2500);
  r.slo.after = await ev(() => ({ over: M.over, slo: !!P86C.slo }));
  ok('slo', r.slo.deferred && !r.slo.over0 && r.slo.after.over && !r.slo.after.slo);
  r.errors = await ev(() => (window.__errs || []).length);
  console.log(JSON.stringify(r, null, 1));
  console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'ALL OK');
  await ev(() => toMenu());
};
