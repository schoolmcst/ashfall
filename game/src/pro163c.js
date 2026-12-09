/* ================================================================== pro163c: FRONT END + SOUND (1.2.163, items 14-19)
   14 BOOT SPLASH: once a launch, a 2.4 s logo moment before the menu: a leaf emblem drawn line by line in a hexagon, the
      DARKZONE letters rising one by one, BETA + version, a thin loading bar and a soft low hum; any key / click skips.
      window.PRO_OFF (tests) skips it.
   15 ANIMATED BACKDROPS: the old centred screens (credits, how to play, settings, bench, pause...) get slow drifting smoke
      and a faint grain layer behind their panel instead of a flat colour.
   16 PLAYER CARD: playerCard wrapper adds a grower title by level (SEEDLING .. KINGPIN, prestige = LEGEND), the level as a
      hexagon badge and a K/D · WINS strip; kcBanner wrapper gives the killcam card the killer's level badge too.
   17 TOOLTIPS WITH PICTURES: the p7Tip cards get a picture: perks / equipment / streaks a drawn icon from the icon set,
      guns (data-tip ids and loadout rows) the gun's own picture.
   18 UI SOUND PASS: one set of menu sounds at matched levels (hover, select, tab, back, error, purchase, whoosh);
      p7Snd and sfx.ui go through prcUi; a click on a tab plays the tab sound; spending DZ in the shop plays the till.
   19 MUSIC STINGERS: short cues in the menu music's key (A minor): VICTORY, DEFEAT, DRAW (end camera), LEVEL UP (under
      the level-up card) and MATCH POINT; scaled by the MUSIC volume.
   window.PRC_GET for tests. */
const PRC = { boot: false, ui: {}, stings: [], lastUi: 0, dz: null };

/* ---------- 18 UI sounds */
const PRC_UI = {
  hover: [[2400, 0.022, 0.03, 'sine']],
  select: [[880, 0.035, 0.055, 'square'], [1320, 0.05, 0.04, 'triangle', 0.03]],
  tab: [[1180, 0.03, 0.045, 'triangle'], [1580, 0.03, 0.03, 'triangle', 0.025]],
  back: [[520, 0.07, 0.06, 'triangle'], [360, 0.09, 0.055, 'triangle', 0.05]],
  err: [[150, 0.14, 0.09, 'square'], [120, 0.16, 0.08, 'square', 0.08]],
  buy: [[1568, 0.06, 0.06, 'triangle'], [2093, 0.09, 0.06, 'triangle', 0.06], [2637, 0.18, 0.05, 'sine', 0.12]]
};
function prcUi(kind) {
  if (S.uiSfx === false || typeof tone !== 'function') return;
  try {
    PRC.lastUi = performance.now(); PRC.ui[kind] = (PRC.ui[kind] || 0) + 1;
    if (kind === 'whoosh') { burst(0.18, 1400, 0.045, 'bandpass'); return; }
    if (kind === 'buy') burst(0.05, 5000, 0.08, 'highpass');
    for (const [f, d, g, ty, dl] of PRC_UI[kind] || PRC_UI.select) tone(f, d, g, ty, undefined, dl ? { delay: dl } : undefined);
  } catch (e) {}
}
p7Snd = function (kind) { prcUi(kind); };
try { sfx.ui = () => prcUi('select'); } catch (e) {}
addEventListener('click', e => {
  const t = e.target && e.target.closest && e.target.closest('.cod-tab, [data-tab], .tab, .es-tab, #esTabs button, .l3-tab');
  if (!t || !curScreen) return; const t0 = performance.now();
  setTimeout(() => { if (PRC.lastUi < t0) prcUi('tab'); }, 0);
}, true);
setInterval(() => {
  try {
    const dz = PROG.dz;
    if (PRC.dz !== null && dz < PRC.dz - 50 && (curScreen === 'rewards' || curScreen === 'locker' || curScreen === 'loadout') && !(typeof shTestDz === 'function' && shTestDz() && dz > 9e8)) prcUi('buy');
    PRC.dz = dz;
  } catch (e) {}
}, 250);

