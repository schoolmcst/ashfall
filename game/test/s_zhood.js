// LULLABY LANE (the zombies map): the whole story end to end with a fixed seed. Every step checks that the thing can be walked to
// from the spawn, that its prompt shows, and that using it moves the story on. node run.js s_zhood.js  (SEED=n, SHOTS=dir for pictures, STOP=chapter)
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, r = { steps: [], bad: [] }, ev = async s => { try { return await p.evaluate(x => window.GS_EV(x), s); } catch (e) { r.bad.push(s.slice(0, 70) + ' -> ' + String(e.message).slice(0, 160)); return null; } };
  await p.evaluate(s => { window.HQ_SEED = s; const h = document.getElementById('hcSplash'); if (h) h.remove(); }, +(process.env.SEED || 7));
  await ev(`G.noRender = true; ZV.enabled = false; ZL.net = 'solo'; ZL.story = true; localStorage.removeItem('ashfall.zstory.lullaby'); openZLobby(); 0`);
  r.lobby = await p.evaluate(() => document.getElementById('lobSel').textContent.slice(0, 700));
  await ev(`zombAct('z-start'); 0`); await p.waitForTimeout(1500);
  await ev(`(() => {
    window.T_ = {
      quiet() { Z.toSpawn = 0; Z.active = false; Z.breakT = 1e9; for (const e of enemies.slice()) if (e.zombie && !e.boss) damageEnemy(e, 1e9, false, null, true, null); G.health = G.maxHp = 1e6; G.state = 'playing'; },
      step(sec) { for (let i = 0; i < sec * 20; i++) { NOW += 0.05; zsTick(0.05); } },
      reach(q, r = 1.3) { const s = LAYOUT.spawn[0], F = flowField(s.x, s.z, groundAt(s.x, s.z, HD_Y + 1)); for (let a = 0; a < 16; a++) for (const d of [0, 0.5, 0.9, r]) { const x = q.x + Math.cos(a / 16 * TAU) * d, z = q.z + Math.sin(a / 16 * TAU) * d, n = nodeOf(x, z, q.y + 0.2); if (n >= 0 && F && F[n] >= 0) { const y = groundAt(x, z, q.y + 0.7); if (Math.abs(y - q.y) < 1.7) return { x, z, y }; } } return null; },
      go(id) { this.quiet(); const it = HQ.list.find(i => i.id === id); if (!it) return id + ': NOT THERE'; if (!it.on()) return id + ': NOT USABLE'; const q = this.reach(it.at, Math.min(1.3, it.r * 0.85)); if (!q) return id + ': NOT REACHABLE'; Object.assign(P, { x: q.x, z: q.z, y: q.y }); const t = zsPrompt(false); if (t !== hqTxt(it).replace(/#/g, actName('use'))) return id + ': OTHER PROMPT "' + t + '"'; zsPrompt(true); if (HQ.sheet) zsPrompt(true); this.step(0.3); return 'ok'; },
    }; return 0; })()`);
  const go = async id => { const t = await ev(`T_.go(${JSON.stringify(id)})`); if (t !== 'ok') r.bad.push(t); return t; };
  const chap = async (n, what) => { const c = await ev('T_.step(0.2); zsChapterNow()'); r.steps.push(`${what}: chapter ${c} "${await ev('zsGoal() + zsExtra()')}"`); if (c !== n) r.bad.push(`${what}: chapter ${c}, wanted ${n}`); };
  const shot = async (n, x, y, z, tx, ty, tz) => { if (!out) return; const u = await ev(`(() => { G.noRender = false; const c = [camera.position.clone(), camera.quaternion.clone()]; Object.assign(P, { x: ${x}, z: ${z}, y: ${y} - 1.6 }); zsTick(0.05); renderer.setSize(960, 540, false); camera.aspect = 16 / 9; camera.updateProjectionMatrix(); camera.position.set(${x}, ${y}, ${z}); camera.lookAt(${tx}, ${ty}, ${tz}); camera.updateMatrixWorld(); sky.position.copy(camera.position); const vm = vmScene.visible; vmScene.visible = false; let u; for (let k = 0; k < 2; k++) { renderer.info.reset(); renderFrame(); } u = renderer.domElement.toDataURL('image/jpeg', 0.85); vmScene.visible = vm; G.noRender = true; return u; })()`); if (u) require('fs').writeFileSync(path.join(out, `zh_${n}.jpg`), Buffer.from(u.split(',')[1], 'base64')); };
  r.start = await ev(`({ map: curMap, doors: ZDOORS.map(d => d.name + ' ' + d.cost), perks: ZPERKS.map(p => p.id), stash: ZWALLS.length, items: HQ.list.length, blocks: HQ.blocks.length, seed: HQ.seed, tune: HQ.tune, pints: HQ.pints, vh: HQ.vh, lit: HQ.lit, spawns: zdSpawnPts().length })`);
  // what the start reaches with every door shut, then buying them one by one
  const areas = { road: '{x:0,z:30,y:HD_Y}', green: '{x:0,z:-14,y:HD_Y}', no1: 'hsAt(1,3,4,HD_F)', no2: 'hsAt(2,1,5,HD_F)', no3: 'hsAt(3,1,5,HD_F)', no4: 'hsAt(4,1,5,HD_F)', no5: 'hsAt(5,1,2,HD_F)', no6: 'hsAt(6,1,3,HD_F)', no7: 'hsAt(7,1,3,HD_F)', west: '{x:-36,z:20,y:HD_Y}', east: '{x:36,z:30,y:HD_Y}', park: '{x:-36,z:-28,y:HD_Y}', pond: '{x:38,z:-10,y:HD_Y}', drain: '{x:0,z:10,y:0}', cellar: '{x:22,z:33,y:0}', watch: '{x:20,z:-12,y:0}', dairy: '{x:3,z:-36,y:0}' };
  const reach = () => ev(`T_.quiet(), [${Object.entries(areas).map(([k, v]) => `T_.reach(${v}, 2) ? '${k}' : ''`).join(',')}].filter(Boolean).join(' ')`);
  r.reach = { shut: await reach() }; for (let i = 0; i < r.start.doors.length; i++) { await ev(`zdOpen(${i}, true); 0`); r.reach['+ ' + r.start.doors[i]] = await reach(); }
  r.perks = await ev(`ZPERKS.map(p => [p.id, !!T_.reach({ x: p.at.x + [0, 1.1, 0, -1.1][p.at.q], z: p.at.z + [1.1, 0, -1.1, 0][p.at.q], y: p.at.y || 0 }, 0.7)]).filter(a => !a[1]).map(a => a[0])`); if (r.perks.length) r.bad.push('perks not reachable: ' + r.perks);
  r.walls = await ev(`ZWB.list.filter(o => !T_.reach({ x: o.st.x + o.fx * 1.1, z: o.st.z + o.fz * 1.1, y: groundAt(o.st.x + o.fx * 1.1, o.st.z + o.fz * 1.1, (o.st.y || 0) + 0.8) }, 0.7)).map(o => o.st.gun || o.st.id)`); if (r.walls.length) r.bad.push('wall guns not reachable: ' + r.walls);
  await shot('0_dark', 2.5, 6.2, 20, -1, 3.6, 0);
  // 0 power
  await go('hgas'); await go('hplug'); await go('gen'); await chap(1, 'generator'); await shot('1_lights', 2.5, 6.2, 20, -1, 3.6, 0);
  // 1 empties
  for (const n of [1, 2, 3, 4, 5, 7]) await go('hb' + n); await go('hfloat'); await go('hbook'); await chap(2, 'book');
  // 2 rabbit
  for (let i = 1; i <= 5; i++) { if (i === 1 || i === 5) { const g = await ev(`(() => { const p = HQ.list.find(i => i.id === 'hr${i}').at; return [p.x, p.y, p.z]; })()`); await shot('2_rabbit' + i, g[0] + 1.6, g[1] + 1.2, g[2] + 1.2, g[0], g[1] + 0.5, g[2]); } await go('hr' + i); } await chap(3, 'rabbit');
  // 3 music box, one wrong bell, then the tune
  await go('hwind'); await ev(`T_.step(6); 0`); r.wrong = await ev(`(() => { const w = [1,2,3,4,5,7].find(n => n !== HQ.tune[0]); hqSend('b' + w, P); return HQ.prog; })()`); await ev(`T_.step(4); 0`);
  for (const n of r.start.tune) { await go('bell' + n); await ev('T_.step(0.6); 0'); } await ev(`T_.step(2); 0`); await chap(4, 'tune'); r.reach.no6 = await reach();
  // 4 the show home
  for (let i = 1; i <= 4; i++) await go('hm' + i); await ev(`T_.step(2.5); 0`); r.reach.watch = await reach(); await shot('4_screens', 22.6, 1.65, -14.6, 25.2, 1.3, -14.6); await go('hscreen');
  for (const n of [1, 2, 4, 5]) await go('run' + n); await chap(5, 'evening');
  // 5 the walk
  await ev(`T_.step(14); 0`); await shot('5_walk', 1.5, 4.9, 2, -0.5, 4.2, 16); await ev(`T_.step(24); 0`); await shot('5_ring', 0, 5.6, -12, 0, 4.0, -20);
  r.laps = []; for (let i = 1; i <= 4; i++) { r.laps.push(await ev(`(() => { let k = 0; for (; k < 30 && !(hqLap() >= 0.98); k++) { T_.quiet(); Object.assign(P, { x: 1, z: -14, y: HD_Y }); T_.step(0.5); if (k === 9) window.T_mid = [HQ.ember.visible, HQ.walkers.findIndex(w => w.has)]; } return [k / 2, hqLap(), zsHas('hring'), window.T_mid]; })()`)); if (i === 2) await shot('5_pass', 4.5, 4.95, -20.4, -1.5, 4.3, -20); await go('pass'); } await ev('T_.step(1); 0'); await chap(6, 'ring'); await ev(`T_.step(2.5); 0`); r.reach.ring = await reach();
  // 6 the wheels
  for (let i = 0; i < 3; i++) { const want = await ev(`HQ.pints[HQ.vh[${i}]]`); for (let k = 0; k < 8 && (await ev(`HQ.valves[${i}].v`)) !== want; k++) await go('wheel' + i); } await shot('6_wheel', 0, 1.6, 23, 1.5, 1.4, 24.5);
  await p.waitForTimeout(2500); await chap(7, 'wheels'); await ev(`T_.step(2.5); 0`); r.reach.dairy = await reach();
  // 7 the bell and him
  await shot('7_dairy', -8, 1.7, -40, 6, 1.4, -34); await go('hbell'); await ev(`T_.step(3.4); 0`); r.boss = await ev(`ZS.boss ? { hp: ZS.boss.hp, name: ZS_TEXT.boss } : null`); if (!r.boss) r.bad.push('no boss');
  await ev(`ZS.boss.group.position.set(3.6, 0, -38); ZS.boss.group.rotation.y = 0; 0`); await shot('7_boss', 3.6, 1.7, -35.4, 3.6, 1.45, -38);
  await ev(`hqSend('t', { x: 1, y: 0, z: -34 }); T_.step(1.2); 0`); r.puddles = await ev('HQ.puddles.length');
  for (const k of [1, 2]) { await ev(`damageEnemy(ZS.boss, 1e7, false, null, true, 'player'); 0`); const s = await ev(`({ inv: HQ.inv, hp: Math.round(ZS.boss ? ZS.boss.hp / ZS.boss.maxHp * 100 : -1), more: damageEnemy(ZS.boss, 1e6, false, null, true, 'player') })`); r['stage' + k] = s; if (s.inv !== k) r.bad.push('boss stage ' + k + ' ' + JSON.stringify(s)); await go('tank' + r.start.lit[k - 1]); }
  await ev(`HQ.bossAt = null; T_.step(0.1); damageEnemy(ZS.boss, 1e7, false, null, true, 'player'); T_.step(0.3); 0`); await go('blood'); await chap(8, 'boss'); await ev(`T_.step(2.5); 0`); r.reach.no7 = await reach();
  // 8 green milk: the seed, three mornings that each want something else, then the pan (the flame up and down, never boiling over)
  await go('hseed'); await go('hplant'); await go('hcan'); await go('hplant'); r.early = await ev(`HQ.list.find(i => i.id === 'hwat2').on()`); if (r.early) r.bad.push('lamp usable on the same morning'); await ev(`Z.round++; T_.step(0.3); 0`); await shot('8_lean', -35.6, 4.9, -31.2, -36, 4.6, -33.1); await go('hwat2'); await ev(`Z.round++; T_.step(0.3); 0`); await go('hgnm'); await go('hplant'); await ev(`T_.step(1); 0`); r.wet = await ev('hqWet()'); await shot('8_plant', -36.4, 4.9, -31.4, -36.4, 4.3, -33.1); await go('hplant'); await go('hhoney'); await go('hmilk'); await go('cook');
  await ev(`T_.step(26); 0`); r.boiled = await ev('({ cook: ZS.cook, spill: HQ.spill, flame: HQ.flame })');
  r.cook = await ev(`(() => { const p = hsAt(7, -2.2, 3.2, HD_F); let i = 0, use = 0; for (; i < 1200 && !zsHas('hcook'); i++) { T_.quiet(); Object.assign(P, p); T_.step(0.25); if (hqWants() || (HQ.flame ? HQ.heat > 0.7 : HQ.heat < 0.47)) { zsPrompt(true); use++; } } return { secs: i / 4, use, in: [zsHas('hin1'), zsHas('hin2')] }; })()`); await chap(9, 'cook');
  // 9 the round, once too slow, then in time
  await go('round'); await go('drop1'); await ev(`T_.step(175); 0`); r.late = await ev(`({ gen: hqGen(), left: HQ.left })`); await go('round'); for (let n = 1; n <= 7; n++) await go('drop' + n); await ev(`T_.step(2); 0`); await ev(`T_.step(50); 0`); await shot('9_dawn', 2.5, 6.2, 20, -1, 3.6, 0); await go('hend'); await ev('T_.step(1); 0');
  await chap(10, 'tree house'); r.done = await ev(`({ done: ZS.done, guns: Z.guns, ww: WEAPONS.map(w => w.name), said: ZS.n, saved: localStorage.getItem('ashfall.zstory.lullaby') })`); if (!r.done.done) r.bad.push('not finished');
  await shot('10_tree', -39.6, 7.4, 9.4, -38.4, 7.1, 9.4);
  // afterwards: a minute on the float, and the light a long way off
  await ev('ZS.playing = false; 0'); await go('hsmoke'); await ev('T_.step(2); ZS.playing = false; 0'); await go('hfar'); await ev('T_.step(1.2); 0'); await ev('HQ.farT = 0.35; zsTick(0.05); 0'); await shot('11_far', -38.7, 7.5, 9, -104, 11.7, 8);
  // every keepsake
  const nt = await ev('ZS_TAPES.length'); for (let i = 0; i < nt; i++) { const t = await ev(`(() => { ZS.playing = false; return T_.go('see${i}'); })()`); if (t !== 'ok') r.bad.push(t); }
  for (let i = 0; i < 4; i++) await go('gnome' + i); r.heard = await ev('ZS.heard.size');
  await ev('leaveGame(); 0'); await p.waitForTimeout(500); r.clean = await ev(`({ stuff: HQ.stuff.length, blocks: HQ.blocks.length })`);
  return r;
};
