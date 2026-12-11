// QA: every setting in the SETTINGS screen (SCHEMA rows with a key: seg / toggle / range), each value in a running match:
// set it the way the settings screen does (S[k] = v; applySetting(k)), play a few frames and draw one, and check there is no
// error and nothing goes NaN. Then every graphics preset draws 3 frames (ms per frame printed). Then the settings screen itself:
// every tab renders, the search box finds rows. The settings are put back at the end. Env: KEYS=fov,post (only these).
module.exports = async p => {
  const Q = require('./qa_lib')(p), { ev } = Q;
  await Q.hook();
  await ev(() => { G.noRender = true; startMatch('tdm', { map: 'docks' }); });
  await p.waitForTimeout(300);
  await ev(() => { G.loadT = 0; G.holdT = 0; G.state = 'playing'; G.health = G.maxHp = 1e6; });
  const rows = await ev(() => { const out = []; for (const tab of Object.keys(SCHEMA)) for (const r of SCHEMA[tab]) if (r.k && ['seg', 'toggle', 'range'].includes(r.t)) {
    let vals; if (r.t === 'seg') vals = (typeof r.opts === 'function' ? r.opts() : r.opts || []).map(o => Array.isArray(o) ? o[0] : o); else if (r.t === 'toggle') vals = [true, false]; else vals = [r.min, r.max, +(r.min + Math.round((r.max - r.min) / 2 / (r.step || 1)) * (r.step || 1)).toFixed(4)];
    out.push({ tab, k: r.k, t: r.t, vals }); } return out; });
  const only = process.env.KEYS ? process.env.KEYS.split(',') : null;
  const list = only ? rows.filter(r => only.includes(r.k)) : rows;
  console.log('setting rows', list.length, 'values', list.reduce((a, r) => a + r.vals.length, 0));
  const saved = await ev(() => JSON.stringify(S));
  for (const row of list) {
    if (row.k === 'perfMode') continue;   // a button that flips itself
    for (const v of row.vals) {
      await Q.step('setting ' + row.k + '=' + v);
      let res;
      try {
        res = await ev(([k, v]) => { const t0 = performance.now(); S[k] = v; try { applySetting(k); } catch (e) { reportError(e); }
          G.state = 'playing'; G.noRender = true; for (let i = 0; i < 6; i++) tick(1 / 60);
          try { renderFrame(); } catch (e) { reportError(e); }
          return { ms: Math.round(performance.now() - t0), now: S[k] }; }, [row.k, v]);
      } catch (e) { res = { ex: e.message.slice(0, 200) }; }
      const errs = await Q.errs(), bad = await Q.sane();
      Q.check(row.tab + ' ' + row.k + ' = ' + v, !res.ex && !errs.length && !bad.length, { ms: res.ms, e: errs.slice(0, 2), bad, ex: res.ex });
    }
    // back to what it was
    await ev(([k, s]) => { S[k] = JSON.parse(s)[k]; try { applySetting(k); } catch (e) {} }, [row.k, saved]);
  }
  // graphics presets
  const presets = await ev(() => Object.keys(QUALITY).concat(typeof GP_PRESET !== 'undefined' ? Object.keys(GP_PRESET).filter(k => !QUALITY[k]) : []));
  for (const k of presets) {
    await Q.step('preset ' + k);
    const res = await ev(k => { const t0 = performance.now(); try { if (window.__A.applyPresetL) window.__A.applyPresetL(k); else applyPreset(k); applyVideoSettings(); } catch (e) { reportError(e); }
      const t1 = performance.now(); for (let i = 0; i < 3; i++) { tick(1 / 60); try { renderFrame(); } catch (e) { reportError(e); } } return { apply: Math.round(t1 - t0), frame: Math.round((performance.now() - t1) / 3) }; }, k);
    const errs = await Q.errs();
    Q.check('preset ' + k, !errs.length, { ...res, e: errs.slice(0, 2) });
  }
  // put everything back
  await ev(s => { const o = JSON.parse(s); for (const k of Object.keys(o)) S[k] = o[k]; try { applyVideoSettings(); applyAudioSettings(); } catch (e) {} saveSettings(); }, saved);
  await Q.toMenu();
  // the settings screen: every tab, search
  await Q.step('settings screen');
  const scr = await ev(() => { const out = { tabs: [] }; returnScreen = 'menu'; showScreen('settings');
    for (const tab of Object.keys(SCHEMA)) { try { curTab = tab; renderSettings(); } catch (e) { reportError(e); } out.tabs.push({ t: tab, rows: document.querySelectorAll('#setBody .setrow').length }); }
    const f = document.getElementById('p7Find'); if (f) { f.value = 'field'; f.dispatchEvent(new Event('input', { bubbles: true })); out.find = document.querySelectorAll('#setBody .setrow').length; f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); }
    goBack(); out.back = curScreen; return out; });
  const errs = await Q.errs();
  Q.check('settings tabs render', scr.tabs.length >= 4 && scr.tabs.every(t => t.rows > 0) && !errs.length, { tabs: scr.tabs, e: errs.slice(0, 2) });
  Q.check('settings search', scr.find === undefined || scr.find > 0, scr.find);
  Q.check('settings back', scr.back === 'menu', scr.back);
  return Q.done({ rows: list.length });
};
