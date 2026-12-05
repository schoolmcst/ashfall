/* menuthm.js - 1.2.158: every old menu in the lobby theme (owner: "i want all of the old menus to be re done to the theme of
   the lobbys"). menuroom.js shows THE BACK ROOM behind the screens in MT_SCR (the last lobby's set: THE ARMORY, THE WARD,
   THE LOOKOUT or THE BARN) and this sheet restyles them like the lobby: dark green-black panels with a lit green edge,
   condensed type, green kicker lines, light-green focus bars, a tab strip with LB/RB pills, green PLAY-style main
   buttons and a button-hint bar along the bottom. Pause / results / game over (in a match) get the same panels over the
   game. body.mthm is on unless MENU STYLE is CLASSIC. */
const MT = { foot: null, sig: '' };
const MT_STYLED = MT_SCR.concat(['pause', 'over', 'results']);
const MT_KICK = { settings: 'THE BACK ROOM · OPTIONS', howto: 'THE BACK ROOM · BASICS', credits: 'THE BACK ROOM · THE CREW', custom: 'PRIVATE MATCH', career: 'YOUR RECORD',
  plobby: 'ONLINE', streaks: 'LOADOUT', modes: 'MULTIPLAYER', playlist: 'MULTIPLAYER', classpick: 'PICK A CLASS', leaderboard: 'THE CREW',
  replay: 'THE THEATRE', locker: 'THE STASH', rewards: 'THE STASH', bpass: 'THE STASH', weekly: 'THE PLUG', growop: 'THE GROW OP',
  trophies: 'YOUR RECORD', campaign: 'STORY', pause: 'MATCH PAUSED', over: 'MATCH', results: 'MATCH' };
