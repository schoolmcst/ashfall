// 1.2.156: gun level track, build of the week, range zone pops + distance dummy, TTK chart, soldier options + podium poses,
// the cat, lobby chatter + emotes, lobby time of day, zombies fly-in, squad card, match recap, settings + pad.
const path = require('path');
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp', bad = [], info = {}, only = (process.env.PART || '').split(',').filter(Boolean), on = k => !only.length || only.includes(k);
  const shot = n => p.screenshot({ path: path.join(out, 'p156_' + n + '.png') });
  await p.setViewportSize({ width: 1600, height: 900 });
  const skip = () => p.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(SKIP|LATER)/.test(b.textContent.trim())) b.click(); });
  await X(p, () => { S.sqvox = false; });
  // ---------------- guns
  if (on('guns')) {
    info.rew = await X(p, () => { const d = ARM.kv47; return [gs2Rewards(d, 5), gs2Rewards(d, 13)].map(x => JSON.stringify(x).slice(0, 120)); });
    info.lvUp = await X(p, () => { const d = ARMORY[0]; const st = grindStat(d.id); st.k = 14; G.cur = 0; WEAPONS[0] = WEAPONS[0] || {}; try { grindKill(false, 10, false); } catch (e) { return 'err ' + e.message; } return { last: GS2.last, k: st.k }; });
    info.week = await X(p, () => { const a = gs2Weekly(ARM.kv47), b = gs2Weekly(ARM.kv47); return [JSON.stringify(a) === JSON.stringify(b), a && a.n]; });
    if (!info.week[0] || !info.week[1]) bad.push('weekly build not stable ' + JSON.stringify(info.week));
    info.card = await X(p, () => { const c = socMyCard(); return c.bd; });
    info.ttk = await X(p, () => gs2Ttk(ARM.kv47, computeStats(ARM.kv47, {})).slice(0, 4));
    if (!info.ttk || !info.ttk.length) bad.push('no TTK steps');
    // gunsmith: track drawer, builds drawer with weekly, ADVANCED chart
    await p.evaluate(() => window.__A.openLoadout()); await p.waitForTimeout(1500); await skip(); await p.waitForTimeout(300);
    await X(p, () => { window.GS_ALL = 1; L3_OPEN('gs', 'p'); }); await p.waitForTimeout(1500);
    await X(p, () => l3Act('gs2:track')); await p.waitForTimeout(800);
    if (!(await p.evaluate(() => /GUN LEVEL/.test((document.getElementById('l3') || {}).textContent || '')))) bad.push('no level track');
    await shot('track');
    await X(p, () => l3Act('gs:builds')); await p.waitForTimeout(800);
    if (!(await p.evaluate(() => /BUILD OF THE WEEK/.test((document.getElementById('l3') || {}).textContent || '')))) bad.push('no build of the week');
    await shot('builds');
    await X(p, () => { L3.drawer = null; L3_OPEN('ws', 'p'); L3.adv = true; l3Render(); }); await p.waitForTimeout(1500);
    if (!(await p.evaluate(() => !!document.querySelector('#l3 svg.gs2-ttk, #l3Adv svg')))) bad.push('no TTK chart');
    await shot('ttk');
    await X(p, () => { L3.adv = false; });
    // range: distance dummy + zone pops
    await X(p, () => { window.FLY_OFF = 1; startRange(); }); await p.waitForTimeout(2500);
    info.dist = await X(p, () => { gs2DistSet(40); return { d: RG2.d, spot: !!RG2.spot }; });
    info.pops = await X(p, () => { const e = enemies.find(x => x.alive !== false) || enemies[0]; if (!e) return 'no dummy'; gbZoneMul(WEAPONS[G.cur], { zone: 'chest', enemy: e }); gbZoneMul(WEAPONS[G.cur], { head: true, enemy: e }); return GS2P.length; });
    if (!(info.pops > 0)) bad.push('no zone pops ' + info.pops);
    await p.waitForTimeout(600); await shot('range');
    await X(p, () => leaveGame()); await p.waitForTimeout(800);
  }
  // ---------------- soldier options + podium
  if (on('sol')) {
    await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(1500); await skip();
    await p.evaluate(() => { const t = document.querySelector('.cod-tile.primary'); t && t.click(); }); await p.waitForTimeout(3500); await skip(); await p.waitForTimeout(1000);
    await X(p, () => { PROG.look = { b: 0, t: 1, f: 1, h: 1, s: 0, u: -1, w: 1, g: 1, p: 1 }; }); await p.waitForTimeout(2500);
    info.look = await X(p, () => { const e = LR.sq[0]; return { grp: e && e.splG ? e.splG.children.length : -1, patch: !!(e && e.splP), look: e && e.look }; });
    await shot('lobby_hat');
    await p.keyboard.press('KeyO'); await p.waitForTimeout(800); await shot('editor');
    info.locks = await X(p, () => SPL2_API.locked ? SPL_UNLOCK.map((u, i) => SPL2_API.locked(SPL_U0 + i)) : null);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    for (const [w, g] of [[2, 2], [3, 3], [4, 4]]) { await X(p, a => { PROG.look = Object.assign({}, PROG.look, { w: a[0], g: a[1], p: a[0] + 1 }); }, [w, g]); await p.waitForTimeout(1800); await shot('lobby_w' + w); }
    // podium
    await X(p, () => { startMatch('ffa', { score: 999, time: 0, players: 6, skill: 'regular', custom: true, map: 'dustwater' }); }); await p.waitForTimeout(3000);
    info.pod = await X(p, () => { M.entries.forEach((e, i) => { e.score = (i + 1) * 100; e.kills = i; }); const h = podiumHtml(); return { imgs: (h.match(/pod-sol/g) || []).length }; });
    if (info.pod.imgs < 3) bad.push('podium pictures ' + JSON.stringify(info.pod));
    await X(p, () => { endMatch(M.entries.slice().sort((a, b) => b.score - a.score)[0]); }); await p.waitForTimeout(3500);
    await shot('podium');
    info.recap = await p.evaluate(() => { const b = document.getElementById('resRecap'); return b ? b.textContent.slice(0, 160) : null; });
    if (!info.recap || !/MATCH RECAP/.test(info.recap)) bad.push('no recap card');
    await p.evaluate(() => { const b = document.getElementById('resRecap'); b && b.scrollIntoView(); }); await shot('recap');
    await X(p, () => leaveGame()); await p.waitForTimeout(800);
  }
  // ---------------- the cat + lobby chatter + time of day
  if (on('room')) {
    await p.evaluate(() => window.__A.showScreen('menu')); await p.waitForTimeout(2500); await skip();
    await X(p, () => { RL.cat.x = 0.9; RL.cat.z = -2.2; RL.cat.st = 'sit'; RL.cat.t = 99; }); await p.waitForTimeout(1000);
    await X(p, () => { window.RL_KNOCK = 1; RL2_API.click(); });
    for (let i = 0; i < 16; i++) { await p.waitForTimeout(2500); info['knock' + i] = await X(p, () => RL2.k ? RL2.k.ph : (RL2.jar && RL2.jar.fall ? 'fallen' : 'none')); const ph = info['knock' + i]; if (ph === 'swipe' && !info.sw) { info.sw = 1; await shot('cat_swipe'); } if (ph === 'fallen' || ph === 'down') { await shot('cat_fallen'); break; } }
    info.jar = await X(p, () => RL2.jar && { fall: RL2.jar.fall, y: +RL2.jar.g.position.y.toFixed(2) });
    if (!info.jar || !(info.jar.fall || info.jar.y < 0.5)) bad.push('jar did not fall ' + JSON.stringify(info.jar));
    // purr: hearts
    await X(p, () => { RL2.k = null; RL.cat.st = 'sit'; RL.cat.y = 0; rl2Meow(true); }); await p.waitForTimeout(600);
    info.hearts = await X(p, () => RL2.hearts.length);
    // cat on the TV during the zoom
    await X(p, () => { window.RL_TVCAT = 1; window.TZ_OFF = 0; const i = MD.rows.findIndex(r => /MULTIPLAYER/.test(r.lab)); tzStart(i); window.TZ_AT && window.TZ_AT(0.25); }); await p.waitForTimeout(2500);
    info.tvcat = await X(p, () => RL.cat.st);
    if (info.tvcat !== 'tv') bad.push('cat not on the TV ' + info.tvcat);
    await shot('cat_tv');
    await X(p, () => { window.TZ_FREE && window.TZ_FREE(); window.RL_TVCAT = 0; });
    for (let i = 0; i < 40 && await X(p, () => !!(window.TZ_GET && window.TZ_GET().z)); i++) { await p.waitForTimeout(1000); if (i === 3) await p.keyboard.press('Space'); }
    await skip(); await X(p, () => { window.TZ_OFF = 1; });
    // lobby chatter + J emote (mp lobby)
    info.scr = await p.evaluate(() => window.__A.curScreen);
    if (info.scr !== 'lobby') { await p.evaluate(() => { const t = document.querySelector('.cod-tile.primary'); t && t.click(); }); await p.waitForTimeout(3500); await skip(); }
    await p.waitForTimeout(1500);
    await X(p, () => { RL2.chatT = 0; }); await p.waitForTimeout(1200);
    info.bub = await p.evaluate(() => { const b = document.getElementById('rl2Bub'); return b && b.style.display === 'block' ? b.textContent : null; });
    await p.keyboard.press('KeyJ'); await p.waitForTimeout(1200);
    info.emo = await X(p, () => LR.sq[0] && LR.sq[0].emo && LR.sq[0].emo.id);
    if (!info.emo) bad.push('J did not emote');
    await shot('lobby_emote');
    // time of day in the LAST TOKE + HORDE sets
    for (const k of ['br', 'hh']) for (const tod of ['morning', 'day', 'dusk', 'night']) {
      await X(p, a => { window.LS_TOD = a[1]; LS.force = a[0]; }, [k, tod]); await p.waitForTimeout(1800);
      const got = await X(p, k => LS.sets[k] && LS.sets[k].tod, k); if (got !== tod) bad.push(`tod ${k} ${tod} -> ${got}`);
      await shot(`tod_${k}_${tod}`);
    }
    await X(p, () => { window.LS_TOD = null; LS.force = null; });
  }
  // ---------------- zombies fly-in, squad card, settings
  if (on('fly')) {
    await X(p, () => { window.FLY_OFF = 0; startMatch('zomb', { map: 'blackwell' }); }); await p.waitForTimeout(800);
    info.zfly = await X(p, () => ({ on: FLY.on, z: FLY.zomb, hold: +G.holdT.toFixed(1) }));
    if (!info.zfly.on || !info.zfly.z) bad.push('no zombies fly-in ' + JSON.stringify(info.zfly));
    await X(p, () => window.FLY_AT(2.2)); await p.waitForTimeout(2500); await shot('zfly');
    await X(p, () => { FLY.hold = null; }); for (let i = 0; i < 40 && await X(p, () => FLY.on); i++) await p.waitForTimeout(1000);
    info.zflyEnd = await X(p, () => ({ on: FLY.on, hold: G.holdT, state: G.state, brk: Z.breakT }));
    if (info.zflyEnd.on) bad.push('zombies fly-in did not end');
    await X(p, () => leaveGame()); await p.waitForTimeout(800);
    await X(p, () => { S.flyIn = false; startMatch('tdm', { score: 999, time: 0, perTeam: 6, skill: 'regular', custom: true, map: 'dustwater' }); }); await p.waitForTimeout(800);
    info.flyOff = await X(p, () => FLY.on); if (info.flyOff) bad.push('MAP FLY-IN off did not stop it');
    await X(p, () => { S.flyIn = true; leaveGame(); }); await p.waitForTimeout(600);
    info.settings = await X(p, () => SCHEMA.GAMEPLAY.filter(r => r.k === 'flyIn' || r.k === 'roomLife').length);
    if (info.settings !== 2) bad.push('settings rows ' + info.settings);
    // squad card
    await X(p, () => { M = M || {}; });
    info.crew = await X(p, () => { const m0 = M; M = { br: {}, squad: 4, entries: [{ isPlayer: true, team: 0 }, { name: 'DANK', team: 0 }, { name: 'KUSH', team: 0 }, { name: 'BLAZE', team: 0 }, { name: 'NOPE', team: 1 }], myTeam: 0, mode: 'br' }; mpCrewCard(); const t = document.getElementById('mpCrew').textContent; M = m0; return t; });
    if (!/DANK/.test(info.crew || '')) bad.push('crew card ' + info.crew);
    await p.waitForTimeout(1200); await shot('crew');
  }
  if (bad.length) throw new Error(bad.join('; ') + ' ' + JSON.stringify(info));
  return info;
};