/* ---------- 19 stingers */
const PRC_ST = {
  win: [[220, 0.5, 'triangle', 0], [277.2, 0.5, 'triangle', 0.1], [329.6, 0.5, 'triangle', 0.2], [440, 1.2, 'triangle', 0.32], [659.3, 1.2, 'sine', 0.32], [110, 1.4, 'sine', 0]],
  lose: [[220, 0.5, 'triangle', 0], [174.6, 0.5, 'triangle', 0.22], [146.8, 1.3, 'triangle', 0.44], [110, 1.6, 'sine', 0], [87.3, 1.4, 'sine', 0.44]],
  draw: [[220, 0.6, 'triangle', 0], [329.6, 0.6, 'triangle', 0.16], [293.7, 1.1, 'sine', 0.32], [110, 1.2, 'sine', 0]],
  level: [[110, 0.9, 'sine', 0], [220, 0.9, 'sine', 0.36], [440, 0.6, 'sine', 0.36]],
  mp: [[110, 0.5, 'sawtooth', 0], [116.5, 0.5, 'sawtooth', 0.02], [164.8, 0.8, 'triangle', 0.3]]
};
function prcSting(kind) {
  const L = PRC_ST[kind]; if (!L || typeof tone !== 'function') return;
  const vol = Math.max(0, Math.min(1, (S.music === undefined ? 60 : S.music) / 100)); if (vol <= 0) return;
  PRC.stings.push(kind);
  for (const [f, d, ty, dl] of L) try { tone(f, d, (ty === 'sawtooth' ? 0.035 : 0.09) * (0.4 + 0.6 * vol), ty, undefined, dl ? { delay: dl } : undefined); } catch (e) {}
}
try { const _prcLv = p11LevelUp; p11LevelUp = function (g) { const had = P11.lvShown; const r = _prcLv.apply(this, arguments); if (P11.lvShown !== had) prcSting('level'); return r; }; } catch (e) {}
const _prcBan = showBanner;
showBanner = function (t) { const r = _prcBan.apply(this, arguments); try { if (t === 'MATCH POINT') prcSting('mp'); } catch (e) {} return r; };

/* ---------- 16 player card */
const PRC_TITLES = [[1, 'SEEDLING'], [10, 'SPROUT'], [20, 'GROWER'], [30, 'CULTIVATOR'], [40, 'MASTER GROWER'], [50, 'KINGPIN']];
function prcTitle(lv, pr) { if (pr > 0) return 'LEGEND ' + ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(10, pr)] + (pr > 10 ? '+' : ''); let t = PRC_TITLES[0][1]; for (const [l, n] of PRC_TITLES) if (lv >= l) t = n; return t; }
const _prcCard = playerCard;
playerCard = function (st) {
  let h = _prcCard.apply(this, arguments);
  try {
    const pg = lvlInfo(PROG.xp), pr = PROG.pres | 0, kd = kdS(st.kills, st.deaths);
    h = h.replace(/(<div class="cs">[^<]*<\/div>)/, `$1<div class="prc-t">${prcTitle(pg.l, pr)} · LV ${pg.l}<i>K/D ${kd} · WINS ${(st.wins | 0).toLocaleString('en-US')}</i></div>`);
  } catch (e) {}
  return h;
};
const _prcKc = kcBanner;
kcBanner = function (k) {
  const r = _prcKc.apply(this, arguments);
  try {
    const card = document.querySelector('.kc-card'); if (!card) return r;
    let b = card.querySelector('.prc-kl'); if (b) b.remove();
    if (k && k.name) {
      let lv = 0; try { const R = k.net && NET.rem && NET.rem.get(k.net); if (R) lv = R.lv | 0; } catch (e) {}
      if (!lv) lv = 1 + strHash(String(k.name)) % 55;
      b = document.createElement('span'); b.className = 'prc-kl'; b.textContent = lv; b.title = prcTitle(lv, 0); card.prepend(b);
    }
  } catch (e) {}
  return r;
};

/* ---------- 17 tooltip pictures */
const PRC_TIPIC = [[/FRAG|SEMTEX|CLUSTER|GRENADE/, 'frag'], [/STUN|FLASH|SHOCK/, 'bolt'], [/SMOKE/, 'smoke'], [/KNIFE|TOMAHAWK|BLADE/, 'knife'], [/MOLOTOV|FIRE|NAPALM|INCEND/, 'flame'],
  [/DECOY/, 'decoy'], [/SENSOR|SNAPSHOT|TRACK/, 'sensor'], [/TROPHY|SHIELD|ARMOR|ARMOUR|FLAK/, 'shield'], [/UAV|RADAR|SCRAMBL|GHOST/, 'radar'], [/STRIKE|MORTAR|AIR|BOMB|MISSILE/, 'strike'],
  [/DRONE|WATCHER|SENTRY|TURRET/, 'drone'], [/PLATE/, 'plate'], [/HEAL|MEDIC|STIM|REVIVE|TOUGH|LIFE/, 'heal'], [/SPEED|SPRINT|LIGHT|QUICK|FAST|DEXTER/, 'bolt'], [/AMMO|MAG|RELOAD|SCAV/, 'box'],
  [/SIGHT|AIM|SCOPE|EYE|ACCUR/, 'target'], [/QUIET|SILENT|NINJA|DEAD/, 'skull']];
