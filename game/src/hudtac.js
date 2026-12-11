/* ================================================================== TACTICAL HUD (1.2.139)
   Owner sent a picture of a tactical shooter's HUD: "make the game hud like this". Our own take on that layout (no copied art):
   TOP     a slim score strip: (one-life round modes only, S&D / 2v2: your team's player tiles), your score in a blue block, the clock with the mode under it, the
           enemy score in an orange block, their tiles. Dead players' tiles go dark with a slash. FFA: your score vs the leader's.
           Owner: "in team deathmatch you should only see ... like snd, not modes like tdm" -> tiles only when !M.def.respawn.
   LEFT    health as a plain big number "100 / 100" with a thin bar under it (yellow under 60, red under 30), armour plates.
   RIGHT   kills; your equipment counts; the weapon you hold in a white block (name, big magazine count, reserve), the
           other weapon below it in grey (name, magazine, reserve); RELOADING.
   The old #health / #ammo / #mhud score row are hidden while it is on (they keep updating, so everything that reads them
   still works; the mode line .minfo is copied under the clock). Setting HUD STYLE: TACTICAL (default) / CLASSIC.
   updateHud and updateModeHud are wrapped (both are called by name). The HUD EDITOR moves #tacTop / #tacHp / #tacAmmo with
   the old pieces (hudApply wrapper copies their offsets). */
