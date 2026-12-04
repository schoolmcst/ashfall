// GUN BALANCE 2.0: TTK-derived damage, stepped bands (+1 bullet per band), zones, caps, 5 attachments, patterns, ballistics
const path = require('path');
module.exports = async p => {
  const out = process.env.SHOTS || '/tmp';
  const r = await p.evaluate(() => {
    const A = window.GB_API, bad = [], rows = [];
    for (const d of A.ARMORY()) {
      if (d.cat === 'la' || d.proj) continue;
      const ln = d.lean; if (Math.abs(ln[0] + ln[1] + ln[2]) > 1e-9) bad.push(d.id + ' lean sum');
      const s = A.stats(d.id);
      const btk = (k, z, dm) => Math.ceil(100 / ((dm || s.dmg) * k * (z === 'head' ? s.head : s.zm[z]) * (d.cat === 'sg' ? s.pellets * d.sgF : 1)) - 1e-9);
      const ns = s.bands.map(([m, k]) => btk(k, 'upper'));
      for (let i = 1; i < ns.length; i++) if (ns[i] !== ns[i - 1] + 1) bad.push(d.id + ' band step ' + ns.join(','));
      // a capped damage bonus must never drop a bullet; limbs never fewer than upper; head never more
      for (const [m, k] of s.bands) {
        if (btk(k, 'upper', s.dmg * (1 + A.cap.dmg[1])) !== btk(k, 'upper')) bad.push(d.id + ' dmg bonus breaks BTK');
        if (btk(k, 'limb') < btk(k, 'upper')) bad.push(d.id + ' limbs < upper');
        if (btk(k, 'head') > btk(k, 'upper')) bad.push(d.id + ' head > upper');
      }
      // stepped: just inside / just past the first edge
      if (s.bands.length > 1) { const e = s.bands[0][0]; if (A.fall(s, e - 0.1) !== 1 || !(A.fall(s, e + 0.1) < 1)) bad.push(d.id + ' edge'); }
      rows.push([d.id, d.cat, ns.join('/'), Math.round(A.ttk(s, ns[0])), d.lean.join(',')]);
    }
    // every non-factory part has a plus and a minus
    for (const a of A.atts()) { const v = Object.entries(a.mods).filter(([k]) => !['zoom', 'overlay', 'stealth', 'laser', 'len'].includes(k)); if (!v.length) continue;
      const lessBetter = new Set(['spread', 'adsSpread', 'recoil', 'reload', 'ads', 'spot']);
      const good = v.some(([k, x]) => lessBetter.has(k) ? x < 0 : x > 0) || a.mods.stealth || a.mods.laser, badv = v.some(([k, x]) => lessBetter.has(k) ? x > 0 : x < 0);
      if (!(good && badv)) bad.push('att ' + a.id + ' not counterbalanced'); }
    // caps: stack recoil parts on the M4: recoil never below -35%
    A.setAtts('marc', { muzzle: 'brake', barrel: 'heavy', underbarrel: 'vgrip', stock: 'heavystock', ammo: 'subsonic' });
    const sc = A.stats('marc'), base = A.stats('marc', 'stdbarrel'); const capped = sc.capped.slice();
    // 5 attachments: a 6th in slot order is ignored
    A.setAtts('marc', { optic: 'holo', muzzle: 'brake', barrel: 'heavy', underbarrel: 'vgrip', magazine: 'extmag', stock: 'heavystock', ammo: 'subsonic' });
    const picks = A.picks('marc'); A.setAtts('marc', {});
    // recoil pattern is the same each time
    const p1 = JSON.stringify(A.pattern('kv47')), p2 = JSON.stringify(A.pattern('kv47'));
    if (p1 !== p2) bad.push('pattern changes');
    return { bad, rows, capped, picks, html: A.html('marc').length };
  });
  if (r.picks !== 5) r.bad.push('picks ' + r.picks);
  if (!r.capped.includes('recoil')) r.bad.push('recoil not capped ' + r.capped);
  // ballistics in a match: a round fired at a target 120 m away arrives later and lower
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.remove(); window.__A.startMatch('tdm', { map: 'random' }); });
  await p.waitForTimeout(5000); await p.evaluate(() => { const A = window.__A; A.G.holdT = 0.01; A.G.loadT = 0; A.G.health = A.G.maxHp = 1e9; });
  r.fly = await p.evaluate(() => {
    const A = window.GB_API, w = A.weapons()[A.G().cur], THREE = window.THREE;
    const org = new THREE.Vector3(0, 60, 0), dir = new THREE.Vector3(1, 0, 0);
    const n0 = window.GB_GET().list.length; A.fire(w, org, dir, w.hs, null); const b = window.GB_GET().list[n0];
    let t = 0; while (b && window.GB_GET().list.includes(b) && b.p.x < 120 && t < 2) { A.tick(1 / 60); t += 1 / 60; }
    return { hs: w.hs, vel: w.vel, t: +t.toFixed(3), drop: b ? +(60 - b.p.y).toFixed(3) : null, x: b ? +b.p.x.toFixed(1) : null };
  });
  if (!(r.fly.t > 0.05 && r.fly.drop > 0.02)) r.bad.push('ballistics ' + JSON.stringify(r.fly));
  await p.evaluate(() => window.__A.leaveGame()); await p.waitForTimeout(1000);
  // the BALANCE panel in CREATE A CLASS
  await p.evaluate(() => { window.GB_API.openLo('pa'); }); await p.waitForTimeout(2500);
  r.panel = await p.evaluate(() => !!document.querySelector('#loStats .gb-box'));
  if (!r.panel) r.bad.push('no balance panel');
  await p.screenshot({ path: path.join(out, 'gunbal_loadout.png') });
  await p.evaluate(() => { const b = document.querySelector('#loStats .gb-box'); if (b) b.scrollIntoView(); }); await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(out, 'gunbal_panel.png') });
  console.log(r.rows.map(x => x.join(' ')).join('\n'));
  if (r.bad.length) throw new Error(r.bad.join('; '));
  return { fly: r.fly, capped: r.capped, picks: r.picks };
};
