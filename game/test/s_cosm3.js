// COSMETICS 3: 1000 new items (all draw), boxes take the general ones, every event pack pulls to completion with no repeats,
// the finisher, pack tracers + kill effects, the locker search/filters; pictures of the pack shop, the locker and a swatch sheet
const fs = require('fs'), path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp';
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes')) o.remove(); });
  const R = await p.evaluate(async () => { const A = window.__A, C3 = A.COS3_GET(), K = A.PK3, r = {}, wait = ms => new Promise(q => setTimeout(q, ms));
    r.n = C3.n; const ids = C3.items.map(c => c.id); r.unique = new Set(ids).size === ids.length; r.byKind = {}; for (const c of C3.items) r.byKind[c.kind] = (r.byKind[c.kind] || 0) + 1;
    r.badRarity = C3.items.filter(c => !(c.r >= 0 && c.r <= 3)).length; r.inCOS = C3.items.filter(c => A.COS[c.id] === c).length;
    // every item draws
    const bad = []; for (const c of C3.items) { try { const cv = A.cosmCanvas(c.id, 64); if (!cv || !cv.cc) bad.push(c.id); } catch (e) { bad.push(c.id + ': ' + e.message); } }
    r.drawFail = bad.slice(0, 5); r.drawFailN = bad.length;
    // charms build in 3D
    const cbad = []; for (const c of C3.items.filter(c => c.kind === 'charm')) { try { const m = K.charm(c.id); if (!m) cbad.push(c.id); } catch (e) { cbad.push(c.id + ': ' + e.message); } } r.charmFail = cbad.slice(0, 5); r.charmFailN = cbad.length;
    // camos go on a gun
    A.G.noRender = true; A.startGame(); A.G.breakT = 1e9; const g = A.gunObjs[A.G.cur] || A.gunObjs[0]; const gbad = []; for (const c of C3.items.filter(c => c.kind === 'camo' || c.kind === 'skin').slice(0, 80)) { try { A.applyCamo(g, c.id); } catch (e) { gbad.push(c.id + ': ' + e.message); } } A.applyCamo(g, null); r.gunFail = gbad;
    // boxes
    r.boxHasGeneral = A.BOX_POOL ? A.BOX_POOL.filter(c => c.c3).length : 'n/a'; r.boxHasPack = A.BOX_POOL ? A.BOX_POOL.filter(c => c.pack).length : 'n/a';
    // packs: pull each to the end
    const P = A.PROG; P.dz = 1e7; const pk = {}; A.toLobby && A.toLobby(); A.openRewards();
    for (const pack of C3.packs) { const before = P.dz; let pulls = 0, dup = 0; const seen = new Set();
      while (K.left(pack).length && pulls < 40) { const left0 = K.left(pack).length; K.open(pack.id); pulls++; const ov = document.getElementById('pkOv'); if (ov) ov.remove(); if (K.left(pack).length !== left0 - 1) dup++; }
      pk[pack.id] = { pulls, dup, spent: before - P.dz, master: !!P.owned[pack.fin.id], expectedCost: K.cost(pack) * 19 }; }
    r.packs = pk; r.price = { pack: K.cost(C3.packs[1]), featured: K.cost(C3.packs[0]), cheapestBox: 500 };
    // earning by playing
    P.pkc = 2; P.pkt = 0; const e1 = K.after(false), e2 = K.after(false); P.pkc = 100; const e3 = K.after(true); r.earn = { afterLoss: e1.chance, afterTwoLosses: e2.chance, at100win: e3.got, tokens: P.pkt, reset: P.pkc };
    // open a free pack: a fresh item, the pack shakes through the rarity colours, then EQUIP puts it in the right slot
    const fp = C3.packs[5]; for (const c of fp.items) delete P.owned[c.id]; delete P.owned[fp.fin.id]; A.openRewards(); const t0 = P.pkt; const dz0 = P.dz; document.querySelector('[data-act="rw-stp-open"]').click(); await wait(100);
    const ov = document.getElementById('pkOv'); r.reveal = { overlay: !!ov, tokenUsed: t0 - P.pkt }; document.querySelector('#pkOv .pko-pack').click(); await wait(3200);
    const st = K.st().cur; r.reveal.shown = !!document.querySelector('#pkOv .pko-res:not(.hide)'); r.reveal.kind = st && st.it.kind; r.reveal.rarity = st && st.it.r; const it = st.it; document.querySelector('[data-act="rw-pkeq"]').click(); await wait(100);
    r.reveal.equipped = it.kind === 'camo' || it.kind === 'skin' ? P.equip.all === it.id : it.kind === 'charm' ? P.chm.all === it.id : it.kind === 'sticker' ? P.stk.all === it.id : P.banner === it.id; r.reveal.closed = !document.getElementById('pkOv'); r.reveal.dupPaid = P.dz - dz0;
    // buying a STASH PACK, and an event bundle pull (every pull new)
    const b0 = P.dz; document.querySelector('[data-act="rw-stp-buy"]').click(); await wait(80); r.stpBuy = { paid: b0 - P.dz, overlay: !!document.getElementById('pkOv') }; document.querySelector('#pkOv .pko-pack').click(); await wait(3200); document.querySelector('[data-act="rw-pkclose"]').click(); await wait(80);
    document.querySelector('[data-act="rw-sh-tab-bundles"]').click(); await wait(80); const pb = document.querySelector('[data-act="rw-pk-' + fp.id + '"]'); const got0 = fp.items.filter(c => P.owned[c.id]).length; pb.click(); await wait(80); r.bundlePull = fp.items.filter(c => P.owned[c.id]).length - got0; document.querySelector('[data-act="rw-pkclose"]').click(); await wait(80);
    // the finisher is granted after the toast delay; tracers + kill effects
    r.masters = C3.packs.filter(p => P.owned[p.fin.id]).length;
    r.tracers = A.TRACERS ? A.TRACERS.filter(t => String(t.need).startsWith('pack:')).map(t => K.styleOk(t.need)).filter(Boolean).length : 'n/a';
    // locker search
    A.openLocker(); A.lockerAct && 0; A.LK.view = 'gun'; A.LK.tab = 'charm'; K.renderLocker(); const tot = document.querySelectorAll('#lkGrid [data-lk]').length; A.LK.q = 'KUSH'; K.filter(); const kush = [...document.querySelectorAll('#lkGrid [data-lk]')].filter(t => t.style.display !== 'none').length;
    A.LK.q = ''; A.LK.rf = null; K.renderLocker(); document.querySelector('[data-act="lk-3r3"]').click(); await wait(100); const leg = [...document.querySelectorAll('#lkGrid [data-lk]')].filter(t => t.style.display !== 'none').length; r.locker = { charms: tot, kush, legendary: leg, bar: !!document.querySelector('.lk3') };
    A.LK.rf = null; K.renderLocker();
    // the results screen after a real match shows the pack chance
    A.LK.rf = null; A.startMatch('tdm', { map: 'docks', perTeam: 2 }); await wait(9000); A.G.holdT = 0.01; A.G.loadT = 0; await wait(1200); A.G.state = 'playing'; P.pkc = 10; A.endMatch(null); await wait(2500);
    const pr = document.getElementById('pkRes'); r.results = pr ? pr.textContent.trim().slice(0, 80) : 'none'; r.chanceAfter = P.pkc;
    return r; });
  // pictures
  await p.setViewportSize({ width: 1600, height: 900 });
  await p.evaluate(() => { const A = window.__A; A.LK.view = 'gun'; A.LK.tab = 'camo'; A.PK3.renderLocker(); });
  await p.waitForTimeout(800); await p.screenshot({ path: path.join(out, 'cosm3_locker.png') });
  await p.evaluate(() => { window.__A.PROG.dz = 25000; const pk = window.__A.COS3_GET().packs; for (const c of pk[0].items.slice(0, 9)) delete window.__A.PROG.owned[c.id]; delete window.__A.PROG.owned[pk[0].fin.id]; window.__A.openRewards(); });
  await p.waitForTimeout(800); await p.evaluate(() => { const e = document.querySelector('.stp'); if (e) e.scrollIntoView(); }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'cosm3_packs.png') });
  await p.evaluate(() => window.__A.PK3.contents('halloweed')); await p.waitForTimeout(800); await p.screenshot({ path: path.join(out, 'cosm3_pack_contents.png') });
  const sheet = await p.evaluate(() => { const C3 = window.__A.COS3_GET(), cv = document.createElement('canvas'), W = 24, S = 64; const L = C3.items.filter((c, i) => i % 4 === 0).slice(0, 240); cv.width = W * S; cv.height = Math.ceil(L.length / W) * S; const x = cv.getContext('2d');
    L.forEach((c, i) => { try { x.drawImage(window.__A.cosmCanvas(c.id, S).cc, (i % W) * S, ((i / W) | 0) * S, S - 2, S - 2); } catch (e) {} }); return cv.toDataURL('image/png'); });
  fs.writeFileSync(path.join(out, 'cosm3_sheet.png'), Buffer.from(sheet.split(',')[1], 'base64'));
  return R;
};
