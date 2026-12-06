// 1.2.166 (20 items): plus166a (loadout), plus166b (match), plus166c (profile / menus / social). PART=a,b,c  SHOTS=dir pictures p166_*.
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [], errs = [], parts = (process.env.PART || 'a,b,c').split(','); p.on('pageerror', e => errs.push(String(e)));
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'p166_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const click = async sel => { const r = await X(s => { const b = document.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, t = document.elementFromPoint(x, y); return { x, y, ok: !!t && (t === b || b.contains(t)) }; }, sel);
    if (!r) { bad.push('missing ' + sel); return false; } if (!r.ok) bad.push('covered ' + sel); await p.mouse.click(r.x, r.y); await p.waitForTimeout(450); return true; };
  const startMatch = async (mode, cfg) => {
    await p.evaluate(([m, c]) => { const A = window.__A; try { A.leaveGame(); } catch (e) {} A.startMatch(m, c); }, [mode, cfg]);
    for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; }
    await p.waitForTimeout(800);
  };
  if (parts.includes('a')) {
    await X(() => { showScreen('menu'); document.querySelector('.cod-tile.primary').click(); }); await p.waitForTimeout(2000);
    await X(() => { PROG.grind = PROG.grind || {}; PROG.grind.marc = { k: 30 }; openLoadout(); }); await p.waitForTimeout(1500);
    // 4 favourites + sort
    let s = await X(() => ({ cards: document.querySelectorAll('#l3 .l3-card').length, stars: document.querySelectorAll('#l3 .pf-star').length, sort: document.querySelectorAll('#l3 .pf-sort button').length }));
    console.log('ws', JSON.stringify(s)); if (!s.stars || s.stars !== s.cards || s.sort !== 5) bad.push('stars/sort ' + JSON.stringify(s));
    const last = await X(() => { const c = [...document.querySelectorAll('#l3 .l3-card')]; return c[c.length - 1].dataset.l3.slice(3); });
    await click(`#l3 .l3-card[data-l3="eq:${last}"] .pf-star`);
    await click('#l3 [data-l3="srt:fav"]');
    s = await X(() => ({ first: document.querySelector('#l3 .l3-card').dataset.l3.slice(3), fav: PROG.favG.slice(), sort: PROG.l3sort, cur: activeClass().p }));
    console.log('fav', last, JSON.stringify(s)); if (s.first !== last || !s.fav.includes(last) || s.sort !== 'fav') bad.push('favourite sort ' + JSON.stringify(s));
    if (s.cur === last) bad.push('star click equipped the gun');
    await shot('ws_fav');
    await click('#l3 [data-l3="srt:new"]'); s = await X(() => document.querySelector('#l3 .l3-card').dataset.l3.slice(3)); console.log('newest first', s);
    await click('#l3 [data-l3="srt:def"]');
    // 3 locked part progress
    const lk = await X(() => { const d = ARM.marc, sl = slotsFor(d).find(x => attFor(d, x).some(a => gsLocked(d, a))); if (!sl) return null; L3.mode = 'gs'; loRow = 'pa'; L3.tab = 'att'; L3.drawer = sl; activeClass().p = 'marc'; l3Render();
      const n = document.querySelector('#l3Dr .gslk'); return n ? { txt: n.querySelector('.gs-lock').textContent, bar: !!n.querySelector('.pf-lk i') } : 'none'; });
    console.log('locked', JSON.stringify(lk)); if (!lk || !lk.bar || !/MORE KILL/.test(lk.txt)) bad.push('locked part progress ' + JSON.stringify(lk));
    await shot('locked');
    // 1 + 5 playstyle and perk preview
    await X(() => { L3.drawer = null; L3.mode = 'ws'; loRow = 'p'; l3Render(); });
    await click('[data-l3="cls"]');
    s = await X(() => ({ tag: (document.querySelector('#pkClass .pf-tag') || {}).textContent, anim: !!document.querySelector('#pkInfo .pf-anim .pf-ln, #pkInfo .pf-anim .pf-two, #pkInfo .pf-anim .pf-arc') }));
    console.log('style', JSON.stringify(s)); if (!s.tag || !s.anim) bad.push('style/anim ' + JSON.stringify(s));
    const styles = await X(() => CLASSES.map(c => pfStyle(c).k)); console.log('class styles', styles.join(', '));
    await shot('perk_anim');
    for (const sl of ['k3', 'e', 'fu']) { await click(`[data-l3="pks:${sl}"]`); const a = await X(() => !!document.querySelector('#pkInfo .pf-anim')); if (!a) bad.push('no anim ' + sl); }
    await shot('perk_anim_fu');
    // 2 compare
    await click('#pkClass [data-l3="pfcmp"]');
    s = await X(() => ({ on: !!document.getElementById('pfCmp'), cols: document.querySelectorAll('#pfCmp .pf-col').length, diff: document.querySelectorAll('#pfCmp .pf-r.diff').length, cmp: PFC.cmp }));
    console.log('compare', JSON.stringify(s)); if (!s.on || s.cols !== 2) bad.push('compare ' + JSON.stringify(s));
    await p.waitForTimeout(800); await shot('compare');
    await X(() => loadoutTab(1)); const c2 = await X(() => PFC.cmp); if (c2 === s.cmp) bad.push('compare LB/RB');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    s = await X(() => ({ on: !!document.getElementById('pfCmp'), m: L3.mode })); if (s.on || s.m !== 'pk') bad.push('compare escape ' + JSON.stringify(s));
  }
  if (parts.includes('b')) {
    await startMatch('tdm', { score: 75, time: 5, perTeam: 4, players: 8, custom: true });
    // 8 music
    let s = await X(() => { G.lastHit = G.time; return mxIntensity(); }); console.log('music intensity hurt', s); if (!(s > 0.5)) bad.push('music intensity ' + s);
    // 7 near miss
    s = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x)); const from = e.group.position.clone().setY(1.5); const to = new THREE.Vector3(P.x + 0.4, P.y + P.eye, P.z + 0.4); nmMiss(from, to, from.distanceTo(to)); return NM.n; });
    console.log('near miss rays', s); if (!(s >= 1)) bad.push('near miss');
    // 6 showcase
    await X(() => { G.state = 'playing'; }); await p.keyboard.down('KeyF'); await p.waitForTimeout(1500); console.log('dbg', JSON.stringify(await X(() => ({ st: G.state, f: !!keys.KeyF, bind: bind('inspect'), hold: IN.hold }))));
    s = await X(() => ({ on: IN.on, k: IN.k, lab: (document.querySelector('#inLab.on h3') || {}).textContent }));
    console.log('showcase', JSON.stringify(s)); if (!s.on || !s.lab) bad.push('showcase ' + JSON.stringify(s));
    await shot('showcase');
    await p.keyboard.up('KeyF'); await p.waitForTimeout(600); s = await X(() => IN.on); if (s) bad.push('showcase stays on');
    // 10 headshot punch
    s = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); const hp0 = e.hp; e.spawnProt = 0; damageEnemy(e, 999, true, new THREE.Vector3(0, 0, -1)); return { hp0, hp: e.hp, t: HSP.t, f: !!document.querySelector('#hsPunch.on') }; });
    console.log('punch', JSON.stringify(s)); if (!s.f) bad.push('headshot punch');
    // 9 death recap
    s = await X(() => { const e = enemies.find(x => x.entry && !isFriend(x) && x.hp > 0); e.spawnProt = 0; damageEnemy(e, 20, false, new THREE.Vector3(0, 0, -1)); G.spawnProt = 0; G.killer = e; hurtPlayer(e.dmg * botFall(e, 40), e.group.position.x, e.group.position.z); hurtPlayer(e.dmg * 1.7, e.group.position.x, e.group.position.z); G.killer = e; hurtPlayer(200, e.group.position.x, e.group.position.z);
      const b = document.getElementById('rcBox'); return { on: !!(b && b.classList.contains('on')), hits: b ? b.querySelectorAll('.rc-hits > div').length : 0, txt: b ? b.textContent.slice(0, 160) : '' }; });
    console.log('recap', JSON.stringify(s)); if (!s.on || s.hits < 3) bad.push('death recap ' + JSON.stringify(s));
    await p.waitForTimeout(600); await shot('recap');
  }
  if (parts.includes('c') && typeof module.exports.c === 'function') await module.exports.c(p, X, bad, shot, click, startMatch);
  if (errs.length) bad.push('errors ' + errs.slice(0, 3).join(' | '));
  return bad.length ? 'FAIL ' + bad.join(' ; ') : 'PASS';
};
module.exports.c = async (p, X, bad, shot, click, startMatch) => {
  await startMatch('tdm', { score: 75, time: 5, perTeam: 3, players: 6, custom: true });
  // 13 trophy progress
  let s = await X(() => { const c = achCnt(); c.heads = 46; delete PROG.ach.h50; PROG.achNear = {}; achCheck(); const el = document.getElementById('apPop'); return { on: !!(el && el.classList.contains('on')), txt: el ? el.textContent : '' }; });
  console.log('trophy pop', JSON.stringify(s)); if (!s.on || !/46 \/ 50/.test(s.txt)) bad.push('trophy progress ' + JSON.stringify(s));
  await shot('trophy');
  // 18 tips
  s = await X(() => { PROG.kr = { smg: { n: 20, s: 150 }, ar: { n: 30, s: 1100 } }; return ptTips(); }); console.log('tips', JSON.stringify(s)); if (s.length < 2) bad.push('tips');
  // 14 + 12 a finished match with a gun level up
  s = await X(() => { const id = WEAPONS[0].def.id; GLV.start[id] = 1; PROG.grind = PROG.grind || {}; PROG.grind[id] = Object.assign(PROG.grind[id] || {}, { k: 60 }); MS.kills = 7; MS.deaths = 3; MS.shots = 90; MS.hits = 31; endMatch(M.myTeam); return id; });
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(500); if (await X(() => curScreen === 'results')) break; }
  await p.waitForTimeout(1500);
  s = await X(() => ({ scr: curScreen, pop: !!document.querySelector('#glvPop.on'), res: !!document.getElementById('glvRes'), hist: MH.list.length, last: MH.list[MH.list.length - 1] && MH.list[MH.list.length - 1].k }));
  console.log('results', JSON.stringify(s)); if (!s.pop || !s.res) bad.push('gun level up ' + JSON.stringify(s)); if (!s.hist || s.last !== 7) bad.push('history not saved');
  await shot('levelup');
  await X(() => { try { esTab('prog'); } catch (e) {} }); await shot('levelup_prog');
  // fake a few more matches for the charts
  await X(() => { const b = MH.list[MH.list.length - 1]; for (let i = 0; i < 9; i++) MH.list.push(Object.assign({}, b, { t: Date.now() - (10 - i) * 3600e3, k: 3 + (i * 7) % 11, d: 2 + (i * 5) % 7, hi: 20 + i * 3, sh: 80, w: i % 3 === 0 ? -1 : 1, map: ['RUINS', 'THE DOCKS', 'OLD TOWN'][i % 3] })); });
  await X(() => { try { leaveGame(); } catch (e) {} statOnline = false; statTab = 'TRENDS'; renderStats(); showScreen('career'); });
  await p.waitForTimeout(800);
  s = await X(() => ({ svg: document.querySelectorAll('#stBody .mh-svg').length, wl: document.querySelectorAll('#stBody .mh-wl i').length }));
  console.log('trends', JSON.stringify(s)); if (s.svg < 3 || s.wl < 5) bad.push('trends ' + JSON.stringify(s));
  await shot('trends');
  await click('#stTabs [data-st="HISTORY"]'); s = await X(() => document.querySelectorAll('#stBody tr[data-mh]').length); console.log('history rows', s); if (s < 5) bad.push('history rows ' + s);
  await shot('history');
  await click('#stBody tr[data-mh]'); s = await X(() => ({ rows: document.querySelectorAll('#stBody .mh-det tr').length, sel: MH.sel })); console.log('history detail', JSON.stringify(s)); if (s.rows < 3) bad.push('history detail');
  await shot('history_detail');
  // 17 graphics previews
  await X(() => { showScreen('settings'); curTab = 'VIDEO'; renderSettings(); }); await p.waitForTimeout(500);
  const pos = await X(() => { const r = document.querySelector('#settings [data-gk="shadows"]'); if (!r) return null; r.scrollIntoView({ block: 'center' }); const b = r.getBoundingClientRect(); return [b.left + 60, b.top + b.height / 2, document.querySelectorAll('#settings [data-gk]').length]; });
  console.log('gfx rows', JSON.stringify(pos)); if (!pos) bad.push('no gfx preview rows'); else { await p.mouse.move(pos[0], pos[1]); await p.waitForTimeout(500); s = await X(() => !!document.querySelector('#gvPv.on img')); if (!s) bad.push('gfx preview not shown'); await shot('gfx_shadows'); }
  const pos2 = await X(() => { const r = document.querySelector('#settings [data-gk="bloom"]'); if (!r) return null; r.scrollIntoView({ block: 'center' }); const b = r.getBoundingClientRect(); return [b.left + 60, b.top + b.height / 2]; });
  if (pos2) { await p.mouse.move(pos2[0], pos2[1]); await p.waitForTimeout(400); await shot('gfx_bloom'); }
  // 16 text size
  await X(() => { S.textSize = 'large'; curTab = 'GAMEPLAY'; renderSettings(); }); await p.waitForTimeout(700);
  s = await X(() => ({ cls: document.body.classList.contains('ts-large'), z: getComputedStyle(document.getElementById('settings')).zoom }));
  console.log('text size', JSON.stringify(s)); if (!s.cls) bad.push('text size'); await shot('textsize_large');
  await X(() => { S.textSize = 'normal'; }); await p.waitForTimeout(500);
  // 15 controller pictures
  await X(() => { window.PG_FORCE = 'ps'; document.body.classList.add('padnav'); openLoadout(); }); await p.waitForTimeout(1600);
  s = await X(() => ({ ps: document.querySelectorAll('.pgl.ps').length, n0: PAD_NAMES[0] }));
  console.log('pad ps', JSON.stringify(s)); if (!s.ps || s.n0 !== '✕') bad.push('playstation glyphs ' + JSON.stringify(s)); await shot('pad_ps');
  await X(() => { window.PG_FORCE = 'xb'; }); await p.waitForTimeout(1200); s = await X(() => ({ xb: document.querySelectorAll('.pgl.xb').length, n0: PAD_NAMES[0] })); console.log('pad xb', JSON.stringify(s)); if (!s.xb || s.n0 !== 'A') bad.push('xbox glyphs');
  await shot('pad_xb');
  await X(() => { window.PG_FORCE = null; document.body.classList.remove('padnav'); try { l3Close(); } catch (e) {} }); await p.waitForTimeout(700);
  s = await X(() => document.querySelectorAll('.pgl').length); if (s) bad.push('glyphs left after the pad ' + s);
  // 19 recent players
  await X(() => { PROG.recent = [{ c: 'QZ7K2M', n: 'TOKEMASTER', t: Date.now() - 600e3, m: 'ONLINE TEAM DEATHMATCH', map: 'RUINS', g: 3, same: true }, { c: 'HB4X9P', n: 'LEAFY', t: Date.now() - 7200e3, m: 'ONLINE HARDPOINT', map: 'THE DOCKS', g: 1 }]; openLeaderboard(); SOC.lbSort = 'recent'; renderLeaderboard(); });
  await p.waitForTimeout(500); s = await X(() => document.querySelectorAll('#lbBody [data-mr]').length); console.log('recent buttons', s); if (s !== 2) bad.push('recent players ' + s);
  await shot('recent');
  // 20 December in the back room
  await X(() => { XM.force = true; showScreen('menu'); }); await p.waitForTimeout(3500);
  s = await X(() => ({ g: !!(XM.g && XM.g.isObject3D), bulbs: XM.bulbs.length, vis: XM.g && XM.g.visible }));
  console.log('december', JSON.stringify(s)); if (!s.g || s.bulbs < 40 || !s.vis) bad.push('december room ' + JSON.stringify(s));
  await shot('december');
  await X(() => { MD.vk = 0; }); 
};