function prcTipPic(el, t) {
  const d = el.dataset || {};
  let gun = null; for (const v of [d.gun, d.g, d.loGun, d.l3g, d.id]) if (v && typeof ARM !== 'undefined' && ARM[v]) { gun = v; break; }
  if (!gun && d.loR && (d.loR === 'p' || d.loR === 's')) try { gun = activeClass()[d.loR]; } catch (e) {}
  if (gun) { const u = gunThumb(gun); return u ? `<img class="prc-tg" src="${u}" alt="">` : '<div class="prc-tg pra-spin"></div>'; }
  const s = String((t && (t[0] + ' ' + t[2])) || '').toUpperCase();
  for (const [re, ic] of PRC_TIPIC) if (re.test(s)) return `<div class="prc-ti">${priIcon(ic, 30)}</div>`;
  if (/PERK/.test(s)) return `<div class="prc-ti">${priIcon('leaf', 30)}</div>`;
  if (/STREAK|PTS/.test(s)) return `<div class="prc-ti">${priIcon('bolt', 30)}</div>`;
  return '';
}
const _prcTip = p7TipShow;
p7TipShow = function (el, x, y) {
  const r = _prcTip.apply(this, arguments);
  try {
    const tip = $('p7Tip'); if (!tip || !tip.classList.contains('on')) return r;
    const pic = prcTipPic(el, p7TipFor(el));
    if (pic && !tip.querySelector('.prc-tp')) { tip.insertAdjacentHTML('afterbegin', `<div class="prc-tp">${pic}</div>`); tip.classList.add('prc-pic'); PRC.tipPics = (PRC.tipPics || 0) + 1; }
    // the picture made it taller: keep it on screen
    const rr = tip.getBoundingClientRect(); if (rr.bottom > innerHeight - 8) tip.style.top = Math.max(8, innerHeight - rr.height - 8) + 'px';
  } catch (e) {}
  return r;
};

/* ---------- 14 boot splash */
function prcBoot() {
  if (PRC.boot || window.PRO_OFF) return; PRC.boot = true;
  let ver = ''; try { ver = NEWS[0].v; } catch (e) {}
  const el = document.createElement('div'); el.id = 'prBoot';
  const hex = 'M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z';
  el.innerHTML = `<div class="c"><svg viewBox="0 0 100 100" class="em"><path class="hx" d="${hex}"/><path class="lf" d="M50 80 V46 M50 46 C38 46 26 36 24 22 C38 24 48 34 50 46 M50 46 C62 46 74 36 76 22 C62 24 52 34 50 46 M50 50 C44 40 44 28 50 16 C56 28 56 40 50 50 M50 60 C42 60 32 56 28 50 C38 48 46 52 50 60 M50 60 C58 60 68 56 72 50 C62 48 54 52 50 60"/></svg>
<div class="nm">${'DARK'.split('').map((c, i) => `<span style="animation-delay:${0.45 + i * 0.06}s">${c}</span>`).join('')}<em>${'ZONE'.split('').map((c, i) => `<span style="animation-delay:${0.7 + i * 0.06}s">${c}</span>`).join('')}</em></div>
<div class="sb"><span class="bt">BETA</span>${ver ? ' ' + ver : ''}</div><div class="ld"><i></i></div></div><div class="gr"></div>`;
  document.body.appendChild(el);
  try { tone(55, 1.6, 0.05, 'sine'); tone(110, 1.2, 0.03, 'sine', undefined, { delay: 0.3 }); tone(880, 0.4, 0.02, 'sine', undefined, { delay: 0.95 }); } catch (e) {}
  const done = () => { if (!el.parentNode || el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 500); removeEventListener('keydown', skip, true); removeEventListener('pointerdown', skip, true); };
  const skip = ev => { if (!el.isConnected || el.classList.contains('out')) { removeEventListener('keydown', skip, true); removeEventListener('pointerdown', skip, true); return; } ev.stopPropagation(); ev.preventDefault(); done(); };
  addEventListener('keydown', skip, true); addEventListener('pointerdown', skip, true);
  setTimeout(function hold() { if (PRC.hold) setTimeout(hold, 200); else done(); }, 2400);
}
setTimeout(() => { try { prcBoot(); } catch (e) {} }, 0);