(function mtCss() {
  const st = document.createElement('style'); st.id = 'mtCss';
  const S0 = 'body.mthm', SC = MT_STYLED.map(i => `${S0} #${i}`).join(','), P = sel => MT_STYLED.map(i => `${S0} #${i} ${sel}`).join(',');
  st.textContent = `
${SC}{--accent:#7dff9a;--line:rgba(140,255,180,.16);--panel:rgba(5,10,7,.86);--dim:rgba(214,234,220,.62);font-family:'Bahnschrift Condensed',Bahnschrift,'Arial Narrow',sans-serif}
${S0}.mdOn .screen.center:not(#menu):not(#lobby){background:linear-gradient(90deg,rgba(2,4,3,.86) 0%,rgba(2,4,3,.42) 30%,rgba(2,4,3,.42) 70%,rgba(2,4,3,.86) 100%),linear-gradient(0deg,rgba(2,4,3,.9) 0,rgba(2,4,3,0) 18%),linear-gradient(180deg,rgba(2,4,3,.8) 0,rgba(2,4,3,0) 16%)}
${S0}:not(.mdOn) #pause.screen.center,${S0}:not(.mdOn) #over.screen.center{background:radial-gradient(ellipse at 50% 50%,rgba(2,5,3,.55),rgba(1,3,2,.88))}
${P('.panel')}{background:linear-gradient(180deg,rgba(7,13,10,.9),rgba(4,8,6,.82))!important;border:1px solid rgba(140,255,180,.14)!important;border-left:3px solid rgba(125,255,154,.6)!important;border-radius:2px!important;box-shadow:0 18px 60px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.4)!important}
${P('h2')},${P('h1')}{color:#effff3!important;letter-spacing:.1em;text-shadow:0 0 16px rgba(140,255,180,.3);text-align:left;border-bottom:1px solid rgba(140,255,180,.14);padding-bottom:8px}
${P('h2::before')},${P('h1::before')}{content:attr(data-kick);display:block;font-size:11px;font-weight:600;letter-spacing:.32em;color:#7dff9a;text-shadow:0 0 10px rgba(110,255,150,.5);margin-bottom:3px}
${P('.tabs')}{display:flex;flex-wrap:wrap;gap:2px;background:rgba(0,0,0,.5);border:1px solid rgba(140,255,180,.16);padding:3px 6px;border-radius:2px;width:max-content;max-width:100%}
${P('.tabs button')},${P('.tabs .tab')}{background:none!important;border:0!important;border-radius:2px;color:#b5cbbb!important;letter-spacing:.1em;padding:6px 12px;text-shadow:none}
${P('.tabs button.on')},${P('.tabs .tab.on')},${P('.tabs button.active')},${P('.tabs .on')}{color:#06140b!important;background:#7dff9a!important;box-shadow:0 0 14px rgba(125,255,154,.35)}
${P('.tabs button:hover')},${P('.tabs button:focus')}{background:#c9ffd7!important;color:#06140b!important;outline:none}
body.padnav.mthm .screen .tabs::before,body.padnav.mthm .screen .tabs::after{content:'LB';align-self:center;font:700 11px/1 Bahnschrift,sans-serif;color:#0b1a10;background:#9fb3a5;border-radius:3px;padding:3px 5px;margin:0 6px}
body.padnav.mthm .screen .tabs::after{content:'RB'}
${P('.btn')}{border-radius:2px;letter-spacing:.08em;color:#dfeee4;transition:background .08s}
${P('.btn:hover')},${P('.btn:focus')},${P('.btn.focus')}{background:linear-gradient(90deg,rgba(205,255,218,.97),rgba(205,255,218,.84))!important;color:#07170d!important;border-color:transparent!important;box-shadow:0 0 22px rgba(150,255,190,.3);outline:none;text-shadow:none}
${P('.btn:hover *')},${P('.btn:focus *')}{color:#07170d!important}
${P('.btn.primary')},${P('.btn.go')}{background:linear-gradient(180deg,#bfff86 0%,#86e652 100%)!important;color:#0a1606!important;border:0!important;box-shadow:0 0 26px rgba(140,255,90,.28),inset 0 -4px 0 rgba(0,0,0,.18);font-weight:700}
${P('.btn.primary:hover')},${P('.btn.primary:focus')}{filter:brightness(1.07);outline:3px solid #eaffd8;outline-offset:2px}
${P('.actions')}{border-top:1px solid rgba(140,255,180,.12);padding-top:10px}
${P('input[type=text]')},${P('input:not([type])')},${P('input[type=search]')},${P('textarea')},${P('select')}{background:rgba(0,0,0,.55)!important;border:1px solid rgba(140,255,180,.24)!important;color:#e9f7ec!important;border-radius:2px}
${P('input:focus')},${P('select:focus')},${P('textarea:focus')}{border-color:#7dff9a!important;box-shadow:0 0 0 2px rgba(125,255,154,.25);outline:none}
${P('input[type=range]')}{accent-color:#7dff9a}
${P('.cod-top')}{background:none!important;border-bottom:0!important;padding-top:14px}
${P('.cod-title small')}{color:#7dff9a!important;letter-spacing:.32em;text-shadow:0 0 10px rgba(110,255,150,.5)}
${P('.cod-title b')}{color:#effff3!important;letter-spacing:.08em;text-shadow:0 0 16px rgba(140,255,180,.35)}
${P('.cod-nav')}{display:flex;align-items:center;gap:2px;background:rgba(0,0,0,.5);border:1px solid rgba(140,255,180,.16);padding:3px 6px;border-radius:2px;width:max-content;max-width:100%}
${P('.cod-tab')}{background:none!important;border:0!important;border-radius:2px;color:#b5cbbb!important;letter-spacing:.1em;text-shadow:none}
${P('.cod-tab.on')}{background:#7dff9a!important;color:#06140b!important}
${P('.cod-tab:hover')},${P('.cod-tab:focus')}{background:#c9ffd7!important;color:#06140b!important;box-shadow:0 0 18px rgba(150,255,190,.45);outline:none}
${S0}.mdOn .pg-scr:not(#menu):not(#lobby){background:linear-gradient(90deg,rgba(2,4,3,.9) 0%,rgba(2,4,3,.55) 26%,rgba(2,4,3,.55) 74%,rgba(2,4,3,.9) 100%),linear-gradient(0deg,rgba(2,4,3,.92) 0,rgba(2,4,3,0) 16%)!important}
${P('.cod-foot')}{background:linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,.55))!important;border-top:1px solid rgba(140,255,180,.16)!important}
${S0} #rewards.sh-scr{--sh-bg:#070d0a;--sh-pan:rgba(10,18,13,.88);--sh-pan2:rgba(16,28,20,.9);--sh-line:rgba(140,255,180,.18);--sh-blue:#4fc46a}
${S0} #pause .cl.sys,${S0} #over .cl.sys{color:#9fdcae!important}
${S0}.mdOn #rewards.sh-scr{background:linear-gradient(90deg,rgba(2,4,3,.92),rgba(2,4,3,.62) 30%,rgba(2,4,3,.62) 70%,rgba(2,4,3,.92))!important}
${S0} #rewards .sh-b:not(.ghost){color:#06140b!important}
${S0} #rewards .sh-b.ghost{color:#cfe8d5!important}
${S0}.mdOn #loadout:not(.l3on) .lo,${S0}.mdOn #loadout:not(.l3on){background:transparent}
${P('.sethead')}{color:#7dff9a;border-bottom-color:rgba(125,255,154,.3)}
${P('.seg')}{border-color:rgba(140,255,180,.2)!important}
${P('.seg button.on')},${P('.pz-side .btn.on')}{background:#7dff9a!important;color:#06140b!important}
${P('.seg button:hover')},${P('.seg button:focus')}{background:#c9ffd7!important;color:#06140b!important;outline:none}
${P('.mode-card i')}{border-color:rgba(125,255,154,.5)}
${P('.mode-card')},${P('.cp-c')},${P('.lob-mode')},${P('.lo-opt')},${P('.lo-card')},${P('.lo-chip')},${P('.st-tile')}{background:linear-gradient(180deg,rgba(10,18,13,.82),rgba(5,10,7,.74));border-color:rgba(140,255,180,.14)}
${P('.mode-card.on')},${P('.cp-c.on')},${P('.lob-mode.on')},${P('.lo-opt.on')},${P('.lo-card.on')},${P('.lo-chip.on')}{border-color:#7dff9a;background:linear-gradient(160deg,rgba(125,255,154,.18),rgba(0,0,0,.25));box-shadow:inset 3px 0 0 #7dff9a}
${P('.mode-card:focus')},${P('.cp-c:focus')},${P('.lob-mode:focus')},${P('.lo-opt:focus')},${P('.lo-card:focus')},${P('.lo-chip:focus')},${P('.mode-card:hover')}{border-color:#c9ffd7;background:rgba(205,255,218,.14);box-shadow:0 0 18px rgba(150,255,190,.25);outline:none}
${P('.cus-priv')}{border-color:rgba(125,255,154,.35);background:rgba(125,255,154,.06)}
${P('.cod-row:focus-within')}{background:linear-gradient(90deg,rgba(125,255,154,.18),rgba(0,0,0,.4))}
${P('.pg-bar i')}{background:rgba(125,255,154,.4)}
${P('.sb tr.me td')}{background:rgba(125,255,154,.12)}
${S0} #campaign .cp-sum,${S0} #campaign .cp-m em,${S0} #campaign .cp-detail>small,${S0} #campaign .cp-tile b{color:#7dff9a}
${S0} #campaign .cp-m.on{border-color:#7dff9a;box-shadow:0 0 10px rgba(125,255,154,.35)}
${S0} #campaign .cp-d.on{border-color:#7dff9a;background:rgba(125,255,154,.15)}
#mtFoot{position:fixed;left:0;right:0;bottom:0;z-index:40;height:38px;display:none;align-items:center;gap:22px;padding:0 2.4vw;background:linear-gradient(0deg,rgba(0,0,0,.88),rgba(0,0,0,.5));border-top:1px solid rgba(140,255,180,.16);font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif;font-size:14px;letter-spacing:.14em;color:#c9d8cd;pointer-events:none}
#mtFoot span{display:flex;align-items:center;gap:7px}
#mtFoot i{font-style:normal;font-size:11px;color:#06140b;background:#c9d8cd;border-radius:10px;padding:2px 7px;min-width:12px;text-align:center}
#mtFoot em{margin-left:auto;font-style:normal;color:#6f8a77;font-size:12px}
body.mthm.mtFoot #mtFoot{display:flex}
`;
  document.head.appendChild(st);
})();
function mtFootHtml() {
  const pad = document.body.classList.contains('padnav');
  const k = pad ? [['A', 'SELECT'], ['B', 'BACK'], ['LB RB', 'TABS']] : [['CLICK', 'SELECT'], ['ESC', 'BACK'], ['TAB', 'NEXT']];
  return k.map(([a, b]) => `<span><i>${a}</i>${b}</span>`).join('') + `<em>${(MT_KICK[curScreen] || 'ASHFALL')} · BETA</em>`;
}
function mtTick() {
  const on = typeof S !== 'undefined' && S.menuStyle !== 'classic';
  document.body.classList.toggle('mthm', on);
  if (!on) { document.body.classList.remove('mtFoot'); return; }
  // kicker lines above the old titles
  const el = document.getElementById(curScreen);
  if (el && MT_KICK[curScreen]) for (const h of el.querySelectorAll('h2, h1')) if (!h.dataset.kick) h.dataset.kick = MT_KICK[curScreen];
  // the hint bar: only on menu screens that have no footer of their own
  const foot = typeof MD !== 'undefined' && MD.on && MT_SCR.includes(curScreen) && el && !el.querySelector('.cod-foot') && curScreen !== 'loadout' && curScreen !== 'campaign';
  document.body.classList.toggle('mtFoot', !!foot);
  if (foot) { let f = MT.foot; if (!f) { f = MT.foot = document.createElement('div'); f.id = 'mtFoot'; document.body.appendChild(f); }
    const sig = curScreen + '|' + document.body.classList.contains('padnav'); if (sig !== MT.sig) { MT.sig = sig; f.innerHTML = mtFootHtml(); } }
}
const _mtTick = tick;
tick = function () { const r = _mtTick.apply(this, arguments); try { mtTick(); } catch (e) { reportError(e); } return r; };
window.MT_GET = () => ({ on: document.body.classList.contains('mthm'), room: typeof MD !== 'undefined' && MD.on, set: typeof LS !== 'undefined' ? LS.cur : null, foot: document.body.classList.contains('mtFoot') });
