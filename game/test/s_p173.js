// 1.2.172 items 23-38 of the owner's 50: modes + maps (p173a), progress (p173b). SHOTS=dir pictures p173_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [];
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'p173_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const wait = async () => { for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; } await p.waitForTimeout(800); };
  const startMatch = async (mode, cfg) => { await p.evaluate(([m, c]) => window.GS_EV('((m, c) => { try { leaveGame(); } catch (e) {} startMatch(m, c); })')(m, c), [mode, cfg]); await wait(); await p.waitForTimeout(3500); };
  const check = (name, ok, v) => { console.log(name, JSON.stringify(v)); if (!ok) bad.push(name); };
  const map = process.env.MAP || 'town';

  // 23 + 29 rules rows
  const rr = await X(() => { const rows = [], R = rulesDefault(); rulesRows(rows, R); return rows.map(r => r.name).filter(Boolean); });
  check('rules rows', rr.includes('WEATHER') && rr.includes('ONE SHOT KILLS') && rr.includes('NO HUD'), rr.slice(-4));
  // 28 HIGH NOON card
  const nn = await X(() => { openPlaylist(); return !!document.querySelector('#plGrid [data-noon]'); }); check('high noon card', nn, nn); await shot('playlist');
  // 31 track
  const tr = await X(() => { PROG.wkTot = 9; PROG.wkGot = {}; const dz = PROG.dz, pk = PROG.pkt | 0; p73TrackPay(); return { dz: PROG.dz - dz, pk: (PROG.pkt | 0) - pk, got: Object.keys(PROG.wkGot) }; });
  check('plug track', tr.dz === 1000 && tr.pk === 1 && tr.got.length === 2, tr);
  await X(() => openWeekly()); check('track on screen', await X(() => !!document.querySelector('#wkList .p73tr')), 1); await shot('weekly');
  // 35 gifts
  const gf = await X(() => { const id = Object.keys(COS).find(k => { const c = COS[k]; return c.kind === 'camo' && !c.grind && !c.secret && !c.ach && !c.pres && !c.lvl && !c.bp && !c.ev && !c.free && !c.sprout; }); PROG.owned[id] = 1;
    const code = p73GiftMake(id), gone = !PROG.owned[id], a = p73GiftRedeem(code), b = p73GiftRedeem(code), bad = p73GiftRedeem('DZG1-AAAA-ZZZZ'); return { code, gone, a, b: b.err, bad: bad.err, own: !!PROG.owned[id] }; });
  check('gift code', gf.gone && gf.a.id && gf.b && gf.bad && gf.own, gf);
  await X(() => { showScreen('locker'); renderLocker(); }); check('gift button', await X(() => !!document.querySelector('.p73gb')), 1);
  await X(() => p73GiftOpen()); await shot('gift'); await X(() => { const o = document.getElementById('p73Gift'); if (o) o.remove(); });
  // 34 season + 37 collection + 30 records
  await X(() => { showScreen('bpass'); renderBattlePass(); }); check('season recap', await X(() => !!document.getElementById('p73Sr')), 1); await shot('season');
  await X(() => { PROG.mapRec = { town: { s: 4200, k: 31, n: 6, w: 4, sm: 'tdm' } }; showScreen('career'); renderStats(); });
  const cr = await X(() => ({ col: !!document.getElementById('p73Col'), rec: /CASTELLMARE|town/i.test((document.getElementById('p73Rec') || {}).innerHTML || '') })); check('collection + records', cr.col && cr.rec, cr); await shot('career');
  // 38 milestone
  const ml = await X(() => { const c = achCnt(); c.kills = 999; P73B.lastMile = 0; achAdd('kills', 1); return P73B.lastMile; }); check('kill milestone', ml === 1000, ml); await shot('milestone');
  // 32 feats
  const ft = await X(() => { const id = 'ft_mara'; delete PROG.ach[id]; achMax('ftmara', 1); return { got: !!PROG.ach[id], card: !!PROG.owned['ach_' + id] }; }); check('feat trophy', ft.got && ft.card, ft);
  // 36 first win
  const fw = await X(() => { const mm = M.mode; M.mode = 'tdm'; PROG.fwd = ''; MS.kills = 3; const g = progMatchXP(1, false); setTimeout(() => { M.mode = mm; }, 0); return { row: g.rows.some(r => r[0] === 'FIRST WIN OF THE DAY'), again: (() => { const g2 = progMatchXP(1, false); return g2.rows.some(r => r[0] === 'FIRST WIN OF THE DAY'); })() }; });
  check('first win', fw.row && !fw.again, fw);
  // 33 mastery badge
  const mb = await X(() => { const gun = ARMORY[0].id, k = grindKey('g_gold', gun), was = PROG.owned[k]; PROG.owned[k] = 1; const c = p73MasteryCol(gun); if (!was) delete PROG.owned[k]; return c; }); check('mastery colour', mb === '#e0b445', mb);

  // in a match: weather rule, one shot, no hud, events
  await startMatch('tdm', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map, rules: Object.assign({}, { hp: 100, speed: 1, regen: true, streaks: true, nades: true, weap: 'class' }, { wx: 'rain', oneshot: true, nohud: true }) });
  const mr = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); e.spawnProt = 0; const h0 = e.hp; damageEnemy(e, 1, false, new THREE.Vector3(0, 0, -1), false, 'player'); return { wx: GA.forceWx, nohud: document.body.classList.contains('p73nohud'), one: p73Rule('oneshot'), drop: h0 - e.hp, dead: !(e.hp > 0) }; });
  check('rules in match', mr.wx === 'rain' && mr.nohud && mr.one && (mr.dead || mr.drop > 50), mr); await shot('nohud_rain');
  await startMatch('tdm', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map });
  const ev = await X(() => { const nh = document.body.classList.contains('p73nohud'); p73EvStart('train'); const t = P73.ev && P73.ev.k; p73EvEnd(); p73EvStart('siren'); for (let i = 0; i < 20; i++) p73EvTick(0.05); const red = +document.getElementById('p73Red').style.opacity;
    P72C.stepT = 0; P72C.lastStep = 0; P.vx = 8; P.onGround = true; p72StepTick(0.5); const step = P72C.lastStep; return { nh, t, red, step }; });
  check('map events', !ev.nh && ev.t === 'train' && ev.red > 0 && ev.step === 0, ev); await shot('siren');
  await X(() => { p73EvEnd(); p73EvStart('blackout'); for (let i = 0; i < 10; i++) p73EvTick(0.05); }); await shot('blackout'); await X(() => p73EvEnd());

  // 26 S&D practice in the range
  await startMatch('range', { map: 'stackyard' });
  const dr = await X(() => { p73DrillStart('plant'); const D = P73.drill; P.x = D.x; P.z = D.z; keys[bind('use')] = true; for (let i = 0; i < 260 && P73.drill; i++) p73DrillTick(1 / 60); keys[bind('use')] = false; return P73.lastDrill; });
  check('plant drill', dr && dr.k === 'plant' && dr.t >= 4, dr);
  await X(() => p73DrillStart('defuse')); await shot('drill'); await X(() => p73DrillStop(true));
  const pz = await X(() => { G.state = 'playing'; aimPauseButtons(); return !!document.querySelector('[data-p73d]'); }); check('drill buttons', pz, pz);

  // 25 final killcam (offline S&D, fake last kill)
  await startMatch('snd', { custom: true, map, perTeam: 3, players: 6 });
  const fk = await X(() => { for (let i = 0; i < 60; i++) potgTick(1 / 15); POTG.kills = [{ t: M.t - 1, head: true, dist: 12, key: 1 }]; const w = potgWanted(); return { w, final: P73.final, n: POTG.best && POTG.best.frames.length }; });
  check('final killcam', fk.w && fk.final, fk);
  // 28 HIGH NOON match
  await X(() => { try { leaveGame(); } catch (e) {} p73Noon(); }); await wait();
  const hn = await X(() => ({ noon: !!M.cfg.noon, n: M.entries.length, map: curMap, gun: WEAPONS[G.cur].def.cat })); check('high noon', hn.noon && hn.n === 2 && hn.gun === 'pi', hn); await shot('noon');
  // 27 zombies tracker
  await startMatch('zomb', { map: 'blackwell' });
  const zt = await X(() => { G.state = 'playing'; aimPauseButtons(); return p73EeHtml().length > 20; }); check('zombie story tracker', zt, zt);
  await X(() => { pauseGame && pauseGame(); }); await shot('ztracker');

  await X(() => { try { leaveGame(); } catch (e) {} });
  console.log(bad.length ? 'FAIL ' + bad.join(', ') : 'ALL OK');
  if (bad.length) process.exitCode = 1;
};
