/* endscreen.js - 1.2.159: THE SCOREBOARD + THE AFTER-GAME SCREEN redone (owner: "make the menu diffrent take r6 as reference
   ... im taking about the score board and the after game screen"). Our own layout in the style of a tactical shooter:
   - SCOREBOARD (hold TAB / pad VIEW): a score header (your team's block | mode, map, clock | the enemy's block), then the
     teams stacked as rows of thin bars tinted in the team colour: status (alive / down), rank, name with MVP / YOU tags,
     SCORE, K, D, K/D, the objective column, and your row lit white. FFA is one list with the top three marked.
   - AFTER THE MATCH: a full-width banner (your team's score | VICTORY / DEFEAT / DRAW with the mode and map | the enemy's
     score; FFA shows your place), a tab strip SCOREBOARD / YOUR MATCH / PROGRESS (LB / RB, Q / E or click) that splits
     the old long page: the board (podium, awards and the tables) / your numbers, gun report, recap / XP, rank and pack
     chance. Everything the other files add to the results screen still lands where it did; the tabs only show or hide.
   scoreboardHtml and setScoreboard are replaced; showResults is wrapped. window.ES_GET / ES_TAB(k) for tests. */
const ES = { tab: 'board', padP: [], sig: '' };
const ES_TABS = [['board', 'SCOREBOARD'], ['pod', 'PODIUM'], ['match', 'YOUR MATCH'], ['prog', 'PROGRESS']];
const esObj = () => ({ hp: 'TIME', ctf: 'CAPS', dom: 'CAPS', kc: 'BAGS', ru: 'BAGS', snd: 'OBJ' }[M.mode] || null);
const esSort = () => M.mode === 'gun' ? (a, b) => b.level - a.level || b.kills - a.kills : (a, b) => b.score - a.score || b.kills - a.kills;
function esName(en) { try { const h = nameHtml(en); return en.isPlayer ? `<b>${(((typeof NET !== 'undefined' && NET.nick) || 'YOU') + '').toUpperCase().replace(/[<>&]/g, '')}</b>` : h; } catch (e) { return ''; } }
function esRows(list, mvp, ffa) {
  const obj = esObj(), down = !M.def.respawn;
  return list.map((en, i) => {
    const kd = (en.kills / Math.max(1, en.deaths)).toFixed(2), dead = en.alive === false && (down || G.state !== 'over');
    const cls = ['s6-r', en.isPlayer ? 'me' : '', dead ? 'dead' : '', ffa && i < 3 ? 's6p' + (i + 1) : ''].join(' ');
    return `<div class="${cls}"><i class="st">${dead ? '✕' : ''}</i><span class="rk">${i + 1}</span><span class="nm">${esName(en)}${en === mvp ? '<em class="mvp">MVP</em>' : ''}${en.isPlayer ? '<em class="you">YOU</em>' : ''}${typeof p6RowTags === 'function' ? p6RowTags(en) : ''}</span>` +
      `<span class="sc">${M.mode === 'gun' ? en.level + 1 : en.score}</span><span>${en.kills}</span><span>${en.deaths}</span><span>${en.assists | 0}</span><span>${kd}</span>${obj ? `<span>${en.obj | 0}</span>` : ''}</div>`;
  }).join('');
}
function esHead() { const obj = esObj(); return `<div class="s6-hd"><i></i><span>#</span><span class="nm">PLAYER</span><span class="sc">${M.mode === 'gun' ? 'LEVEL' : 'SCORE'}</span><span>K</span><span>D</span><span>A</span><span>K/D</span>${obj ? `<span>${obj}</span>` : ''}</div>`; }
// the tables (used by the TAB board and the results screen); noTeamHead: the TAB board puts the team scores in its own header
scoreboardHtml = function (noTeamHead) {
  if (!M.entries || !M.entries.length) return '';
  const all = M.entries.slice().sort(esSort()), mvp = all[0] && (all[0].score > 0 || all[0].kills > 0) ? all[0] : null, obj = esObj() ? ' obj' : '';
  if (!M.def.teams) return `<div class="s6 ffa${obj}">${esHead()}${esRows(all, mvp, true)}</div>`;
  return `<div class="s6${obj}">` + [M.myTeam, 1 - M.myTeam].map((t, k) => `<div class="s6-t" style="--tc:${TEAM_COL[k]}">` +
    (noTeamHead === true ? '' : `<div class="s6-th"><b>${k === 0 ? 'YOUR TEAM' : 'ENEMY TEAM'}</b><span>${M.teamScore[t]}</span></div>`) +
    esHead() + esRows(all.filter(e => e.team === t), mvp, false) + '</div>').join('') + '</div>';
};
function esBoardTop() {
  const map = (typeof MAPS !== 'undefined' && MAPS[curMap] && MAPS[curMap].name) || '', clock = M.cfg.time && M.mode !== 'snd' ? fmtT(Math.max(0, M.cfg.time * 60 - M.t)) : '';
  const mid = `<div class="s6-mid"><b>${M.def.name}</b><small>${map}${clock ? ' · ' + clock : ''}</small></div>`;
  if (M.def.teams) return `<div class="s6-top"><div class="s6-blk" style="--tc:${TEAM_COL[0]}"><small>YOUR TEAM</small><b>${M.teamScore[M.myTeam]}</b></div>${mid}<div class="s6-blk r" style="--tc:${TEAM_COL[1]}"><small>ENEMY TEAM</small><b>${M.teamScore[1 - M.myTeam]}</b></div></div>`;
  const all = M.entries.slice().sort(esSort()), me = all.findIndex(e => e.isPlayer), lead = all[0];
  return `<div class="s6-top"><div class="s6-blk" style="--tc:#eef4f0"><small>YOUR PLACE</small><b>${me < 0 ? '-' : me + 1}<i>/${all.length}</i></b></div>${mid}<div class="s6-blk r" style="--tc:${TEAM_COL[1]}"><small>LEADER</small><b>${lead ? (M.mode === 'gun' ? lead.level + 1 : lead.score) : 0}</b></div></div>`;
}
setScoreboard = function (on) {
  const sb = $('board'); if (!sb) return;
  on = !!on && inMatch() && (G.state !== 'over');
  if (sb._on !== on) { sb._on = on; sb.classList.toggle('hide', !on); sb.classList.add('s6b'); }
  if (on && (sb._t = (sb._t || 0) - 1 / 60) <= 0) { sb._t = 0.25; sb.innerHTML = esBoardTop() + scoreboardHtml(true); }
};

