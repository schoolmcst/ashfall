/* ================================================================== GUN REPORT (1.2.155)
   On the results screen: for each gun you fired this match - kills, accuracy, headshot kills - and where your hits
   landed on the body (HEAD / NECK / UPPER / LOWER / LIMBS, the zones from the 1.2.151 balance pass), with a small
   figure lit by how often you hit each zone. Hits are counted in a gbZoneMul wrapper (only the player's shots go
   through it) into MS.zones and wstat(gun).z.
   ================================================================== */
const GR_Z = ['head', 'neck', 'upper', 'lower', 'limb'], GR_ZN = { head: 'HEAD', neck: 'NECK', upper: 'UPPER BODY', lower: 'LOWER BODY', limb: 'LIMBS' };
const _grZone = gbZoneMul;
gbZoneMul = function (w, ud) {
  try {
    if (MS && MS.active && !G.bench && ud && ud.enemy) {
      const z = ud.head ? 'head' : GB_ZMAP[ud.zone] || 'upper';
      MS.zones = MS.zones || {}; MS.zones[z] = (MS.zones[z] || 0) + 1;
      const cw = WEAPONS[G.cur]; if (cw && cw.def) { const s = wstat(cw.def.id); s.z = s.z || {}; s.z[z] = (s.z[z] || 0) + 1; }
    }
  } catch (e) {}
  return _grZone.apply(this, arguments);
};
function grFigure(z, tot) {   // a little body, each zone tinted by its share of the hits
  const c = k => { const f = tot ? (z[k] || 0) / tot : 0; return `rgba(${Math.round(90 + 165 * f)},${Math.round(200 - 60 * f)},${Math.round(90 - 40 * f)},${(0.18 + 0.82 * Math.min(1, f * 2.2)).toFixed(2)})`; };
  return `<svg viewBox="0 0 60 120" class="gr-fig"><circle cx="30" cy="12" r="9" fill="${c('head')}"/><rect x="26" y="21" width="8" height="6" fill="${c('neck')}"/>` +
    `<rect x="17" y="27" width="26" height="22" rx="4" fill="${c('upper')}"/><rect x="18" y="49" width="24" height="17" rx="3" fill="${c('lower')}"/>` +
    `<rect x="6" y="28" width="9" height="36" rx="4" fill="${c('limb')}"/><rect x="45" y="28" width="9" height="36" rx="4" fill="${c('limb')}"/>` +
    `<rect x="19" y="67" width="10" height="48" rx="4" fill="${c('limb')}"/><rect x="31" y="67" width="10" height="48" rx="4" fill="${c('limb')}"/></svg>`;
}
function grHtml() {
  if (!MS) return '';
  const guns = Object.keys(MS.weapons || {}).filter(id => ARM[id] && (MS.weapons[id].shots || MS.weapons[id].kills)).sort((a, b) => (MS.weapons[b].kills - MS.weapons[a].kills) || (MS.weapons[b].shots - MS.weapons[a].shots)).slice(0, 3);
  if (!guns.length) return '';
  const z = MS.zones || {}, tot = GR_Z.reduce((s, k) => s + (z[k] || 0), 0);
  const rows = guns.map(id => { const s = MS.weapons[id], acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0, hs = s.kills ? Math.round(s.heads / s.kills * 100) : 0;
    return `<div class="gr-g"><b>${ARM[id].name}</b><span><i>${s.kills}</i>KILLS</span><span><i>${acc}%</i>ACCURACY</span><span><i>${hs}%</i>HEADSHOT KILLS</span><span><i>${s.hits}/${s.shots}</i>HITS</span></div>`; }).join('');
  const zones = GR_Z.map(k => { const f = tot ? (z[k] || 0) / tot : 0; return `<div class="gr-z"><span>${GR_ZN[k]}</span><div><i style="width:${(f * 100).toFixed(1)}%"></i></div><b>${Math.round(f * 100)}%</b></div>`; }).join('');
  return `<div class="gr-h">GUN REPORT</div>${rows}<div class="gr-body">${grFigure(z, tot)}<div class="gr-zs"><small>WHERE YOUR ${tot} HIT${tot === 1 ? '' : 'S'} LANDED</small>${zones}</div></div>`;
}
const _grRes = showResults;
showResults = function () {
  const r = _grRes.apply(this, arguments);
  try { const ls = $('loadscr'); if (ls) ls.classList.add('hide'); } catch (e) {}
  try {
    let box = $('resGun'); const html = grHtml();
    if (!box) { box = document.createElement('div'); box.id = 'resGun'; const m = $('resMine'); if (m && m.parentNode) m.parentNode.insertBefore(box, m.nextSibling); else return r; }
    box.innerHTML = html; box.style.display = html ? '' : 'none';
  } catch (e) { reportError(e); }
  return r;
};
(() => {
  const st = document.createElement('style');
  st.textContent = `#resGun{margin-top:10px;background:rgba(8,12,9,.72);border:1px solid rgba(160,230,140,.2);padding:10px 12px;font-size:11px;letter-spacing:.08em}
#resGun .gr-h{font-weight:800;letter-spacing:.24em;color:#9ef07a;margin-bottom:6px}
#resGun .gr-g{display:grid;grid-template-columns:1.3fr repeat(4,1fr);align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.07)}
#resGun .gr-g b{font-size:12px;letter-spacing:.06em}#resGun .gr-g span{font-size:8.5px;letter-spacing:.12em;color:rgba(255,255,255,.55);text-align:center}#resGun .gr-g i{display:block;font-style:normal;font-size:13px;color:#fff;letter-spacing:.04em}
#resGun .gr-body{display:flex;gap:14px;align-items:center;margin-top:8px}#resGun .gr-fig{width:46px;height:92px;flex:none}
#resGun .gr-zs{flex:1 1 auto;min-width:0;width:100%}#resGun .gr-body{width:100%}#resGun .gr-zs small{display:block;font-size:9px;letter-spacing:.16em;opacity:.6;margin-bottom:3px}
#resGun .gr-z{display:grid;grid-template-columns:84px minmax(80px,1fr) 36px;align-items:center;gap:6px;margin:2px 0}#resGun .gr-z span{font-size:9px;letter-spacing:.14em;opacity:.75}
#resGun .gr-z div{height:6px;background:rgba(255,255,255,.08)}#resGun .gr-z div i{display:block;height:100%;background:linear-gradient(90deg,#4fa83c,#c5f59a)}#resGun .gr-z b{text-align:right;font-size:11px}`;
  document.head.appendChild(st);
})();
window.GR_API = { html: grHtml };
