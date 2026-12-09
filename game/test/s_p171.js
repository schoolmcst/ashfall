// 1.2.171 items 61-100: progress (p171a), sound (p171b), controller / accessibility / performance (p171c). SHOTS=dir pictures p171_*
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS, bad = [], info = {};
  const X = (f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
  const shot = async n => { if (out) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(out, 'p171_' + n + '.png') }); } };
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const startMatch = async (mode, cfg) => {
    await p.evaluate(([m, c]) => { const A = window.__A; try { A.leaveGame(); } catch (e) {} A.startMatch(m, c); }, [mode, cfg]);
    for (let i = 0; i < 160; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__A.G.state === 'playing' && !(window.__A.G.holdT > 0))) break; }
    await p.waitForTimeout(800);
  };
  const map = process.env.MAP || 'town';
  // 63 daily streak: yesterday -> day 3 pays 250
  const lg = await X(() => { const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); PROG.login = { d: y, n: 2 }; const dz = PROG.dz | 0; document.getElementById('pg7Day') && document.getElementById('pg7Day').remove(); const r = pg7Login(); pg7LoginCard(r); return { r, paid: (PROG.dz | 0) - dz, again: pg7Login() }; });
  console.log('login', JSON.stringify(lg)); if (!lg.r || lg.r.day !== 3 || lg.paid !== 250 || lg.again) bad.push('login streak');
  await shot('streak');
  // 68 pass scrub
  const bp = await X(() => { showScreen('bpass'); renderBattlePass(); const s = document.querySelector('#bpScrub input'); if (!s) return null; s.value = 37; s.oninput(); return { page: BPV.page, sel: BPV.sel && BPV.sel.t }; });
  console.log('scrub', JSON.stringify(bp)); if (!bp || bp.page !== 3 || bp.sel !== 37) bad.push('pass scrub'); await shot('bpass');
  // 69 prestige cinematic
  await X(() => { toMenu(); pg7PresCin(3); }); await p.waitForTimeout(2200); await shot('prestige'); await X(() => { const e = document.getElementById('prsCin'); if (e) e.remove(); });
  // 65 titles + 70 favourites
  const tt = await X(() => { PROG.ach = PROG.ach || {}; PROG.ach.first = 1; PROG.ttl = 'first'; const t = prcTitle(5, 0); PROG.ttl = ''; return t; }); console.log('title', tt); if (tt !== 'FIRST BLOOD') bad.push('title ' + tt);
  const fv = await X(() => { const id = Object.keys(COS).find(k => COS[k].kind === 'camo' && !camoPerGun(COS[k])); PROG.owned[id] = 1; PROG.favC = [id]; S.favRand = true; const was = PROG.equip.all; const got = pg7FavPick(); S.favRand = false; PROG.equip.all = was; return got === id; }); if (!fv) bad.push('favourite pick');
  // 93 save skip
  const sv = await X(() => { const a = P7J.skip; saveProg(); saveProg(); saveSettings(); saveSettings(); return P7J.skip - a; }); console.log('save skips', sv); if (sv < 2) bad.push('save skip');
  // 83/90 controller tab
  const pd = await X(() => { showScreen('settings'); curTab = Object.keys(SCHEMA).find(t => SCHEMA[t].some(it => it.k === 'padDeadzone')); renderSettings(); const b = document.getElementById('p7jPad'); if (b) b.scrollIntoView(); return !!b && !!b.querySelector('svg'); });
  console.log('pad box', pd); if (!pd) bad.push('pad tester'); await shot('pad');
  // 84 enemy colour
  const ec = await X(() => { S.enemyCol = 'purple'; p7jApply('enemyCol'); const c = TEAM_COL[1]; S.enemyCol = 'off'; p7jApply('enemyCol'); return [c, TEAM_COL[1]]; }); console.log('enemy colour', ec); if (ec[0] !== '#b04aff') bad.push('enemy colour');
  // 97 error box
  await X(() => { showErr('test error one'); showErr('test error two'); });
  const er = await X(() => { const e = document.getElementById('err'); return { all: !!e.querySelector('[data-erra]'), rep: lnReport().includes('STARTUP') }; }); console.log('errbox', JSON.stringify(er)); if (!er.all || !er.rep) bad.push('error box');
  await shot('err'); await X(() => { const e = document.getElementById('err'); e.style.display = 'none'; });
  // 95 nav cache: load the same map twice
  await startMatch('tdm', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map });
  await startMatch('tdm', { score: 999, time: 10, perTeam: 3, players: 6, custom: true, map });
  const nv = await X(() => ({ ms: P7J.navMs, warm: P7J.warm })); console.log('nav', JSON.stringify(nv));
  const walk = await X(() => { const e = enemies.find(q => q.entry && q.hp > 0); const a = { x: e.group.position.x, z: e.group.position.z }; for (let i = 0; i < 90; i++) updateBots(1 / 30); return Math.hypot(e.group.position.x - a.x, e.group.position.z - a.z); }); console.log('bot moved after cached nav', walk.toFixed(2));
  // 66 kill counter + 64 charm
  const kc = await X(() => { const id = WEAPONS[G.cur].def.id; PROG.kcg = { [id]: 1 }; grindStat(id).k = 1234; pg7KcTick(); const pl = gunObjs[G.cur].userData.pg7kc; return pl ? pl.visible : null; }); console.log('kill counter', kc); if (!kc) bad.push('kill counter');
  await shot('killcounter');
  // 74 ear ringing + 72/75 beds
  const ea = await X(() => { G.health = 1e6; explode({ x: P.x + 3, y: P.y + 0.5, z: P.z }, 'grenade', 2, 0, null); return SND7.muf; }); console.log('muffle', ea);
  // 86 hold to skip: a tap asks, holding skips
  const hs = await X(() => { HSK.want = null; tzSkip(); return { want: HSK.want }; }); console.log('hold-skip (no TZ running)', JSON.stringify(hs));
  return { bad, info };
};
