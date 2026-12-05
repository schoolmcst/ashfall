// 1.2.160 polish: assists, kill popup, feed icons, damage arcs, smooth health, MVP card, PROGRESS count-up.
const X = (p, f, a) => p.evaluate(([src, a]) => window.GS_EV('(' + src + ')')(a), [f.toString(), a]);
module.exports = async p => {
  const bad = [];
  await p.evaluate(() => document.querySelectorAll('.onb-ov').forEach(o => o.remove()));
  await X(p, () => startMatch('tdm', { map: 'killhouse' }));
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(1000); if (await X(p, () => G.state === 'playing')) break; }
  await X(p, () => { G.state = 'playing'; G.holdT = 0; const l = document.getElementById('loadscr'); if (l) l.style.display = 'none'; });
  // assist: I hurt an enemy, a teammate bot finishes it
  let r = await X(p, () => {
    const foe = enemies.find(e => e.entry && e.entry.team !== M.myTeam), mate = enemies.find(e => e.entry && e.entry.team === M.myTeam);
    if (!foe || !mate) return { err: 'no bots', n: enemies.length };
    foe.spawnProt = 0; const s0 = M.me.score, g0 = G.score;
    damageEnemy(foe, 20, false, null, false, 'player'); damageEnemy(foe, 999, false, null, false, mate);
    return { a: M.me.assists | 0, ds: M.me.score - s0, dg: G.score - g0, pop: document.querySelector('#pop div') ? document.querySelector('#pop div').textContent : '' };
  });
  console.log('assist', JSON.stringify(r)); if (r.a !== 1 || r.ds !== 50 || r.dg !== 50 || !/ASSIST/.test(r.pop)) bad.push('assist ' + JSON.stringify(r));
  // my kill: ELIMINATED popup + feed with the headshot icon
  r = await X(p, () => { const foe = enemies.find(e => e.entry && e.entry.team !== M.myTeam); if (!foe) return { err: 1 }; foe.spawnProt = 0; damageEnemy(foe, 999, true, null, false, 'player');
    const d = document.querySelector('#pop div'); return { cls: d && d.className, txt: d && d.textContent, hs: !!document.querySelector('#feed .p6hs') }; });
  console.log('kill', JSON.stringify(r)); if (!/p6k/.test(r.cls || '') || !/ELIMINATED/.test(r.txt || '') || !r.hs) bad.push('kill ' + JSON.stringify(r));
  // damage arcs + smooth health
  r = await X(p, () => { G.spawnProt = 0; G.health = 100; P6_GET().hpD = 100; hurtPlayer(40, P.x + 6, P.z, false); hurtPlayer(10, P.x - 6, P.z, false); return { arcs: P6_GET().arcs.length, hp: G.health }; });
  await p.waitForTimeout(150);
  const mid = await X(p, () => ({ shown: +document.getElementById('thNum').textContent, arcs: document.querySelectorAll('#p6Dir .p6a').length, drain: !!document.getElementById('p6Drain') }));
  console.log('hurt', JSON.stringify(r), JSON.stringify(mid)); if (r.arcs !== 2 || mid.arcs !== 2 || !mid.drain) bad.push('arcs ' + JSON.stringify([r, mid]));
  await p.waitForTimeout(1500);
  r = await X(p, () => [+document.getElementById('thNum').textContent, Math.round(G.health)]); if (Math.abs(r[0] - r[1]) > 1) bad.push('hp number ' + r);
  // board has the A column
  await p.keyboard.down('Tab'); await p.waitForTimeout(800);
  r = await X(p, () => [...document.querySelectorAll('#board .s6-hd')][0].textContent); await p.keyboard.up('Tab');
  if (!/K\s*D\s*A\s*K\/D/.test(r.replace(/\s+/g, ' ')) && !r.includes('KDAK/D')) bad.push('head ' + r);
  // MVP card + PROGRESS count-up
  await X(p, () => { M.me.score = 99999; M.me.kills = 30; endMatch(); }); await p.waitForTimeout(5000);
  r = await X(p, () => ({ mvp: !!document.getElementById('p6Mvp') })); if (!r.mvp) bad.push('mvp');
  await p.keyboard.press('Digit4'); await p.waitForTimeout(200);
  const c0 = await X(p, () => (document.querySelector('#resXP .pg-res-h b') || {}).textContent || '');
  await p.waitForTimeout(2500);
  const c1 = await X(p, () => (document.querySelector('#resXP .pg-res-h b') || {}).textContent || '');
  console.log('count', c0, '->', c1); if (c1 && c0 === c1) bad.push('count did not run ' + c0);
  await X(p, () => leaveGame());
  return bad;
};