/* ---------- after the match */
function esBanner(won) {
  const map = (typeof MAPS !== 'undefined' && MAPS[curMap] && MAPS[curMap].name) || '', title = won > 0 ? 'VICTORY' : won < 0 ? 'DEFEAT' : 'DRAW';
  const mid = `<div class="es-mid"><small>${M.def.name}${map ? ' · ' + map : ''}</small><b>${title}</b><span id="esNext"></span></div>`;
  if (M.def.teams && M.teamScore) return `<div class="es-blk" style="--tc:${TEAM_COL[0]}"><small>YOUR TEAM</small><b>${M.teamScore[M.myTeam]}</b></div>${mid}<div class="es-blk r" style="--tc:${TEAM_COL[1]}"><small>ENEMY TEAM</small><b>${M.teamScore[1 - M.myTeam]}</b></div>`;
  const all = (M.entries || []).slice().sort(esSort()), i = all.findIndex(e => e.isPlayer), me = all[i];
  const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'TH' : ['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH');
  return `<div class="es-blk" style="--tc:#eef4f0"><small>YOUR PLACE</small><b>${i < 0 ? '-' : ord(i + 1)}<i>/${all.length}</i></b></div>${mid}<div class="es-blk r" style="--tc:#7dff9a"><small>${M.mode === 'gun' ? 'YOUR LEVEL' : 'YOUR SCORE'}</small><b>${me ? (M.mode === 'gun' ? me.level + 1 : me.score) : 0}</b></div>`;
}
function esTab(k) {
  if (!ES_TABS.some(t => t[0] === k)) return; ES.tab = k;
  const body = document.querySelector('#results .res-body'); if (body) body.dataset.es = k;
  for (const b of document.querySelectorAll('#esTabs button')) b.classList.toggle('on', b.dataset.es === k);
}
function esHasPod() { return !!document.querySelector('#resBoard > .podium, #resBoard > .mp3-aw'); }
function esPodChk() { const b = document.querySelector('#esTabs button[data-es="pod"]'); if (b) b.style.display = esHasPod() ? '' : 'none'; }
function esStep(d) {
  const L = ES_TABS.filter(t => t[0] !== 'pod' || esHasPod()), i = L.findIndex(t => t[0] === ES.tab); esTab(L[(i + d + L.length) % L.length][0]); try { sfx.ui(); } catch (e) {} }
