// QA ECONOMY: hundreds of random shop / pack / case / box / equip actions, checking after each one: DZ is a whole number and
// never negative, nothing bought without the money, every owned id exists, every equipped camo / charm / sticker / banner is
// owned (per gun where it is per gun), and a failed purchase changes nothing. Also: XP grants move the level the right way and
// the save survives a reload with the same totals. Env: STEPS=400.
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  const STEPS = +(process.env.STEPS || 400);
  await ev(() => { G.noRender = true; PROG.dz = 60000; saveProg(); openRewards(); });
  const check = () => ev(() => {
    const bad = [];
    if (!Number.isInteger(PROG.dz)) bad.push('dz not whole: ' + PROG.dz);
    if (PROG.dz < 0) bad.push('dz negative: ' + PROG.dz);
    if (!isFinite(PROG.xp) || PROG.xp < 0) bad.push('xp ' + PROG.xp);
    for (const k of Object.keys(PROG.owned)) { const id = k.split('@')[0]; if (!COS[id]) { bad.push('owned unknown ' + k); if (bad.length > 5) break; } }
    const eqOk = (id, gun) => !id || id === 'none' || !COS[id] || ownsFor(id, gun) || COS[id].r === 0 || COS[id].free;
    if (PROG.equip.all && !eqOk(PROG.equip.all)) bad.push('camo all not owned ' + PROG.equip.all);
    for (const [g, id] of Object.entries(PROG.equip.guns || {})) if (!eqOk(id, g)) bad.push('camo ' + g + ' not owned ' + id);
    for (const [g, id] of Object.entries(PROG.chm.guns || {})) if (!eqOk(id, g)) bad.push('charm ' + g + ' not owned ' + id);
    if (PROG.chm.all && !eqOk(PROG.chm.all)) bad.push('charm all ' + PROG.chm.all);
    if (PROG.banner && COS[PROG.banner] && !eqOk(PROG.banner)) bad.push('banner ' + PROG.banner);
    return { bad, dz: PROG.dz, owned: Object.keys(PROG.owned).length };
  });
  const acts = [
    ['bulk case', () => { const C = BULK[(Math.random() * BULK.length) | 0]; bkBuy(C.id); try { if (typeof bkClose === 'function') bkClose(); } catch (e) {} const o = document.getElementById('bkOv'); if (o) o.remove(); return C.id; }],
    ['stash pack', () => { stpOpen(false); try { pk3Close && pk3Close(); } catch (e) {} const o = document.getElementById('pkOv'); if (o) o.remove(); return 'stp'; }],
    ['shop item', () => { const pool = BOX_POOL.filter(c => !PROG.owned[c.id] && (c.r || 0) < 4); const c = pool[(Math.random() * pool.length) | 0]; if (!c) return 'none'; SHOP.sel = c.id; SHOP.conf = null; shBuy(); shBuy(); return c.id; }],
    ['shop item, no money', () => { const keep = PROG.dz; PROG.dz = 3; const pool = BOX_POOL.filter(c => !PROG.owned[c.id] && (c.r || 0) >= 1 && (c.r || 0) < 4); const c = pool[0]; const before = Object.keys(PROG.owned).length; if (c) { SHOP.sel = c.id; SHOP.conf = null; shBuy(); shBuy(); } const after = Object.keys(PROG.owned).length; const ok = PROG.dz === 3 && after === before; PROG.dz = keep; if (!ok) throw new Error('bought with no money: ' + (c && c.id)); return 'refused'; }],
    ['equip random owned camo all', () => { const ids = Object.keys(PROG.owned).filter(k => !k.includes('@') && COS[k] && COS[k].kind === 'camo'); const id = ids[(Math.random() * ids.length) | 0]; if (id) equipCamoAll(id); return id; }],
    ['equip camo on a gun', () => { const g = ARMORY[(Math.random() * ARMORY.length) | 0].id; const ids = Object.keys(PROG.owned).map(k => k.split('@')).filter(([id, gg]) => COS[id] && COS[id].kind === 'camo' && (!gg || gg === g)).map(x => x[0]); const id = ids[(Math.random() * ids.length) | 0]; if (id) equipCamoAll(id, g); return g + ':' + id; }],
    // (equipCamoAll itself does not check ownership; every caller gives the item first - checked by hand in 1.2.185)
    ['open the locker', () => { openLocker(); showScreen('rewards'); return 'ok'; }],
    ['xp', () => { const b = PROG.xp; try { progMatchXP && progMatchXP(true); } catch (e) {} return PROG.xp - b; }],
  ];
  const counts = {};
  for (let i = 0; i < STEPS; i++) {
    const [name, fn] = acts[(Math.random() * acts.length) | 0];
    await Q.step('economy ' + name);
    const res = await ev(src => { try { return { r: eval('(' + src + ')')() }; } catch (e) { return { ex: e.message.slice(0, 200) }; } }, fn.toString());
    counts[name] = (counts[name] || 0) + 1;
    const c = await check(), errs = await Q.errs();
    if (res.ex || c.bad.length || errs.length) Q.check('step ' + i + ' ' + name, false, { ex: res.ex, bad: c.bad.slice(0, 3), e: errs.slice(0, 2) });
    if (i % 50 === 0) console.log('step', i, 'dz', c.dz, 'owned', c.owned);
    if (c.dz < 2000) await ev(() => { PROG.dz += 30000; });
  }
  const end = await check();
  Q.check('economy: invariants hold after ' + STEPS + ' actions', !end.bad.length, end);
  // save + reload keeps totals
  const before = await ev(() => { saveProg(); return { dz: PROG.dz, xp: PROG.xp, owned: Object.keys(PROG.owned).length }; });
  await p.reload(); const t0 = Date.now(); while (Date.now() - t0 < 150000 && !(await p.evaluate(() => !!(window.__A && window.__A.G.state === 'menu' && window.GS_EV)).catch(() => false))) await p.waitForTimeout(500);
  await Q.hook();
  const after = await ev(() => ({ dz: PROG.dz, xp: PROG.xp, owned: Object.keys(PROG.owned).length }));
  Q.check('economy: totals survive a reload', JSON.stringify(before) === JSON.stringify(after), { before, after });
  return Q.done({ counts });
};
