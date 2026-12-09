/* ================================================================== 1.2.177 KILLCAM REPLAY (owner: "make sure the kill cam actually shows your death")
   The killcam used to show the killer aiming at an empty spot with a red YOU marker. Now it REPLAYS the last ~2.4 s before
   you died from over the killer's shoulder: your own soldier (your look from EDIT SOLDIER, your class gun with its
   camo) moves exactly as you did (from the play-of-the-game recording POTG.buf), the killer moves where he was, his gun
   fires at you in the last half second (flashes, tracers, shots), you get hit and fall (a ragdoll when RAGDOLLS is on),
   then the old killcam push-in on your body. Without a recording (tests with no rendering, right after a spawn) it
   falls back to the old killcam. FX180.len = replay length, FX180_OFF turns it off. */
const FX180 = { len: 2.4, me: null, last: null };
function fx180Ghost() {
  const l = typeof splLook === 'function' ? splLook() : { b: 0 }, type = (typeof SPL_BODY !== 'undefined' && SPL_BODY[l.b]) || 'rifleman';
  let o = null;
  try { o = makeEnemy(type, 0, 0); } catch (e) { o = null; }
  if (!o) return null;
  Object.assign(o, { aim: 0.6, phase: 0, phase0: 0, holding: true, crouchK: 0, last: null, fallT: -1, fx180: true, spawnProt: 0, flashT: 0, flinch: 0, name: 'YOU' });
  try { if (typeof splApply === 'function') splApply(o, l, type); } catch (e) {}
  try {
    const c = activeClass(), cur = G.cur | 0, gid = cur === 1 ? c.s : (c.only || c.p), def = ARM[gid] || ARM[c.p] || ARMORY.find(d => d.cat === 'ar');
    const atts = Object.assign({}, (typeof ATTS !== 'undefined' && ATTS[def.id]) || {}), camo = typeof camoFor === 'function' ? camoFor(def.id) : null;
    try { botApplyGun(o, def, atts); } catch (e) {}
    botGunVisual(o, def, atts, camo);
  } catch (e) {}
  if (o.p8b) o.p8b.visible = false;
  o.rig.root.traverse(c => { if (c.isMesh && c.name === 'skin') c.frustumCulled = false; });
  return o;
}
function fx180Drop(o) { if (!o) return; try { if (!dying.some(d => d.e === o)) scene.remove(o.group); } catch (e) {} }
const fx180Ang = (x, y, k) => { let d = y - x; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return x + d * k; };
{ const _sd = startDeathCam; startDeathCam = function () {
    const r = _sd.apply(this, arguments);
    try {
      const dc = G.dc; fx180Drop(FX180.me); FX180.me = null;
      const B = POTG && POTG.buf;
      if (!window.FX180_OFF && dc && dc.kcT > 0 && dc.killer && B && B.length >= 4 && !POTG.play) {
        const tEnd = B[B.length - 1].t, fr = B.filter(f => f.t >= tEnd - FX180.len);
        const kk = POTG.keys.get(dc.killer.entry || dc.killer);
        if (fr.length >= 4 && tEnd - fr[0].t > 0.8) {
          const me = fx180Ghost();
          if (me) {
            FX180.me = me;
            dc.rp = { t: 0, len: tEnd - fr[0].t, t0: fr[0].t, frames: fr, fi: 0, me, kk, E0: dc.E.clone(), nextShot: 0, done: false, shots: 0 };
            fx180Pose(dc, 0);
          }
        }
      }
      FX180.last = dc && dc.rp ? { len: dc.rp.len, n: dc.rp.frames.length, kk: dc.rp.kk } : null;
    } catch (e) { try { reportError(e); } catch (er) {} }
    return r;
}; }
// put both of them where they were at replay time T (seconds from its start)
function fx180Pose(dc, dt) {
  const R = dc.rp, F = R.frames, T = R.t0 + R.t, me = R.me;
  while (R.fi < F.length - 2 && F[R.fi + 1].t <= T) R.fi++;
  const a = F[R.fi], b = F[Math.min(R.fi + 1, F.length - 1)], k = b.t > a.t ? clamp((T - a.t) / (b.t - a.t), 0, 1) : 0;
  const x = lerp(a.p[0], b.p[0], k), y = lerp(a.p[1], b.p[1], k), z = lerp(a.p[2], b.p[2], k), eye = lerp(a.p[5], b.p[5], k);
  const sp = me.last && dt > 0 ? Math.hypot(x - me.last[0], z - me.last[1]) / dt : 0; me.last = [x, z];
  me.group.visible = true; me.group.position.set(x, y, z);
  me.group.rotation.set(0, fx180Ang(a.p[3], b.p[3], k) + Math.PI, 0);
  me.crouchK = clamp((1.62 - eye) / 0.55, 0, 1); me.aim = lerp(a.ads ? 1 : 0.55, b.ads ? 1 : 0.55, k);
  if (a.sh) { me.flashT = 0.05; if (me.rig.flash) me.rig.flash.visible = true; }
  try { animEnemy(me, Math.max(dt, 1 / 60), Math.min(6, sp)); } catch (e) {}
  // the killer where he was then (if he was recorded)
  if (R.kk !== undefined) {
    const ea = a.e.find(q => q[0] === R.kk), eb = (b.e.find(q => q[0] === R.kk)) || ea;
    if (ea) dc.kcPos = { x: lerp(ea[1], eb[1], k), y: lerp(ea[2], eb[2], k), z: lerp(ea[3], eb[3], k) };
  }
  dc.E.set(x, y + eye, z);
}
function fx180Fire(dc) {
  const R = dc.rp, e = dc.killer; if (!e || !e.rig) return;
  const from = typeof enemyMuzzle === 'function' ? enemyMuzzle(e, new THREE.Vector3()) : e.group.position.clone().setY(e.group.position.y + 1.4);
  const to = new THREE.Vector3(dc.E.x, dc.E.y - 0.45 + rnd(-0.12, 0.12), dc.E.z);
  addTracer(from, to, 0.06, 0.024);
  e.flashT = 0.06; if (e.rig.flash) { e.rig.flash.visible = true; e.rig.flash.material.rotation = rnd(0, 6.28); }
  try { enemyFlashLight.position.copy(from); enemyFlashLight.intensity = 3.2; enemyFlashLight.userData.t = 0.05; } catch (er) {}
  try { sfx.enemy(at(e.group.position.x, e.group.position.z, 20)); } catch (er) {}
  R.me.flinch = 1; R.shots++;
}
function fx180Die(dc) {
  const R = dc.rp, me = R.me; R.done = true;
  const k = dc.killer, dir = new THREE.Vector3(me.group.position.x - (k ? k.group.position.x : me.group.position.x), 0, me.group.position.z - (k ? k.group.position.z : me.group.position.z - 1));
  if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
  const head = !!(G.lastHead || (M && M.me && M.me.lastHead));
  const dd = { e: me, t: 0, boom: G.killer === 'grenade', dx: dir.x, dz: dir.z, head, a: [rnd(0.5, 1.4), rnd(0.5, 1.4), rnd(-0.4, 0.4), rnd(-0.4, 0.4)] };
  if (S.ragdoll) { try { dd.rd = makeRagdoll(me, dir, false, head); } catch (err) { dd.rd = null; } }
  dying.push(dd); if (me.rig.flash) me.rig.flash.visible = false;
  dc.E.copy(R.E0);   // the push-in that follows looks at where you went down
}
{ const _ud = updateDeathCam; updateDeathCam = function (dt) {
    const dc = G.dc;
    if (dc && dc.rp && !dc.rp.done && dc.kcT > 0) {
      const R = dc.rp, left = R.len - R.t;
      const step = dt * (left < 0.5 ? 0.45 : 1);   // the last half second in slow motion
      R.t = Math.min(R.len, R.t + step);
      fx180Pose(dc, step);
      if (left < 0.62 && R.t >= R.nextShot) { fx180Fire(dc); R.nextShot = R.t + 0.11; }
      killcamView(dc, 0);
      if (R.t >= R.len) fx180Die(dc);
      return;
    }
    return _ud.apply(this, arguments);
}; }
// the red YOU marker is only for a killcam with no replay (your body is there to see now)
{ const _ky = kcYou; kcYou = function (dc) { if (dc && dc.rp) return _ky.call(this, null); return _ky.apply(this, arguments); }; }
{ const _fd = finishDeath; finishDeath = function () { try { const dc = G.dc; if (dc && dc.rp && !dc.rp.done) fx180Drop(dc.rp.me); } catch (e) {} return _fd.apply(this, arguments); }; }
{ const _lg = leaveGame; leaveGame = function () { try { fx180Drop(FX180.me); FX180.me = null; } catch (e) {} return _lg.apply(this, arguments); }; }
window.FX180_GET = () => ({ FX180, rp: G.dc && G.dc.rp ? { t: G.dc.rp.t, len: G.dc.rp.len, done: G.dc.rp.done, shots: G.dc.rp.shots, me: G.dc.rp.me ? [G.dc.rp.me.group.position.x, G.dc.rp.me.group.position.y, G.dc.rp.me.group.position.z] : null } : null });
