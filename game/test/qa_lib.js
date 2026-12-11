// QA helpers shared by the qa_*.js tests (game/test/qa_*.js, run all with tools/qa.sh).
// ev(fn, ...args) runs fn INSIDE the game's scope (GS_EV), so game names (G, P, M, tick, startMatch...) work.
// hook() records every red error box / reportError call in window.__QA.errs so a test can name the step that broke.
module.exports = p => {
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  const L = {
    ev, fails: [], log: [],
    async hook() {
      await p.evaluate(() => {
        window.__QA = { errs: [], step: '' };
        const o = window.showErr;
        window.showErr = function (m) { window.__QA.errs.push((window.__QA.step || '?') + ': ' + String(m).slice(0, 300)); try { return o.apply(this, arguments); } catch (e) {} };
        for (const o2 of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes,#prBoot')) o2.remove();
      });
      await ev(() => { const o = reportError; reportError = function (e) { window.__QA.errs.push((window.__QA.step || '?') + ': ' + (e && e.message || e) + ' ' + String(e && e.stack || '').split('\n').slice(1, 3).join(' | ')); try { o(e); } catch (er) {} }; });
    },
    step: s => p.evaluate(s => { window.__QA.step = s; }, s),
    // errors since the last call, cleared; the red box is hidden again so it never stacks
    async errs() { return p.evaluate(() => { const e = window.__QA.errs.splice(0); const b = document.getElementById('err'); if (b) { b.textContent = ''; b.style.display = 'none'; } return e; }); },
    check(name, ok, info) { const line = (ok ? 'ok   ' : 'FAIL ') + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 400) : ''); console.log(line); L.log.push(line); if (!ok) L.fails.push(name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 400) : '')); },
    // the same numbers checked everywhere: nothing NaN/Infinity on the player, bots, health, scores
    sane: () => ev(() => {
      const bad = [], f = (n, v) => { if (typeof v !== 'number' || !isFinite(v)) bad.push(n + '=' + v); };
      f('P.x', P.x); f('P.y', P.y); f('P.z', P.z); f('P.yaw', P.yaw); f('P.pitch', P.pitch); f('health', G.health);
      f('cam.x', camera.position.x); f('cam.y', camera.position.y);
      for (const e of enemies) { const g = e.group && e.group.position; if (g) { f('enemy.x', g.x); f('enemy.y', g.y); f('enemy.z', g.z); } if (e.hp !== undefined) f('enemy.hp', e.hp); if (bad.length > 6) break; }
      if (M && M.teamScore) { f('team0', M.teamScore[0]); f('team1', M.teamScore[1]); }
      if (M && M.entries) for (const en of M.entries) { f('kills', en.kills); f('deaths', en.deaths); if (bad.length > 8) break; }
      const w = WEAPONS && WEAPONS[G.cur]; if (w) { f('ammo', w.ammo); if (w.ammo < 0) bad.push('ammo<0'); if (w.reserve < 0) bad.push('reserve<0'); }
      if (P.y < -60) bad.push('fell out y=' + P.y.toFixed(1));
      return bad;
    }),
    clean: () => ev(() => { try { for (const o of document.querySelectorAll('.onb-ov,#hcSplash,.app-notes,#prBoot,#p11Lv')) o.remove(); } catch (e) {} }),
    async toMenu() { await ev(() => { try { if (POTG.play) potgStop(); } catch (e) {} try { if (M) leaveGame(); } catch (e) { window.__QA.errs.push('leaveGame: ' + e.message); } try { if (typeof L3 !== 'undefined' && L3.mode) { L3.mode = null; L3.drawer = null; } } catch (e) {} G.state = 'menu'; showScreen('menu'); }); await L.clean(); },
    done(r) { r = r || {}; r.fails = L.fails; r.checks = L.log.length; r.failed = L.fails.length; console.log(L.fails.length ? 'QA FAILED ' + L.fails.length + ' of ' + L.log.length : 'QA ALL OK (' + L.log.length + ' checks)'); return r; },
  };
  return L;
};