const _esRes = showResults;
showResults = function (winner, won) {
  const r = _esRes.apply(this, arguments);
  try {
    const panel = document.querySelector('#results .panel.res'); if (!panel) return r;
    panel.classList.add('es');
    let ban = $('esBan'); if (!ban) { ban = document.createElement('div'); ban.id = 'esBan'; panel.insertBefore(ban, panel.firstChild); }
    ban.className = 'es-ban ' + (won > 0 ? 'win' : won < 0 ? 'lose' : 'draw'); ban.innerHTML = esBanner(won);
    let tabs = $('esTabs'); if (!tabs) { tabs = document.createElement('div'); tabs.id = 'esTabs'; tabs.className = 'tabs'; ban.after(tabs);
      tabs.addEventListener('click', e => { const b = e.target.closest('button[data-es]'); if (b) { esTab(b.dataset.es); try { sfx.ui(); } catch (er) {} } }); }
    tabs.innerHTML = ES_TABS.map(([k, l]) => `<button data-es="${k}">${l}</button>`).join('');
    esTab('board'); esPodChk(); setTimeout(esPodChk, 700);
  } catch (e) { reportError(e); }
  return r;
};
const _esNext = updateResNext;
updateResNext = function () { const r = _esNext.apply(this, arguments); try { const a = $('resNext'), b = $('esNext'); if (a && b && b.textContent !== a.textContent) b.textContent = a.textContent; } catch (e) {} return r; };
addEventListener('keydown', e => {
  if (typeof curScreen === 'undefined' || curScreen !== 'results' || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
  if (e.code === 'KeyQ') esStep(-1); else if (e.code === 'KeyE') esStep(1); else if (/^Digit[1234]$/.test(e.code)) esTab(ES_TABS[+e.code.slice(5) - 1][0]); else return;
  e.preventDefault();
}, true);
function esPad() {
  if (curScreen !== 'results') return;
  try { const gp = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected); if (!gp) return;
    const lb = !!(gp.buttons[4] && gp.buttons[4].pressed), rb = !!(gp.buttons[5] && gp.buttons[5].pressed);
    if (lb && !ES.padP[0]) esStep(-1); if (rb && !ES.padP[1]) esStep(1); ES.padP = [lb, rb]; } catch (e) {}
}
const _esTick = tick;
tick = function (dt) { const r = _esTick.apply(this, arguments); try { esPad(); } catch (e) {} return r; };