const TACH = { on: false, el: null, k: {} };
const tacOn = () => (S.hudStyle || 'tac') === 'tac';
function tacBuild() {
  if (TACH.el) return; const hud = $('hud'); if (!hud) return;
  hud.insertAdjacentHTML('beforeend', `<div id="tacTop" class="hide"><div class="tt-side a" id="ttA"></div><div class="tt-sc a" id="ttSa">0</div><div class="tt-mid"><b id="ttClock"></b><small id="ttMode"></small></div><div class="tt-sc b" id="ttSb">0</div><div class="tt-side b" id="ttB"></div><div class="tt-info" id="ttInfo"></div></div>
<div id="tacHp"><div class="th-n"><b id="thNum">100</b><span id="thMax">/100</span></div><div class="th-bar"><i id="thFill"></i></div><div class="th-pl" id="thPl"></div></div>
<div id="tacAmmo"><div class="ta-k" id="taK"></div><div class="ta-row"><div class="ta-eq" id="taEq"></div><div class="ta-guns"><div class="ta-w on" id="taW0"><small id="taN0"></small><b id="taM0"></b><span id="taR0"></span></div><div class="ta-w" id="taW1"><small id="taN1"></small><b id="taM1"></b><span id="taR1"></span></div></div></div><div class="ta-rl" id="taRl"></div></div>`);
  TACH.el = { top: $('tacTop'), hp: $('tacHp'), ammo: $('tacAmmo') };
}
const tacSet = (id, v, html) => { const n = $(id); if (!n) return; const c = TACH.k; if (c[id] === v) return; c[id] = v; if (html) n.innerHTML = v; else n.textContent = v; };
function tacStyle(on) { if (TACH.on === on) return; TACH.on = on; document.body.classList.toggle('tachud', on); }
// HEALTH + AMMO: every frame, after the original
{ const _uh = updateHud; updateHud = function () { const r = _uh.apply(this, arguments); try { tacBuild(); tacClean(); const on = tacOn(); tacStyle(on); if (on) tachTick(); } catch (e) { reportError(e); } return r; }; }
// 1.2.140 (owner: "fix the other game modes to have a similar hud and remove anything on it like kill streaks that don't apply"):
// each mode's own HUD piece only hides itself while that mode runs, so after zombies the points / candy stayed up in
// LAST TOKE, and the LAST TOKE cash line stayed in HORDE or the range. Every frame each piece is shown only in its own mode.
function tacClean() {
  const zomb = M && M.mode === 'zomb', br = !!(M && M.br), stk = typeof stkOn === 'function' && stkOn(), fu = typeof fuOn === 'function' && fuOn();
  const rules = [['zHud', zomb], ['mcHud', zomb], ['ltHud', br], ['fuHud', fu], ['stkHud', stk]];
  for (const [id, ok] of rules) { const n = $(id); if (!n) continue; const k = '_tc'; if (!ok) { if (n[k] !== 1) { n[k] = 1; n.style.setProperty('display', 'none', 'important'); } } else if (n[k] === 1) { n[k] = 0; n.style.removeProperty('display'); if (id === 'stkHud') try { stkHud(true); } catch (e) {} } }
}
// 1.2.185: was also named tacTick, which replaced tactical.js's tacTick(dt) (one scope): decoys, motion sensors and trophy systems never
// ticked from 1.2.139 to 1.2.184. Found by qa_lint.js (duplicate top-level functions).
function tachTick() {
  const hp = Math.max(0, Math.ceil(G.health)), mx = G.maxHp || 100, k = clamp(G.health / mx, 0, 1);
  tacSet('thNum', String(hp)); tacSet('thMax', '/' + mx);
  const f = $('thFill'), col = k > 0.6 ? '#ffffff' : k > 0.3 ? '#ffd23a' : '#ff3b30'; if (f && TACH.k.fill !== k + col) { TACH.k.fill = k + col; f.style.width = (k * 100).toFixed(1) + '%'; f.style.background = col; $('thNum').style.color = k > 0.3 ? '' : '#ff5a4a'; }
  const ar = typeof G.armor === 'number' && M && M.br ? G.armor : -1; tacSet('thPl', ar > 0 ? '<i></i>'.repeat(Math.min(3, Math.ceil(ar / 50))) : '', true);
  // weapons: the held one on top in the white block, the other below
  const cur = WEAPONS[G.cur], oth = WEAPONS.find((w, i) => i !== G.cur && w);
  const put = (i, w) => { if (!w) { tacSet('taN' + i, ''); tacSet('taM' + i, ''); tacSet('taR' + i, ''); const b = $('taW' + i); if (b) b.style.display = 'none'; return; } const b = $('taW' + i); if (b) b.style.display = '';
    tacSet('taN' + i, w.name); tacSet('taM' + i, String(w.ammo)); tacSet('taR' + i, String(w.reserve)); };
  put(0, cur); put(1, oth);
  const low = cur && cur.def && cur.ammo <= Math.ceil((cur.def.mag || 30) * 0.25); const w0 = $('taW0'); if (w0 && TACH.k.low !== low) { TACH.k.low = low; w0.classList.toggle('low', !!low); }
  tacSet('taRl', G.reloading ? 'RELOADING' : low && cur && cur.ammo === 0 ? 'RELOAD' : '');
  // equipment: lethal count (+ field upgrade / streak ready when the game has them)
  let eq = ''; try { const E = EQUIP[G.equip]; if (E) eq += `<p><i class="ic nade"></i><b>${G.grenades | 0}</b><small>${E.name}</small></p>`; } catch (e) {}
  try { if (typeof BRL !== 'undefined' && M && M.br && BRL.heals) { const n = Object.values(BRL.heals).reduce((a, b) => a + (b | 0), 0); eq += `<p><i class="ic heal"></i><b>${n}</b><small>HEALS</small></p>`; } } catch (e) {}
  tacSet('taEq', eq, true);
  const me = M && M.me; tacSet('taK', me && inMatch() ? `<i class="ic skull"></i><b>${me.kills | 0}</b><small>${me.deaths | 0} D</small>` : G.kills ? `<i class="ic skull"></i><b>${G.kills}</b>` : '', true);
}
// THE SCORE STRIP: after the original mode HUD
{ const _um = updateModeHud; updateModeHud = function (force) { const r = _um.apply(this, arguments); try { tacBuild(); if (tacOn()) tacTop(); else if (TACH.el) TACH.el.top.classList.add('hide'); } catch (e) { reportError(e); } return r; }; }
function tacTiles(list, max) {
  const n = list.length, shown = list.slice(0, max);
  return shown.map(e => `<span class="tt-p${e.alive === false ? ' dead' : ''}${e === M.me ? ' me' : ''}" title="${String(e.name || '').replace(/[<>&"]/g, '')}">${String(e.name || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?'}</span>`).join('') + (n > max ? `<span class="tt-more">+${n - max}</span>` : '');
}
function tacTop() {
  const mh = $('mhud'), top = TACH.el.top, on = mh && !mh.classList.contains('hide') && M && M.entries;
  if (!on || M.hh) { top.classList.add('hide'); return; } top.classList.remove('hide');   // HORDE has its own top bar
  const clk = mh.querySelector('.tm b'), md = mh.querySelector('.tm small'), inf = mh.querySelector('.minfo');
  tacSet('ttClock', clk ? clk.textContent : ''); tacSet('ttMode', md ? md.textContent : ''); tacSet('ttInfo', inf ? inf.innerHTML : '', true);
  const lab = (a, b) => { const A = $('ttSa'), B = $('ttSb'); if (A && A.dataset.l !== a) A.dataset.l = a; if (B && B.dataset.l !== b) B.dataset.l = b; };
  if (M.br) {   // LAST TOKE: players left and your kills
    const alive = (typeof brAliveBots === 'function' ? brAliveBots().length : 0) + (M.me && M.me.alive !== false ? 1 : 0);
    tacSet('ttSa', String(alive)); tacSet('ttSb', String(M.me ? M.me.kills | 0 : 0)); lab('ALIVE', 'KILLS'); tacSet('ttA', '', true); tacSet('ttB', '', true); return;
  }
  if (M.def.teams) { lab('', '');
    tacSet('ttSa', String(M.teamScore[M.myTeam] | 0)); tacSet('ttSb', String(M.teamScore[1 - M.myTeam] | 0));
    const A = M.entries.filter(e => e.team === M.myTeam).sort((a, b) => (b === M.me) - (a === M.me)), B = M.entries.filter(e => e.team !== M.myTeam);
    // player tiles only in one-life round modes (S&D, 2v2): there who is still alive matters. Respawn modes (TDM ...) show the scores only
    const tiles = !M.def.respawn; tacSet('ttA', tiles ? tacTiles(A.reverse(), 6) : '', true); tacSet('ttB', tiles ? tacTiles(B, 6) : '', true);
  } else { lab('YOU', 'LEADER');
    const key = M.mode === 'gun' ? e => e.level + 1 : e => e.kills | 0, lead = M.entries.filter(e => e !== M.me).sort((a, b) => key(b) - key(a))[0];
    tacSet('ttSa', String(key(M.me))); tacSet('ttSb', lead ? String(key(lead)) : '0');
    tacSet('ttA', '', true); tacSet('ttB', '', true);
  }
}
// the HUD editor: the new pieces follow the old ones' offsets
{ const _ha = typeof hudApply === 'function' ? hudApply : null; if (_ha) hudApply = function () { const r = _ha.apply(this, arguments); try { const H = S.hud || {};
  for (const [a, b] of [['health', 'tacHp'], ['ammo', 'tacAmmo'], ['mhud', 'tacTop']]) { const c = H[a], n = $(b); if (n) n.style.translate = c ? `${c[0]}px ${c[1]}px` : ''; if (n) n.style.scale = c && c[2] && c[2] !== 1 ? String(c[2]) : ''; } } catch (e) {} return r; }; }
