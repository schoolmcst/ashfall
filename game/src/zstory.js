/* ================================================================== ZOMBIES STORY: the engine
   Each zombies map can have one story: its words in ZMAPCFG[id].story, its puzzles in ZQUEST[id] (LULLABY LANE: hoodstory.js, hoodquest.js; the kit: zquest.js);
   this file keeps what any story needs: the flags of what has been done, scenes in the survivors' voices, the chapter
   line on screen, the intro, the reward at the end, and co-op.
   Flags only ever get added, so co-op stays simple: everyone sends the ones they set (qi), the host merges them and sends
   the whole set back (qf). ZS.cook is the "hold this spot" progress (0 to 1, -1 = off), run by the host (qc). */
const ZS_CHAPTERS = [], ZS_SCENES = [], ZS_TAPES = [], ZS_INTRO = [], ZS_END = [], ZS_ROUNDS = {}, ZS_TEXT = {};   // filled by zmapUse
const ZS = { flags: new Set(), mine: new Set(), cook: -1, cookT: 0, done: false, heard: new Set(), chapter: -1, boss: null, playing: false, said: new Set(), bloodItem: null, off: false };
function zsLoadTapes() { ZS.heard.clear(); try { for (const t of JSON.parse(localStorage.getItem(ZS_TEXT.keyTapes) || '[]')) ZS.heard.add(+t); } catch (e) {} }
const zsDoneEver = key => { try { return localStorage.getItem(key || ZS_TEXT.keyDone) === 'done'; } catch (e) { return false; } };
const zsHas = id => ZS.flags.has(id);
// story on or off for this game (the lobby's MODE row; in co-op the host's choice counts)
const zsCoopGuest = () => typeof ZC !== 'undefined' && ZC.on && !zcHost();
const zsWanted = () => (zsCoopGuest() && ZC.hostStory !== undefined) ? ZC.hostStory : ZL.story !== false;
const zsHostSide = () => !zcInGame() || zcHost();      // this game runs the shared things (solo, or the co-op host)
function zsChapterNow() { return ZS.done ? ZS_CHAPTERS.length - 1 : hqChapter(); }

