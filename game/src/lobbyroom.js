/* ================================================================== THE BACK ROOM LOBBY (1.2.147)
   The owner sent two lobby pictures from other games (a list of options on the left with a map card and a ranked
   roster on the right; a top tab strip, your character standing in the middle with the squad round them and a big
   READY block in the corner) and asked for the lobbies to match the back room. Our own layout and art:
   - THE ROOM: menuroom.js now also shows for the lobby (MD.lob / MD.vk; the camera glides from the TVs to the floor in
     front of the grow-room door). Here we add a hanging grow lamp (a SpotLight with a shadow), a rubber mat with a
     green ring, and your soldier holding your class's primary (camo + attachments); in a party the others stand beside
     you, empty spots show "+ INVITE" while you are online. Name tags are DOM, projected on the heads.
   - THE PANELS: every lobby (MP, ZOMBIES, LAST TOKE, HORDE) is the same #lobby markup, so one style sheet restyles them:
     transparent screen with dark edges, the tab strip with LB / RB, a phosphor-green list on the left (the focused row
     is a full-width light bar), a map card under it (MP), the roster on the right, the PLAY block in the bottom right
     corner and a button-hint bar along the bottom.
   Only while S.menuStyle !== 'classic' (body.mdLob is set by menuroom.js).
   ================================================================== */
const LR = { built: false, sq: [], tags: [], plus: [], sig: '', gunSig: '', shotT: 0, shotI: 0, foot: '' };
const LR_SLOTS = [[0.32, -4.3, 0], [-0.55, -4.05, 0.3], [1.2, -4.3, -0.28], [-1.3, -4.6, 0.45]];   // x, z, turn (you in the middle)
const LR_POS = new THREE.Vector3();

function lrBuild() {
  LR.built = true;
  const g = new THREE.Group(); LR.g = g; MD.g.add(g);
  const M = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m || 0 }, o || {}));
  // the hanging grow lamp: a dished reflector on two chains, a warm bulb face
  const fx = new THREE.Group(); fx.position.set(LR_SLOTS[0][0], 2.66, LR_SLOTS[0][1]); g.add(fx);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.36, 0.2, 32, 1, true), M(0x2a2c2d, 0.45, 0.85, { side: THREE.DoubleSide })); fx.add(shade);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20), M(0x1d1e1f, 0.6, 0.7)); cap.position.y = 0.12; fx.add(cap);
  LR.bulb = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false })); LR.bulb.rotation.x = Math.PI / 2; LR.bulb.position.y = -0.06; fx.add(LR.bulb);
  for (const dx of [-0.08, 0.08]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.66, 6), M(0x777a7c, 0.4, 0.9)); ch.position.set(dx, 0.48, 0); fx.add(ch); }
  LR.spot = new THREE.SpotLight(0xffe7c4, 0, 6.5, 0.62, 0.7, 2); LR.spot.position.set(LR_SLOTS[0][0], 2.58, LR_SLOTS[0][1]); g.add(LR.spot);
  LR.spot.target.position.set(LR_SLOTS[0][0], 0, LR_SLOTS[0][1] + 0.05); g.add(LR.spot.target);
  LR.spot.castShadow = true; LR.spot.shadow.mapSize.set(1024, 1024); LR.spot.shadow.bias = -0.0008; LR.spot.shadow.normalBias = 0.02; LR.spot.shadow.radius = 4; LR.spot.shadow.camera.near = 0.3; LR.spot.shadow.camera.far = 4; LR.spot.shadow.camera.layers.enable(MD_L);
  LR.fill = new THREE.PointLight(0x9cc8ff, 0, 4, 2); LR.fill.position.set(0.3, 1.7, -2.4); g.add(LR.fill);   // a cool fill from the TVs so the faces are not black
  // the mat: black rubber with drain holes and a green strip round it
  const mc = mdCanvas(256, 256, (x, w, h) => { x.fillStyle = '#121313'; x.fillRect(0, 0, w, h); x.fillStyle = '#060606'; for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) { x.beginPath(); x.arc(9 + i * 18.3, 9 + j * 18.3, 4.2, 0, 7); x.fill(); } });
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.8, 0.03, 48), M(0xffffff, 0.92, 0, { map: mc })); mat.position.set(LR_SLOTS[0][0], 0.015, LR_SLOTS[0][1]); mat.receiveShadow = true; g.add(mat);
  LR.ring = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.012, 8, 72), new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false })); LR.ring.rotation.x = Math.PI / 2; LR.ring.position.set(LR_SLOTS[0][0], 0.032, LR_SLOTS[0][1]); g.add(LR.ring);
  // soft contact shadows under every slot
  const sc = mdCanvas(128, 128, (x, w, h) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  LR.blobs = LR_SLOTS.map(([x, z]) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: sc, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.036, z); b.visible = false; g.add(b); return b; });
  g.traverse(o => o.layers.set(MD_L));
  g.visible = false;
}