(() => { const s = document.createElement('style'); s.textContent = `
/* 14 boot */
#prBoot{position:fixed;inset:0;z-index:100000;background:radial-gradient(ellipse at 50% 45%,#0e1a12 0%,#040605 70%);display:grid;place-items:center;transition:opacity .45s;font-family:var(--fh)}
#prBoot.out{opacity:0;pointer-events:none}
#prBoot .c{display:flex;flex-direction:column;align-items:center;gap:14px}
#prBoot .em{width:120px;height:120px;fill:none;stroke:#7dff9a;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 10px rgba(125,255,154,.45))}
#prBoot .hx{stroke-dasharray:300;stroke-dashoffset:300;animation:prDraw .8s .05s ease-out forwards;stroke:#e0b44a}
#prBoot .lf{stroke-dasharray:420;stroke-dashoffset:420;animation:prDraw 1s .35s ease-out forwards}
@keyframes prDraw{to{stroke-dashoffset:0}}
#prBoot .nm{font-size:58px;font-weight:700;letter-spacing:.2em;color:#e9e6d8;line-height:1}
#prBoot .nm em{font-style:normal;color:#e0b44a}
#prBoot .nm span{display:inline-block;opacity:0;transform:translateY(18px);animation:prUp .45s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes prUp{to{opacity:1;transform:none}}
#prBoot .sb{font-size:12px;letter-spacing:.5em;color:rgba(233,230,216,.6);opacity:0;animation:prUp .4s 1.05s forwards}
#prBoot .bt{color:#111;background:#e0b44a;padding:2px 6px;letter-spacing:.3em}
#prBoot .ld{width:220px;height:2px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:6px}
#prBoot .ld i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#7dff9a,#e0b44a);transform-origin:left;transform:scaleX(0);animation:prLd 2.1s .15s cubic-bezier(.4,0,.2,1) forwards}
@keyframes prLd{to{transform:scaleX(1)}}
#prBoot .gr,.screen.center::after{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")}
#prBoot .gr{position:absolute;inset:0;opacity:.06;pointer-events:none;mix-blend-mode:overlay}
/* 15 animated backdrops */
.screen.center{isolation:isolate}
.screen.center::before{content:"";position:fixed;inset:-10%;z-index:-1;pointer-events:none;background:radial-gradient(ellipse 40% 30% at 30% 40%,rgba(125,255,154,.07),transparent 70%),radial-gradient(ellipse 35% 28% at 70% 60%,rgba(224,180,74,.06),transparent 70%),radial-gradient(ellipse 50% 40% at 50% 90%,rgba(255,255,255,.04),transparent 70%);animation:prSmoke 38s ease-in-out infinite alternate}
.screen.center::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.05;mix-blend-mode:overlay;animation:prGrain .9s steps(4) infinite}
@keyframes prSmoke{0%{transform:translate(0,0) scale(1)}50%{transform:translate(4%,-3%) scale(1.08)}100%{transform:translate(-3%,2%) scale(1.03)}}
@keyframes prGrain{0%{background-position:0 0}25%{background-position:-40px 20px}50%{background-position:30px -30px}75%{background-position:-20px -40px}100%{background-position:0 0}}
/* 16 player card */
.cod-card .pg-badge{clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);border-radius:0!important;display:inline-grid;place-items:center;min-width:34px;height:38px;font-family:var(--fh);font-weight:700}
.prc-t{font-family:var(--fh);font-size:10px;letter-spacing:.28em;color:#e0b44a;margin-top:2px;white-space:nowrap}
.prc-t{overflow:hidden;text-overflow:ellipsis;max-width:100%}
.prc-t i{font-style:normal;color:rgba(233,230,216,.6);margin-left:10px;letter-spacing:.18em}
@media (max-width:1700px){.prc-t i{display:none}}
body.mthm .prc-t,body.mdLob .prc-t{color:#7dff9a}
.kc-card{position:relative}
.prc-kl{position:absolute;left:-46px;top:50%;transform:translateY(-50%);width:36px;height:40px;display:grid;place-items:center;background:linear-gradient(135deg,#e0b44a,#7a5a1a);color:#111;font:700 15px/1 var(--fh);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
/* 17 tooltip pictures */
#p7Tip.prc-pic{padding-top:10px}
#p7Tip .prc-tp{display:flex;align-items:center;justify-content:center;height:64px;margin:-2px -4px 6px;background:radial-gradient(ellipse at 50% 60%,rgba(125,255,154,.14),rgba(0,0,0,.2) 70%);border-bottom:1px solid rgba(125,255,154,.18)}
#p7Tip .prc-ti{color:#7dff9a;filter:drop-shadow(0 0 6px rgba(125,255,154,.35))}
#p7Tip img.prc-tg{max-height:58px;max-width:240px;object-fit:contain}
#p7Tip .prc-tg.pra-spin{width:22px;height:22px}
`; document.head.appendChild(s); })();
window.PRC_GET = () => PRC;