window.TAC_GET = () => ({ on: TACH.on, top: TACH.el && !TACH.el.top.classList.contains('hide'), text: id => ($(id) || {}).textContent });
(() => { const st = document.createElement('style'); st.textContent = `
body.tachud #hud #health,body.tachud #hud #ammo,body.tachud #hud #mhud{visibility:hidden}
#tacTop,#tacHp,#tacAmmo{display:none;position:absolute;color:#fff;font-family:inherit;text-shadow:0 1px 3px rgba(0,0,0,.7);pointer-events:none;z-index:3}
body.tachud #tacHp,body.tachud #tacAmmo{display:block}body.tachud #tacTop{display:flex}body.tachud #tacTop.hide{display:none}
#tacTop{left:50%;top:10px;transform:translateX(-50%);align-items:stretch;gap:3px;flex-wrap:wrap;justify-content:center}
.tt-side{display:flex;gap:3px;align-items:stretch}.tt-side.a{justify-content:flex-end}
.tt-p{width:30px;height:34px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;letter-spacing:.04em;background:rgba(18,24,34,.72);border-bottom:3px solid #2f8cff;position:relative}
.tt-side.b .tt-p{border-bottom-color:#ff8a1e}.tt-p.me{background:rgba(47,140,255,.55)}
.tt-p.dead{opacity:.45;background:rgba(10,10,12,.8);color:#888}.tt-p.dead::after{content:'';position:absolute;left:5px;right:5px;top:50%;height:2px;background:#ff3b30;transform:rotate(-35deg)}
.tt-more{align-self:center;font-size:11px;opacity:.8;padding:0 4px}
.tt-sc{min-width:42px;padding:0 8px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;text-shadow:none!important}
.tt-sc{position:relative}.tt-sc[data-l]:not([data-l=''])::after{content:attr(data-l);position:absolute;left:0;right:0;top:100%;font-size:8px;letter-spacing:.18em;text-align:center;color:#fff;text-shadow:0 1px 2px #000;margin-top:2px;font-weight:700}
.tt-sc.a{background:#2f8cff;color:#fff}.tt-sc.b{background:#ff8a1e;color:#1a1208}
.tt-mid{min-width:78px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(10,14,20,.72);padding:0 10px}
.tt-mid b{font-size:21px;font-weight:800;letter-spacing:.04em;line-height:1}.tt-mid small{font-size:9px;letter-spacing:.2em;opacity:.8;margin-top:2px}
.tt-info{flex-basis:100%;text-align:center;font-size:11px;letter-spacing:.14em;opacity:.9;margin-top:4px;font-weight:700}
#tacHp{left:30px;bottom:26px}
.th-n b{font-size:46px;font-weight:800;line-height:1;letter-spacing:.01em}.th-n span{font-size:20px;opacity:.75;font-weight:700;margin-left:3px}
.th-bar{width:170px;height:4px;background:rgba(255,255,255,.18);margin-top:6px}.th-bar i{display:block;height:100%;background:#fff;transition:width .15s}
.th-pl{display:flex;gap:4px;margin-top:5px}.th-pl i{width:30px;height:6px;background:#8fd0ff;box-shadow:0 0 4px rgba(143,208,255,.6)}
#tacAmmo{right:28px;bottom:24px;text-align:right}
body.tachud #tacAmmo{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.ta-k{display:flex;align-items:center;gap:6px;font-size:18px;font-weight:800}.ta-k small{font-size:11px;opacity:.7;letter-spacing:.1em}
.ta-row{display:flex;align-items:flex-end;gap:12px}
.ta-eq{display:flex;flex-direction:column;gap:4px;align-items:flex-end}.ta-eq p{margin:0;display:flex;align-items:center;gap:6px}.ta-eq b{font-size:16px;font-weight:800}.ta-eq small{font-size:9px;letter-spacing:.14em;opacity:.7;max-width:90px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ta-guns{display:flex;flex-direction:column;gap:4px;align-items:stretch;min-width:190px}
.ta-w{display:grid;grid-template-columns:1fr auto auto;align-items:baseline;gap:8px;padding:4px 10px;background:rgba(12,16,22,.6);color:#c9d0d6}
.ta-w small{font-size:10px;letter-spacing:.14em;font-weight:700;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:120px}
.ta-w b{font-size:16px;font-weight:800}.ta-w span{font-size:12px;opacity:.8}
.ta-w.on{background:rgba(255,255,255,.92);color:#11151a;text-shadow:none;padding:6px 12px}.ta-w.on b{font-size:34px;line-height:1}.ta-w.on span{font-size:16px;opacity:.65;font-weight:700}
.ta-w.on.low b{color:#e0281c}
.ta-rl{font-size:12px;letter-spacing:.24em;color:#ffd23a;font-weight:800;min-height:14px}
.ic{display:inline-block;width:14px;height:14px;background:currentColor;opacity:.9}
.ic.nade{-webkit-mask:radial-gradient(circle at 50% 60%,#000 5px,transparent 5.5px),linear-gradient(#000,#000) 6px 0/3px 5px no-repeat;border-radius:2px}
.ic.heal{-webkit-mask:linear-gradient(#000,#000) 5px 1px/4px 12px no-repeat,linear-gradient(#000,#000) 1px 5px/12px 4px no-repeat}
.ic.skull{-webkit-mask:radial-gradient(circle at 50% 40%,#000 6px,transparent 6.5px),linear-gradient(#000,#000) 4px 9px/6px 5px no-repeat}
`; document.head.appendChild(st); })();
