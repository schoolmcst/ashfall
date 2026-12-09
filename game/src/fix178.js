/* ================================================================== 1.2.175 BACK-OUT FIXES (owner: "make sure you can back out of any
   screen" + "when I back out of the gunsmith I get put in the old one")
   1 GUNSMITH: Esc / B / BACK in the gunsmith goes to WEAPON SELECT, and from WEAPON SELECT out of the loadout screen to where you came
     from (lobby / menu). The old class panel only shows through CLASS · PERKS · EQUIPMENT / CLASS OPTIONS now.
   2 POPUP CARDS (onbCard: MY STUFF, COMPARE, MUSIC PLAYER, patch archive, season recap, ...): the Escape listener stayed on the page when a
     card was closed any other way (its own buttons, a match starting, another script removing it) and from then on ate every Escape, so
     menus and the pause menu could not be backed out of. The listener now lets go as soon as its card is gone. */
const FX178 = { cards: 0 };
onbCard = function (html, acts, menuOnly = true) {
  const o = document.createElement('div'); o.className = 'onb-ov'; if (menuOnly) o.dataset.menu = '1'; o.innerHTML = `<div class="onb-box">${html}</div>`; document.body.appendChild(o);
  FX178.cards++;
  const key = e => {
    if (!o.isConnected) { removeEventListener('keydown', key, true); return; }   // closed some other way: let go, never eat Escape again
    if (e.code !== 'Escape') return;
    const all = document.querySelectorAll('.onb-ov'); if (all[all.length - 1] !== o) return;   // only the top card closes
    e.preventDefault(); e.stopPropagation(); close();
  };
  const close = () => { o.remove(); removeEventListener('keydown', key, true); };
  addEventListener('keydown', key, true);
  for (const b of o.querySelectorAll('[data-onb]')) b.onclick = () => { try { sfx.ui(); } catch (e) {} close(); const f = acts && acts[b.dataset.onb]; if (f) f(); };
  setTimeout(() => { const b = o.querySelector('[data-onb]'); if (b) b.focus(); }, 60);
  return o;
};

/* ---------- 1 gunsmith back-out */
{
  const _c = l3Close;
  l3Close = function () {
    if (window.L3_CLASSIC) return _c.apply(this, arguments);
    if (L3.drawer || L3.mode === 'pk' || (typeof PFC !== 'undefined' && PFC.cmp !== null && PFC.cmp !== undefined)) return _c.apply(this, arguments);
    if (L3.mode === 'gs') {
      L3.mode = 'ws'; L3.hov = null; loPreview = null; loCat = null; try { sfx.ui(); } catch (e) {} l3Render();
      setTimeout(() => { const f = document.querySelector('#l3 .l3-card.on, #l3 .l3-card'); if (f) f.focus(); }, 0);
      return;
    }
    if (L3.mode === 'ws') {
      _c.apply(this, arguments);                              // closes the layer (L3.mode = null)
      if (curScreen === 'loadout') goBack();                  // and leaves the loadout screen instead of landing on the old panel
      return;
    }
    return _c.apply(this, arguments);
  };
}
window.FX178_GET = () => FX178;
// goBack for screens that only had their own BACK button (THE GROW OP, TROPHIES) and the patch notes archive popup
{ const _g = goBack; goBack = function () {
    const arc = document.getElementById('p74Arc'); if (arc) { arc.remove(); return; }
    if (curScreen === 'growop') { actions('gr-back'); return; }
    if (curScreen === 'trophies') { const b = document.querySelector('#trophies [data-p2t="back"], [data-p2t="back"]'); if (b) b.click(); else showScreen('menu'); return; }
    return _g.apply(this, arguments);
}; }
addEventListener('keydown', e => { if (e.code !== 'Escape') return; const arc = document.getElementById('p74Arc'); if (!arc) return; e.preventDefault(); e.stopPropagation(); arc.remove(); }, true);