(function esCss() {
  const st = document.createElement('style'); st.id = 'esCss';
  const R = '.s6-r,.s6-hd', cols = 'grid-template-columns:22px 26px minmax(0,1fr) 74px 40px 40px 40px 54px';
  st.textContent = `
/* the tables */
.s6{display:flex;flex-direction:column;gap:12px;width:100%;box-sizing:border-box;flex:1 1 100%;font-family:'Bahnschrift Condensed',Bahnschrift,'Arial Narrow',sans-serif;font-variant-numeric:tabular-nums}
.s6-t{display:flex;flex-direction:column;gap:2px}
.s6-th{display:flex;justify-content:space-between;align-items:baseline;padding:0 4px 4px;border-bottom:2px solid var(--tc)}
.s6-th b{font-size:12px;letter-spacing:.3em;color:var(--tc)}.s6-th span{font-size:24px;font-weight:700;color:#fff}
${R}{display:grid;${cols};align-items:center;gap:6px;padding:0 10px}
.s6.obj .s6-r,.s6.obj .s6-hd{${cols} 54px}
.s6-hd{font-size:10px;letter-spacing:.22em;color:rgba(230,240,233,.55);padding-top:2px;padding-bottom:2px}
.s6-hd span,.s6-r span{text-align:right}.s6-hd .nm,.s6-r .nm{text-align:left}
.s6-r{height:32px;font-size:15px;letter-spacing:.05em;color:#e9f0ec;background:linear-gradient(90deg,color-mix(in srgb,var(--tc,#888) 34%,transparent) 0,color-mix(in srgb,var(--tc,#888) 12%,transparent) 38%,rgba(10,14,12,.72) 70%);border-left:3px solid var(--tc,#888)}
.s6.ffa .s6-r{--tc:#8a9690}
.s6-r .nm{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:15px}
.s6-r .nm b{font-weight:700;color:inherit}
.s6-r .sc{font-weight:700;color:#fff}
.s6-r .rk{color:rgba(230,240,233,.55);font-size:12px;text-align:center}
.s6-r .st{font-style:normal;font-size:12px;color:#ff6a5a;text-align:center}
.s6-r.dead{opacity:.55}.s6-r.dead .nm{text-decoration:line-through;text-decoration-color:rgba(255,255,255,.35)}
.s6-r em{font-style:normal;font-size:9px;letter-spacing:.18em;font-weight:700;padding:2px 5px;margin-left:8px;vertical-align:2px}
.s6-r em.mvp{background:#ffd24a;color:#1a1300}.s6-r em.you{background:rgba(255,255,255,.18);color:#fff}
.s6-r.me{background:linear-gradient(90deg,rgba(255,255,255,.92),rgba(235,242,238,.86));color:#0a0f0c;border-left-color:#fff}
.s6-r.me .sc,.s6-r.me .rk{color:#0a0f0c}.s6-r.me em.you{background:#0a0f0c;color:#fff}
.s6-r.s6p1 .rk{color:#ffd24a;font-weight:700}.s6-r.s6p2 .rk{color:#dfe6ea;font-weight:700}.s6-r.s6p3 .rk{color:#d99a62;font-weight:700}
/* the TAB board */
#board.s6b{width:min(1080px,94vw);padding:0;background:rgba(5,8,7,.9);border:1px solid rgba(255,255,255,.1);border-radius:0;box-shadow:0 20px 60px rgba(0,0,0,.6)}
#board.s6b .s6{padding:12px 16px 16px}
.s6-top{width:100%;box-sizing:border-box;flex:1 1 100%;display:grid;grid-template-columns:1fr 1.3fr 1fr;align-items:stretch;border-bottom:1px solid rgba(255,255,255,.1)}
.s6-blk{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 55%,transparent),color-mix(in srgb,var(--tc) 8%,transparent));color:#fff}
.s6-blk.r{flex-direction:row-reverse;background:linear-gradient(270deg,color-mix(in srgb,var(--tc) 55%,transparent),color-mix(in srgb,var(--tc) 8%,transparent))}
.s6-blk small{font-size:11px;letter-spacing:.3em;font-weight:600}.s6-blk b{font-size:40px;font-weight:700;line-height:1}.s6-blk b i{font-style:normal;font-size:16px;opacity:.6;margin-left:3px}
.s6-mid{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px;text-align:center}
.s6-mid b{font-size:17px;letter-spacing:.26em;color:#fff}.s6-mid small{font-size:11px;letter-spacing:.24em;color:rgba(230,240,233,.6);margin-top:3px}
/* the after-game screen */
#results .panel.res.es{width:min(1240px,96vw)!important;max-height:94vh;padding:0!important;background:rgba(4,7,6,.86)!important;border:1px solid rgba(255,255,255,.1)!important;border-left:1px solid rgba(255,255,255,.1)!important;box-shadow:0 30px 80px rgba(0,0,0,.65)!important}
#results .panel.res.es .res-title,#results .panel.res.es .res-sub,#results .panel.res.es .res-next{display:none!important}
.es-ban{display:grid;grid-template-columns:1fr 1.5fr 1fr;min-height:118px;border-bottom:1px solid rgba(255,255,255,.12);position:relative;overflow:hidden}
.es-ban::before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,0) 40%)}
.es-ban.win .es-mid b{color:#fff;text-shadow:0 0 30px rgba(125,255,154,.45)}.es-ban.lose .es-mid b{color:#fff;text-shadow:0 0 30px rgba(255,90,74,.45)}
.es-ban.win .es-mid{background:radial-gradient(ellipse at 50% 120%,rgba(125,255,154,.22),rgba(0,0,0,0) 70%)}.es-ban.lose .es-mid{background:radial-gradient(ellipse at 50% 120%,rgba(255,90,74,.22),rgba(0,0,0,0) 70%)}
.es-blk{display:flex;flex-direction:column;justify-content:center;gap:2px;padding:14px 26px;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 60%,transparent),color-mix(in srgb,var(--tc) 6%,transparent));color:#fff}
.es-blk.r{align-items:flex-end;background:linear-gradient(270deg,color-mix(in srgb,var(--tc) 60%,transparent),color-mix(in srgb,var(--tc) 6%,transparent))}
.es-blk small{font-size:12px;letter-spacing:.32em;font-weight:600}.es-blk b{font-size:58px;font-weight:700;line-height:1;font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif}.es-blk b i{font-style:normal;font-size:20px;opacity:.6;margin-left:4px}
.es-mid{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:10px}
.es-mid small{font-size:12px;letter-spacing:.32em;color:rgba(230,240,233,.66)}
.es-mid b{font-size:64px;font-weight:800;letter-spacing:.22em;line-height:1.05;font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif;margin-left:.22em}
.es-mid span{font-size:12px;letter-spacing:.28em;color:#ffd24a;min-height:15px;margin-top:2px}
#results .panel.res.es #esTabs{margin:12px 24px 0}
#results .panel.res.es .res-body{display:block!important;padding:14px 24px!important;overflow:auto}
#results .panel.res.es .res-body[data-es="board"] .res-side{display:none}
#results .panel.res.es .res-body[data-es="board"] .res-board{display:flex}
#results .panel.res.es .res-body[data-es="pod"] .res-side{display:none}
#results .panel.res.es .res-body[data-es="pod"] .res-board{display:flex;justify-content:center}
#results .panel.res.es .res-body[data-es="board"] #resBoard > .podium,#results .panel.res.es .res-body[data-es="board"] #resBoard > .mp3-aw{display:none!important}
#results .panel.res.es .res-body[data-es="pod"] #resBoard > :not(.podium):not(.mp3-aw){display:none!important}
#results .panel.res.es .res-body:not([data-es="board"]):not([data-es="pod"]) .res-board{display:none}
#results .panel.res.es .res-body[data-es="match"] .res-side{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:12px;align-items:start}
#results .panel.res.es .res-body[data-es="match"] #resMine{grid-column:1;grid-row:1/span 3;grid-template-columns:1fr 1fr}
#results .panel.res.es .res-body[data-es="match"] #resXP,#results .panel.res.es .res-body[data-es="match"] #pkRes{display:none}
#results .panel.res.es .res-body[data-es="match"] #resGun,#results .panel.res.es .res-body[data-es="match"] #resRecap{grid-column:2;margin-top:0}
#results .panel.res.es .res-body[data-es="prog"] .res-side{display:flex;flex-direction:column;gap:12px;max-width:760px;margin:0 auto}
#results .panel.res.es .res-body[data-es="prog"] #resMine,#results .panel.res.es .res-body[data-es="prog"] #resGun,#results .panel.res.es .res-body[data-es="prog"] #resRecap{display:none}
#results .panel.res.es .res-mine div{border:1px solid rgba(255,255,255,.12);background:linear-gradient(90deg,rgba(255,255,255,.06),rgba(255,255,255,.015));border-left:3px solid #7dff9a}
#results .panel.res.es .res-mine b{font-size:26px;color:#fff;font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif}
#results .panel.res.es .actions{padding:10px 24px 16px;border-top:1px solid rgba(255,255,255,.08);margin:0}
`;
  document.head.appendChild(st);
})();
window.ES_GET = () => ({ tab: ES.tab, ban: !!$('esBan'), tabs: document.querySelectorAll('#esTabs button').length, board: !!document.querySelector('#board .s6-top') });
window.ES_TAB = k => esTab(k);