function lrSquad() {
  const me = ((typeof NET !== 'undefined' && NET.nick) || 'YOU').toUpperCase();
  let mem = [{ name: me, me: 1 }];
  try { if (NET.app && typeof partyMembers === 'function') { const pm = partyMembers(); if (pm && pm.length) mem = pm.slice().sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0)).map(m => ({ name: String(m.name || '').toUpperCase(), me: m.me, lead: m.lead })); } } catch (e) {}
  return mem.slice(0, LR_SLOTS.length);
}
function lrSoldier(i) {
  const rig = cloneSoldier(['rifleman', 'scout', 'heavy', 'rifleman'][i] || 'rifleman');
  const e = { rig, group: rig.root, aim: 0, phase: i * 1.7, phase0: i * 2.3 + 0.4, flinch: 0, crouchK: 0, holding: false, reloadT: 0, los: false, crouchy: false, flashT: 0, slot: i };
  rig.root.rotation.order = 'YXZ'; LR.g.add(rig.root);
  return e;
}
function lrLayers(o) { o.traverse(c => { c.layers.set(MD_L); if (c.isMesh) { c.castShadow = !c.userData.hitbox; c.receiveShadow = true; c.frustumCulled = false; } }); }
function lrGun(e, mine) {
  try {
    let def, atts = {}, camo = null;
    if (mine) { const c = activeClass(); def = ARM[c.p]; atts = Object.assign({}, (typeof ATTS !== 'undefined' && ATTS[def.id]) || {}); camo = typeof camoFor === 'function' ? camoFor(def.id) : null; }
    else { const L = ARMORY.filter(d => d.cat === 'ar' || d.cat === 'smg' || d.cat === 'lmg'); def = L[(e.slot * 7) % L.length] || ARMORY[0]; }
    const sig = def.id + JSON.stringify(atts) + camo;
    if (e.gunSig === sig) return; e.gunSig = sig;
    botGunVisual(e, def, atts, camo); lrLayers(e.group); MD.shN = Math.max(MD.shN || 0, 2);   // redraw the shadows once with the new gun
  } catch (err) {}
}
function lrDomTags(n) {
  while (LR.tags.length < n) { const d = document.createElement('div'); d.className = 'lr-tag'; document.body.appendChild(d); LR.tags.push(d); }
  LR.tags.forEach((d, i) => { if (i >= n) d.style.display = 'none'; });
}
function lrHideDom() { for (const d of LR.tags) d.style.display = 'none'; for (const d of LR.plus) d.style.display = 'none'; const f = document.getElementById('lrFoot'); if (f) f.style.display = 'none'; }
function lrProject(x, y, z) {
  LR_POS.set(x, y, z); MD.g.localToWorld(LR_POS); LR_POS.project(camera);
  return { x: (LR_POS.x * 0.5 + 0.5) * innerWidth, y: (-LR_POS.y * 0.5 + 0.5) * innerHeight, ok: LR_POS.z < 1 };
}
function lrOnlineLobby() {
  try { if (!NET.app) return false; if (typeof BRLOB !== 'undefined' && BRLOB.on) return BRLOB.net === 'on'; if ((typeof ZL !== 'undefined' && ZL.on) || (typeof HHL !== 'undefined' && HHL.on)) return false; return !!(MODES[LOBBY.mode] && MODES[LOBBY.mode].online); } catch (e) { return false; }
}