function zsBuild() {
  zsClear();
  if (!zmapIs(curMap)) return;
  Object.assign(ZS, { cook: -1, cookT: 0, done: false, chapter: -1, boss: null, bloodItem: null }); ZS.flags.clear(); ZS.mine.clear(); ZS.said.clear();
  ZS.off = !zsWanted();
  hqBuild();
  zsHud(true);
}
function zsClear() { try { hqClear(); } catch (e) { reportError(e); } ZS.bloodItem = null; ZS.boss = null; zsBar(false); zsHud(false); }
function zsNear(at, r = 1.6) { return Math.hypot(P.x - at.x, P.z - at.z) < r && Math.abs((P.y || 0) - at.y) < 1.7; }
function zsPrompt(use) { return G.state === 'playing' ? hqPrompt(use) : ''; }
function zsFlag(id) { if (ZS.flags.has(id)) return false; ZS.flags.add(id); ZS.mine.add(id); return true; }
// a new chapter: a banner, then the scene
function zsCheckChapter() {
  const c = zsChapterNow(); if (c === ZS.chapter) { zsHud(); return; }
  const first = ZS.chapter < 0; ZS.chapter = c; zsHud(true);
  if (first) return;
  setTimeout(() => showBanner(ZS_CHAPTERS[c].name, ZS_CHAPTERS[c].goal), 1600);
  if (ZS_SCENES[c] && ZS_SCENES[c].length) setTimeout(() => zsDialog(ZS_SCENES[c]), 3400);
}
// a scene: lines in each survivor's voice, one after another, with subtitles
function zsDialog(lines, done) {
  if (ZS.playing) { setTimeout(() => zsDialog(lines, done), 1500); return; }
  ZS.playing = true; let i = 0;
  const next = () => {
    if (i >= lines.length) { ZS.playing = false; if (done) done(); return; }
    const [ch, text] = lines[i++], c = zvChar(ch); zvSubtitle(c, text);
    let fired = false; const go = () => { if (fired) return; fired = true; setTimeout(next, 250); };
    const ms = 1600 + text.length * 62;
    try {
      if (ZV.enabled && window.speechSynthesis) { const u = zvUtter(c, text, 1); u.onend = go; speechSynthesis.speak(u); setTimeout(go, ms * 1.6); }
      else setTimeout(go, ms);
    } catch (e) { setTimeout(go, ms); }
  };
  next();
}
// group talk every few rounds, and a nudge from the others when nothing has happened for a while (called from the round start)
function zsRoundTalk(r) {
  if (ZS.off) return;
  if (ZS.scene0 && r >= 2) { ZS.scene0 = false; ZS.said.add(r); if (zsChapterNow() === 0) { setTimeout(() => zsDialog(ZS_SCENES[0]), 3500); return; } }   // the first scene waits for round 2
  if (hqNudge(r)) return;
  const s = ZS_ROUNDS[r]; if (s && !ZS.said.has(r)) { ZS.said.add(r); setTimeout(() => zsDialog(s), 3500); }
}
function zsTick(dt) { hqTick(dt); zsBar(); if (!ZS.off) zsHud(); }
function zsBar(show = true) {
  const q = show && hqBar(), on = !!q;
  let b = $('zCook');
  if (!b) { b = document.createElement('div'); b.id = 'zCook'; b.innerHTML = '<span></span><i><s></s></i>'; ($('hud') || document.body).appendChild(b); const st = document.createElement('style'); st.textContent = `#zCook{position:absolute;left:50%;top:84px;transform:translateX(-50%);width:min(420px,70vw);text-align:center;pointer-events:none;font:800 12px var(--font,system-ui);letter-spacing:.2em;color:#9aff9a;text-shadow:0 1px 4px #000}#zCook i{display:block;height:8px;margin-top:6px;background:rgba(0,0,0,.6);border:1px solid rgba(154,255,154,.5)}#zCook s{display:block;height:100%;width:0;background:linear-gradient(90deg,#2adf4a,#9aff6a);box-shadow:0 0 10px #2adf4a}`; document.head.appendChild(st); }
  b.style.display = on ? '' : 'none'; if (on) b.querySelector('span').textContent = q.t; if (on) b.querySelector('s').style.width = Math.round(q.k * 100) + '%';
}
// how far along the chapter is, as " (2/6)"
function zsExtra() { const n = ZS.done ? null : hqCount(); return n ? ` (${n[0]}/${n[1]})` : ''; }
// the line itself changes with the part of the chapter you are in
const zsGoal = () => { const ch = ZS_CHAPTERS[zsChapterNow()], n = hqSub(); return !ch ? '' : (n && ch.more && ch.more[n - 1]) || ch.goal; };
// the objective line on screen (top right)
function zsHud(force) {
  let h = $('zQuest');
  if (!h) { h = document.createElement('div'); h.id = 'zQuest'; ($('hud') || document.body).appendChild(h); const st = document.createElement('style'); st.textContent = `#zQuest{position:absolute;right:28px;top:200px;max-width:300px;text-align:right;pointer-events:none;font:700 12px var(--font,system-ui);letter-spacing:.12em;color:#dfe8d0;text-shadow:0 1px 4px #000;line-height:1.5}#zQuest b{display:block;color:#7adf6a;letter-spacing:.2em;font-size:11px}`; document.head.appendChild(st); }
  if (force === false || ZS.off) { h.innerHTML = ''; return; }
  const c = zsChapterNow(), ch = ZS_CHAPTERS[c];
  if (!ch) { h.innerHTML = ''; h._h = ''; return; }
  const extra = zsExtra();
  const html = typeof M !== 'undefined' && M && M.mode === 'zomb' ? `<b>${ZS_TEXT.title} · ${ch.name}</b>${zsGoal()}${extra}` : '';
  if (force || h._h !== html) { h._h = html; h.innerHTML = html; }
}
function zsComplete() {
  if (ZS.done) return; ZS.done = true; ZS.cook = 1;
  try { localStorage.setItem(ZS_TEXT.keyDone, 'done'); } catch (e) {}
  showBanner(ZS_TEXT.title, ZS_TEXT.doneSub);
  try { sfx.streak(); } catch (e) {}
  for (const p of ZPERKS) ZP.have.add(p.id); zpApply(); zpHud(true);
  const w = WEAPONS[G.cur]; if (w && Z.up) { Z.up.add(w.def.id); zombEquip(G.cur); }
  G.points += 5000; zsCheckChapter(); try { zstStory(); setTimeout(() => zwwGive((zqNow() || {}).reward || curMap), 4000); } catch (e) {}   // the map's wonder weapon is the reward
  setTimeout(() => zsDialog(ZS_END, () => showBanner(ZS_TEXT.cont, ZS_TEXT.contSub)), 1500);
}
// co-op: the host merges what everyone did; everyone else follows the host's flags, the boss's drop and the hold progress
function zsFromHost(H) {
  let ch = false;
  if (Array.isArray(H.qf)) for (const id of H.qf) if (typeof id === 'string' && id.length < 16 && !ZS.flags.has(id)) { ZS.flags.add(id); ch = true; }
  if (Array.isArray(H.qb) && !ZS.bloodItem && !zsHas('blood')) hqDropKeys(netNum(H.qb[0], -ARENA, ARENA), netNum(H.qb[1], -ARENA, ARENA), netNum(H.qb[2], -5, 20));
  if (typeof H.qc === 'number') ZS.cook = clamp(H.qc, -1, 1);
  if (ch) zsCheckChapter();
}
function zsFromPeer(R) {
  let ch = false;
  if (Array.isArray(R.pr && R.pr.qi)) for (const id of R.pr.qi) if (typeof id === 'string' && hqKnown(id) && !ZS.flags.has(id)) { ZS.flags.add(id); ch = true; }
  if (ch) zsCheckChapter();
}
// the intro, every game (any key or 6 seconds hides the title; the voices finish over gameplay)
function zsIntro() {
  if (ZS.off) { ZS.chapter = 0; return; }
  let o = $('zIntro'); if (!o) { o = document.createElement('div'); o.id = 'zIntro'; document.body.appendChild(o); const st = document.createElement('style'); st.textContent = `#zIntro{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(20,4,30,.75),rgba(0,0,0,.92));color:#e8e2d0;pointer-events:none;transition:opacity 1.2s;text-align:center}#zIntro b{font:900 54px Georgia,serif;letter-spacing:.12em;color:#7adf6a;text-shadow:0 0 30px rgba(90,223,106,.5)}#zIntro small{font:700 13px var(--font,system-ui);letter-spacing:.4em;margin-top:10px;color:#b06cff}#zIntro em{font:14px var(--font,system-ui);margin-top:26px;opacity:.6;font-style:normal;letter-spacing:.2em}`; document.head.appendChild(st); }
  o.innerHTML = `<small>${ZS_TEXT.place}</small><b>${ZS_TEXT.title}</b><small>${zsDoneEver() ? 'STORY COMPLETE · PLAY IT AGAIN' : ZS_TEXT.introSub}</small><em>${ZS_TEXT.introEm}</em>`;
  o.style.opacity = 1; o.style.display = '';
  const hide = () => { o.style.opacity = 0; setTimeout(() => { o.style.display = 'none'; }, 1300); removeEventListener('keydown', hide); };
  addEventListener('keydown', hide); setTimeout(hide, 6000);
  // the opening scene plays the first time you play this map; the chapter 1 briefing comes after round 1, not on top of it
  let first = false; try { first = !localStorage.getItem(ZS_TEXT.keyDone + '.intro'); localStorage.setItem(ZS_TEXT.keyDone + '.intro', '1'); } catch (e) {}
  ZS.scene0 = true;
  if (first) setTimeout(() => { try { if (M.mode === 'zomb') zsDialog(ZS_INTRO, () => zsCheckChapter()); } catch (e) {} }, 1200);
  ZS.chapter = -1; setTimeout(() => { if (ZS.chapter < 0) { ZS.chapter = 0; zsHud(true); } }, 1300);
}
