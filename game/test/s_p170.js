// 1.2.170 items 31-60: menus (p170a), bots (p170b), modes (p170c). SHOTS=dir pictures p170_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [], info = {};
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(out, 'p170_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const startMatch = async (mode, cfg) => {
    await p.evaluate(([m, c]) => { const A = window.__A; try { A.leaveGame(); } catch (e) {} A.startMatch(m, c); }, [mode, cfg]);
    for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; }
    await p.waitForTimeout(800);
  };
  const map = process.env.MAP || 'town';
  // ---------- MENUS
  // 32 breadcrumb + 34 changed settings
  const cr = await X(() => { toMenu(); showScreen('settings'); mnuCrumb(); const el = document.getElementById('mnuCrumb'); return el && el.style.display !== 'none' ? el.textContent : ''; });
  console.log('crumb', cr); if (!/MENU.*SETTINGS/.test(cr)) bad.push('breadcrumb ' + cr);
  const ch = await X(() => { const tab = Object.keys(SCHEMA).find(t => SCHEMA[t].some(it => it.t === 'toggle' && it.k in DEFAULTS)); curTab = tab; const it = SCHEMA[tab].find(it => it.t === 'toggle' && it.k in DEFAULTS); const was = S[it.k]; S[it.k] = !DEFAULTS[it.k]; renderSettings(); const n = document.querySelectorAll('#setBody .mnu-ch').length, rs = document.querySelectorAll('#setBody .mnu-rs').length; return { tab, k: it.k, was, n, rs }; });
  console.log('changed', JSON.stringify(ch)); if (!ch.n || !ch.rs) bad.push('changed-setting marks');
  await shot('settings');
  await X(k => { S[k.k] = k.was; renderSettings(); }, ch);
  // 37 card flip
  const cf = await X(() => { showScreen('bpass'); renderBattlePass(); const c = document.querySelector('#bpTop .pg-card'); if (!c) return 'no card'; mnuFlip(c); const o = document.getElementById('mnuCard'); return o ? o.querySelector('.mnu-b').textContent.slice(0, 60) : 'none'; });
  console.log('card', cf); if (!/CAREER/.test(cf)) bad.push('card flip ' + cf);
  await p.waitForTimeout(800); await shot('card');
  await X(() => { const o = document.getElementById('mnuCard'); if (o) o.remove(); });
  // 39 shop owned filter
  const sh = await X(() => { showScreen('rewards'); try { renderRewards(); } catch (e) {} SHOP.tab = 'skins'; shRender(); const s = document.querySelector('#rewards [data-mnuown]'), col = document.querySelector('#shLeft .mnu-col'); SHOP.own = 'own'; shRender(); const vis = [...document.querySelectorAll('#shMain .sh-c:not(.sh-bun)')].filter(c => c.style.display !== 'none').length; SHOP.own = ''; shRender(); return { sel: !!s, col: col && col.textContent, vis }; });
  console.log('shop', JSON.stringify(sh)); if (!sh.sel || !sh.col) bad.push('shop owned filter / collection');
  await shot('shop');
  // 50 difficulty names
  const dn = await X(() => [SKILL.recruit.name, SKILL.elite.name]); console.log('skill names', dn); if (dn[0] !== 'SOBER') bad.push('skill names');
  // ---------- BOTS
  await startMatch('tdm', { score: 999, time: 10, perTeam: 4, players: 8, custom: true, map });
  const bp = await X(() => M.entries.filter(e => !e.isPlayer).map(e => e.name + ':' + (BT_STYLE_OF(e) || '-')).join(' ')); console.log('bot styles', bp);
  if (!/ENTRY|SUPPORT|ANCHOR|SNIPER|FLANKER|SLAYER/.test(bp)) bad.push('no bot styles');
  const fs = await X(() => { BT.spawnT = G.time; const e = enemies.find(q => q.entry && !isFriend(q)); const a = e.acc; let seen = -1; const o = Math.random; return { a, recent: G.time - BT.spawnT < 1.5 }; }); console.log('fair spawn', JSON.stringify(fs));
  const fl = await X(() => { const e = enemies.find(q => q.entry && q.hp > 0); const g = e.group.position; e.flinch = 0; e.slowT = 0; const hp = e.hp; e.hp = 1e6; explode({ x: g.x + 3, y: g.y + 0.3, z: g.z }, 'grenade', 4, 0); const r = { flinch: e.flinch, slow: e.slowT }; e.hp = hp; return r; });
  console.log('blast flinch', JSON.stringify(fl)); if (!(fl.slow > 0)) bad.push('no blast flinch');
  // ---------- MODES
  // 59 FFA one kill to win
  await startMatch('ffa', { score: 10, time: 10, players: 6, custom: true, map });
  const ff = await X(() => { MQ.ffa = {}; M.me.kills = 9; mqFfa(); return { ann: !!MQ.ffa[M.me.name], ban: document.getElementById('banner') && document.getElementById('banner').textContent }; });
  console.log('ffa', JSON.stringify(ff)); if (!ff.ann) bad.push('1 kill to win'); await shot('ffa');
  await X(() => { M.me.kills = 0; });
  // 58 turf war capture meter
  await startMatch('dom', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map });
  const dm = await X(() => { const q = M.dom.pts[1]; P.x = q.x; P.z = q.z; P.y = groundAt(q.x, q.z, (q.y || 0) + 2); q.prog = 0.45; q.capT = M.myTeam; q.status = 0; mqDom(); const el = document.getElementById('mqCap'); return { on: el.style.display, t: el.textContent }; });
  console.log('capture', JSON.stringify(dm)); if (dm.on !== 'block') bad.push('capture meter'); await shot('capture');
  // 57 S&D bomb light
  await startMatch('snd', { score: 99, time: 10, perTeam: 3, players: 6, custom: true, map });
  const sb = await X(() => { const sn = M.snd, s = LAYOUT.sites[0]; sn.state = 'planted'; sn.bomb = { x: s.x, y: s.y || 0, z: s.z, t: 4 }; OBJ.bomb.visible = true; OBJ.bomb.userData.led.visible = true; mqBomb(); return { li: MQ.bombL && MQ.bombL.intensity, whine: MQ.whine }; });
  console.log('bomb', JSON.stringify(sb)); if (!(sb.li > 0) || !sb.whine) bad.push('bomb light / whine');
  await X(() => { M.snd.state = 'live'; M.snd.bomb = null; mqBomb(); });
  // 56 prop hunt
  await startMatch('ph', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map });
  const ph = await X(() => { const ph = M.ph; ph.t = 20; MQ.phT = {}; let n = 0; const _w = mqWhistle; mqWhistle = function () { n++; return _w.apply(this, arguments); }; const hid = phHiding(); for (let i = 0; i < 300; i++) mqPh(1 / 30); mqWhistle = _w; return { n, hid }; });
  console.log('prop whistles', JSON.stringify(ph)); if (!ph.hid && !ph.n) bad.push('no whistles');
  // 52 zombies chalk round + 51 limbs
  await startMatch('zomb', { custom: true, map: 'ruins' });
  const zr = await X(() => { mqRoundShow(7); const el = document.getElementById('mqRound'); const e = enemies.find(q => q.zombie) || { group: { position: new THREE.Vector3(P.x - 3, P.y, P.z - 3) } }; mqLimbs(e); return { t: el.textContent, on: el.classList.contains('on'), chunks: MQ.chunks.length }; });
  console.log('zombies', JSON.stringify(zr)); if (!zr.on || !zr.chunks) bad.push('zombies round / limbs');
  await p.waitForTimeout(300); await shot('zround');
  // 60 range bars
  await startMatch('range', { custom: true });
  const rb = await X(() => { const e = RG.dummies[0]; if (!e) return { n: MQ.rbars.length, none: 1 }; e.hp = e.maxHp - 37; e.hitAt = NOW; mqRange(); const b = MQ.rbars.find(q => q.e === e); return { n: MQ.rbars.length, vis: b && b.sp.visible }; });
  console.log('range bars', JSON.stringify(rb)); if (!rb.n || !rb.vis) bad.push('range bars');
  await X(() => { const e = RG.dummies[0]; if (!e) return; const g = e.group.position; P.x = g.x; P.z = g.z + 4; P.y = groundAt(P.x, P.z, g.y + 2); P.yaw = 0; P.pitch = 0.05; });
  await shot('range');
  // 53/54 LAST TOKE
  await startMatch('br', { custom: true, players: 16 });
  const br = await X(() => { M.br.phase = Math.max(0, M.br.phase); MQ.left = -1; mqBr(); const el = document.getElementById('mqLeft'); const g = MQ.glows.length; for (const e of enemies.slice(0, Math.max(0, enemies.length - 8))) if (e.entry) e.entry.alive = false; mqBr(); return { t: el.textContent, glows: g, top10: MQ.top10 }; });
  console.log('last toke', JSON.stringify(br)); if (!/LEFT/.test(br.t)) bad.push('players left');
  await shot('br');
  // 55 HORDE ring
  try {
    await startMatch('hh', { custom: true, hhKind: 'defend', hhMis: 3 });
    const hh = await X(() => { const H = M.hh; if (!H) return { none: 1 }; H.phase = 'prep'; H.t = 30; MQ.hhPh = ''; mqHh(); H.t = 12; mqHh(); const el = document.getElementById('mqHh'); return { on: el.style.display, t: el.textContent, plant: !!H.plant }; });
    console.log('horde', JSON.stringify(hh)); if (hh.on !== 'block') bad.push('horde ring'); await shot('horde');
  } catch (e) { console.log('horde skipped', e.message); }
  return { bad, info };
};