function lrTick(dt) {
  const on = typeof MD !== 'undefined' && MD.on && MD.built && !MD.failed;
  if (!on) { if (LR.g) LR.g.visible = false; lrHideDom(); return; }
  if (!LR.built) lrBuild();
  const k = MD.vk || 0, vis = k > 0.02;
  LR.g.visible = vis;
  const glow = Math.min(1, k * 1.2);
  LR.spot.intensity = 2.6 * glow; LR.fill.intensity = 0.55 * glow; LR.bulb.material.color.setRGB(0.95 * glow, 0.82 * glow, 0.6 * glow); LR.ring.material.color.setRGB(0.18 * glow, 0.95 * glow, 0.38 * glow);
  if (!vis) { lrHideDom(); return; }
  // the squad
  const sq = lrSquad(), sig = sq.map(m => m.name).join('|');
  if (sig !== LR.sig) { LR.sig = sig; while (LR.sq.length > sq.length) { const e = LR.sq.pop(); LR.g.remove(e.group); } while (LR.sq.length < sq.length) LR.sq.push(lrSoldier(LR.sq.length)); LR.sq.forEach(e => lrLayers(e.group)); MD.shN = Math.max(MD.shN || 0, 2); }
  LR.sq.forEach((e, i) => {
    lrGun(e, i === 0);
    const [x, z, turn] = LR_SLOTS[i]; e.group.position.set(x, 0, z); e.group.rotation.y = turn + Math.sin(MD.t * 0.4 + i) * 0.04;
    try { animEnemy(e, dt, 0); } catch (err) {}
    e.rig.head.rotation.y += Math.sin(MD.t * 0.27 + i * 2) * 0.18;   // looking round the room
  });
  LR.blobs.forEach((b, i) => { b.visible = i < LR.sq.length; });
  // name tags + invite spots
  const showDom = k > 0.85 && curScreen === 'lobby';
  lrDomTags(LR.sq.length);
  LR.sq.forEach((e, i) => { const d = LR.tags[i], m = sq[i], p = lrProject(LR_SLOTS[i][0], 2.08, LR_SLOTS[i][1]);
    if (!showDom || !p.ok) { d.style.display = 'none'; return; }
    const html = `<b>${m.name}</b><small>${m.lead ? '★ PARTY LEADER' : m.me ? (LR.sq.length > 1 ? 'YOU' : 'READY') : 'READY'}</small>`;
    if (d._h !== html) { d._h = html; d.innerHTML = html; } d.classList.toggle('me', !!m.me);
    d.style.display = 'block'; d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; });
  const nPlus = lrOnlineLobby() ? LR_SLOTS.length - LR.sq.length : 0;
  while (LR.plus.length < LR_SLOTS.length) { const d = document.createElement('button'); d.className = 'lr-plus'; d.innerHTML = '<i>+</i><small>INVITE</small>'; d.tabIndex = -1;
    d.onclick = () => { const i = document.getElementById('frCode'); if (i) { i.focus(); i.scrollIntoView({ block: 'nearest' }); } else if (typeof toast2 === 'function') toast2('INVITE FRIENDS FROM THE PARTY PANEL'); };
    document.body.appendChild(d); LR.plus.push(d); }
  LR.plus.forEach((d, j) => { const i = LR.sq.length + j, s = LR_SLOTS[i];
    if (!showDom || j >= nPlus || !s) { d.style.display = 'none'; return; }
    const p = lrProject(s[0], 1.05, s[1]); d.style.display = p.ok ? 'flex' : 'none'; d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; });
  // the map card cycles through the rotation
  LR.shotT -= dt; const card = document.querySelector('#lrMap .lr-shot');
  if (card && card.dataset.cyc && LR.shotT <= 0) { LR.shotT = 4; const L = lrShots(); if (L.length) { LR.shotI = (LR.shotI + 1) % L.length; card.style.backgroundImage = `url(${L[LR.shotI][1]})`; const n = document.querySelector('#lrMap .lr-mn'); if (n) n.textContent = L[LR.shotI][0]; } }
  lrFoot(showDom);
}
function lrShots() {   // [[map name, picture], ...] for the maps in the rotation
  if (LR.shots) return LR.shots;
  const out = []; try { for (const id of MAP_ORDER) { const m = MAPS[id], s = typeof MAPSHOTS !== 'undefined' && MAPSHOTS[id]; if (m && !m.hidden && !m.brOnly && s && s.length) out.push([m.name, s[0]]); } } catch (e) {}
  return (LR.shots = out);
}
function lrMapCard() {
  if (S.menuStyle === 'classic') return '';
  if ((typeof ZL !== 'undefined' && ZL.on) || (typeof BRLOB !== 'undefined' && BRLOB.on) || (typeof HHL !== 'undefined' && HHL.on)) return '';
  const d = MODES[LOBBY.mode] || {}, rot = d.online || !LOBBY.map || LOBBY.map === 'random' || !MAPS[LOBBY.map];
  let name, shot;
  if (rot) { const L = lrShots(), s = L[LR.shotI % Math.max(1, L.length)] || ['', '']; name = s[0]; shot = s[1]; }
  else { const m = MAPS[LOBBY.map], s = typeof MAPSHOTS !== 'undefined' && MAPSHOTS[LOBBY.map]; name = m.name; shot = s && s[0]; }
  return `<div class="lr-map" id="lrMap"><div class="lr-shot"${rot ? ' data-cyc="1"' : ''} style="${shot ? `background-image:url(${shot})` : ''}"></div>` +
    `<div class="lr-mt"><small>${rot ? (d.online ? 'MAP ROTATION' : 'RANDOM MAP') : 'MAP'}</small><b class="lr-mn">${name || ''}</b><span>${(d.name || '').replace(/^ONLINE /, '')}</span></div></div>`;
}
function lrFoot(show) {
  let f = document.getElementById('lrFoot');
  if (!f) { f = document.createElement('div'); f.id = 'lrFoot'; document.body.appendChild(f); }
  if (!show) { f.style.display = 'none'; return; }
  const pad = typeof inputMode !== 'undefined' && inputMode === 'pad', key = pad ? 'pad' : 'kb';
  if (LR.foot !== key) { LR.foot = key;
    const k = (a, t) => `<span><i>${a}</i>${t}</span>`;
    f.innerHTML = (pad ? k('A', 'SELECT') + k('B', 'BACK') + k('Y', 'PLAYLIST') + k('LB</i><i>RB', 'MODE') + k('START', 'PLAY') : k('CLICK', 'SELECT') + k('ESC', 'BACK') + k('Q', 'PLAYLIST')) + '<em>ASHFALL · BETA</em>'; }
  f.style.display = 'flex';
}

const _lrRender = renderLobby;
renderLobby = function () {
  const r = _lrRender.apply(this, arguments);
  try { const sel = document.getElementById('lobSel'), html = lrMapCard(); if (sel && html) sel.insertAdjacentHTML('beforeend', html); } catch (e) {}
  return r;
};
const _lrTick = tick;
tick = function (dt) { const r = _lrTick.apply(this, arguments); try { lrTick(dt); } catch (e) { reportError(e); } return r; };
window.LR_GET = () => LR;

(function lrStyle() {
  const st = document.createElement('style');
  st.textContent = `
body.mdLob #lobby{background:linear-gradient(90deg,rgba(2,4,3,.92) 0%,rgba(2,4,3,.66) 22%,rgba(2,4,3,0) 34%,rgba(2,4,3,0) 66%,rgba(2,4,3,.66) 78%,rgba(2,4,3,.92) 100%),linear-gradient(0deg,rgba(2,4,3,.9) 0,rgba(2,4,3,0) 16%),linear-gradient(180deg,rgba(2,4,3,.8) 0,rgba(2,4,3,0) 14%);backdrop-filter:none;-webkit-backdrop-filter:none;font-family:'Bahnschrift Condensed',Bahnschrift,'Arial Narrow',sans-serif}
body.mdLob #lobby .cod-top{background:none;border-bottom:0;padding-top:14px}
body.mdLob #lobby .cod-title small{color:#7dff9a;letter-spacing:.32em;text-shadow:0 0 10px rgba(110,255,150,.5)}
body.mdLob #lobby .cod-title b{color:#effff3;letter-spacing:.08em;text-shadow:0 0 16px rgba(140,255,180,.35)}
body.mdLob #lobby .cod-nav{display:flex;align-items:center;gap:2px;background:rgba(0,0,0,.5);border:1px solid rgba(140,255,180,.16);padding:3px 6px;border-radius:2px;width:max-content;max-width:100%}
body.mdLob #lobby .cod-nav::before,body.mdLob #lobby .cod-nav::after{content:'LB';font:700 11px/1 Bahnschrift,sans-serif;color:#0b1a10;background:#9fb3a5;border-radius:3px;padding:3px 5px;margin:0 6px}
body.mdLob #lobby .cod-nav::after{content:'RB'}
body:not(.padnav).mdLob #lobby .cod-nav::before,body:not(.padnav).mdLob #lobby .cod-nav::after{display:none}
body.mdLob #lobby .cod-tab{background:none;border:0;border-radius:2px;color:#b5cbbb;letter-spacing:.1em;padding:6px 12px;text-shadow:none}
body.mdLob #lobby .cod-tab:hover,body.mdLob #lobby .cod-tab:focus{background:#c9ffd7;color:#06140b;box-shadow:0 0 18px rgba(150,255,190,.45);outline:none}
body.mdLob #lobby .cod-lob{grid-template-columns:minmax(330px,440px) 1fr minmax(300px,410px);gap:2vw;padding:16px 2.4vw 96px}
body.mdLob #lobby .cod-roster{grid-column:3;grid-row:1}
body.mdLob #lobby .cod-lcol,body.mdLob #lobby.zl .cod-lcol{display:flex;flex-direction:column;gap:1px;background:linear-gradient(180deg,rgba(6,12,9,.78),rgba(4,8,6,.6));border:1px solid rgba(140,255,180,.14);border-left:3px solid rgba(125,255,154,.55);padding:8px 0;overflow:auto;max-height:calc(100vh - 230px);align-self:start;box-shadow:0 10px 40px rgba(0,0,0,.5)}
body.mdLob #lobby .cod-lcol>.cod-row,body.mdLob #lobby .cod-lcol .cod-row{background:none;border:0;border-radius:0;margin:0;padding:8px 18px 8px 20px;color:#dfeee4;box-shadow:none;position:relative;transition:background .08s}
body.mdLob #lobby .cod-row small{color:#6fdc8c;letter-spacing:.2em}
body.mdLob #lobby .cod-row b{color:#f2fff5;letter-spacing:.04em}
body.mdLob #lobby .cod-row span{color:#8ea596}
body.mdLob #lobby .cod-row:hover,body.mdLob #lobby .cod-row:focus,body.mdLob #lobby .cod-row:focus-within{background:linear-gradient(90deg,rgba(205,255,218,.97),rgba(205,255,218,.84));box-shadow:0 0 24px rgba(150,255,190,.3);outline:none}
body.mdLob #lobby .cod-row:hover *,body.mdLob #lobby .cod-row:focus *,body.mdLob #lobby .cod-row:focus-within *{color:#07170d!important;text-shadow:none}
body.mdLob #lobby .cod-row:focus::before,body.mdLob #lobby .cod-row:focus-within::before{content:'';position:absolute;left:-3px;top:0;bottom:0;width:5px;background:#7dff9a;box-shadow:0 0 12px #7dff9a}
body.mdLob #lobby .cod-row .arw{flex-wrap:nowrap}body.mdLob #lobby .cod-row .mini{width:auto;min-width:30px;padding:0 9px;font-size:12px;letter-spacing:.1em;white-space:nowrap;background:rgba(0,0,0,.35);border:1px solid rgba(140,255,180,.25);color:#c8ffd6}
body.mdLob #lobby .cod-row:hover .mini,body.mdLob #lobby .cod-row:focus-within .mini{background:rgba(0,0,0,.12);border-color:rgba(0,0,0,.3)}
body.mdLob #lobby .cod-play{position:fixed;right:2.4vw;bottom:58px;width:min(410px,31vw);z-index:4;display:flex;gap:6px;margin:0;grid-column:auto}
body.mdLob #lobby .cod-go{flex:1;min-height:92px;background:linear-gradient(180deg,#bfff86 0%,#86e652 100%)!important;color:#0a1606!important;border:0!important;border-radius:2px;opacity:1!important;padding:12px 20px;text-align:left;box-shadow:0 0 34px rgba(140,255,90,.32),inset 0 -5px 0 rgba(0,0,0,.18);letter-spacing:.04em}
body.mdLob #lobby .cod-go b{font-size:42px;line-height:1;color:#0a1606!important;text-shadow:none!important;letter-spacing:.05em}
body.mdLob #lobby .cod-go small,body.mdLob #lobby .cod-go span{color:#24461a!important;opacity:1;text-shadow:none!important}
body.mdLob #lobby .cod-go:hover,body.mdLob #lobby .cod-go:focus{filter:brightness(1.07);outline:3px solid #eaffd8;outline-offset:3px}
body.mdLob #lobby .cod-go[disabled]{background:linear-gradient(180deg,#39443c,#2b332d)!important;color:#93a197!important;box-shadow:none;filter:none!important}
body.mdLob #lobby .cod-go[disabled] b,body.mdLob #lobby .cod-go[disabled] small,body.mdLob #lobby .cod-go[disabled] span{color:#a8b5ab!important}
body.mdLob #lobby .cod-arrow{width:56px;background:rgba(0,0,0,.65);color:#c8ffd6;border:1px solid rgba(140,255,180,.3);border-radius:2px}
body.mdLob #lobby .cod-arrow:hover,body.mdLob #lobby .cod-arrow:focus{background:#c9ffd7;color:#06140b}
body.mdLob #lobby .cod-roster{background:linear-gradient(180deg,rgba(6,12,9,.78),rgba(4,8,6,.6));border:1px solid rgba(140,255,180,.14);border-right:3px solid rgba(125,255,154,.55);padding:10px 12px;max-height:calc(100vh - 300px);overflow:auto;align-self:start;box-shadow:0 10px 40px rgba(0,0,0,.5)}
body.mdLob #lobby .ros-h span,body.mdLob #lobby .ros-team .tn{color:#6fdc8c;letter-spacing:.2em}
body.mdLob #lobby .ros-h b{color:#f2fff5}
body.mdLob #lobby .ros-team{background:none;border:0;box-shadow:none}
body.mdLob #lobby .ros-team .tn{border-bottom:1px solid rgba(140,255,180,.16);padding-bottom:3px;margin-bottom:3px}
body.mdLob #lobby .ros-p{display:flex;align-items:center;gap:10px;padding:5px 10px;margin:0 0 2px;background:rgba(255,255,255,.035);border:0;border-left:3px solid var(--tc,#335a40);border-radius:0;color:#e6efe8;letter-spacing:.04em}
body.mdLob #lobby .ros-p:nth-child(even){background:rgba(255,255,255,.065)}
body.mdLob #lobby .ros-p .lv{order:3;margin-left:auto;min-width:26px;text-align:center;background:rgba(125,255,154,.12);border:1px solid rgba(125,255,154,.35);color:#bfffcf;border-radius:2px;font-size:12px;padding:1px 5px}
body.mdLob #lobby .ros-p em{order:2;color:#6fdc8c;font-style:normal;font-size:11px;letter-spacing:.14em}
body.mdLob #lobby .ros-p.me{color:#ffdc8f;background:rgba(255,210,120,.09)}
body.mdLob #lobby .ros-info{color:#9fb5a6;background:none;border:0}
body.mdLob #lobby .ros-info b{color:#f2fff5}
body.mdLob #lobby .cod-foot{display:none}
body.mdLob #lobby .cod-card{background:rgba(0,0,0,.45);border:1px solid rgba(140,255,180,.16)}
.lr-map{margin:8px 12px 4px;border:1px solid rgba(140,255,180,.2);background:#000;position:relative;flex:none}
.lr-shot{height:150px;background:#0b0f0d center/cover no-repeat;filter:saturate(.9) contrast(1.06);transition:background-image .4s}
.lr-shot::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px),linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,0) 55%)}
.lr-mt{position:absolute;left:12px;right:12px;bottom:8px;z-index:1;display:block}.lr-mt>*{display:block;margin:0;line-height:1.15}
.lr-mt small{font-size:10px;letter-spacing:.24em;color:#7dff9a}
.lr-mt b{font-size:22px;letter-spacing:.06em;color:#fff;line-height:1.05}
.lr-mt span{font-size:12px;letter-spacing:.12em;color:#b8c9bd}
.lr-tag{position:fixed;z-index:6;transform:translate(-50%,-100%);pointer-events:none;text-align:center;font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif;display:none}
.lr-tag b{display:block;font-size:20px;letter-spacing:.06em;color:#fff;text-shadow:0 2px 8px #000,0 0 14px rgba(0,0,0,.8)}
.lr-tag small{display:inline-block;margin-top:2px;font-size:11px;letter-spacing:.2em;color:#06140b;background:#9dffb2;padding:1px 7px;border-radius:2px}
.lr-tag.me small{background:#ffd88a}
.lr-plus{position:fixed;z-index:6;transform:translate(-50%,-50%);display:none;flex-direction:column;align-items:center;gap:2px;background:rgba(0,0,0,.35);border:1px dashed rgba(170,255,200,.5);color:#c8ffd6;padding:10px 14px;cursor:pointer;font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif}
.lr-plus i{font-style:normal;font-size:30px;line-height:1}.lr-plus small{font-size:10px;letter-spacing:.24em}
.lr-plus:hover{background:rgba(200,255,215,.9);color:#06140b}
#lrFoot{position:fixed;left:0;right:0;bottom:0;z-index:6;height:42px;display:none;align-items:center;gap:22px;padding:0 2.4vw;background:linear-gradient(0deg,rgba(0,0,0,.85),rgba(0,0,0,.55));border-top:1px solid rgba(140,255,180,.16);font-family:'Bahnschrift Condensed',Bahnschrift,sans-serif;font-size:14px;letter-spacing:.14em;color:#c9d8cd;pointer-events:none}
#lrFoot span{display:flex;align-items:center;gap:7px}
#lrFoot i{font-style:normal;font-size:11px;color:#06140b;background:#c9d8cd;border-radius:10px;padding:2px 7px;min-width:12px;text-align:center}
#lrFoot em{margin-left:auto;font-style:normal;color:#6f8a77;font-size:12px}
@media (max-width:1100px){body.mdLob #lobby .cod-lob{grid-template-columns:minmax(280px,360px) 1fr}body.mdLob #lobby .cod-roster{grid-column:1;grid-row:auto}}
`;
  document.head.appendChild(st);
})();
