/* ================================================================== MUNCHIES and the zombies story, the part that moves (1.2.223; the props are in
   map_munch_story.js). In your own game only, nothing goes online and nothing gives points.
     THE FREEZER   somebody knocks on the lid while you are near (three to five thumps, then a pause)
     THE SCARECROW turns to face you, only while you are not looking (the Maui Wowie one did the same)
     SIX TAPES     USE at a recorder plays it in the survivors' voices with subtitles; which ones you heard is kept in ashfall.ztapes.munchies */
const MST = { heard: null, wait: 5, hits: 0, next: 0, lid: 0, useH: false, map: null, knocks: 0, turns: 0 };
function mstLoad() { if (!MST.heard) { MST.heard = new Set(); try { for (const i of JSON.parse(localStorage.getItem('ashfall.ztapes.munchies') || '[]')) if (i >= 0 && i < 6) MST.heard.add(i | 0); } catch (e) {} } return MST.heard; }
function mstPlay(t) {
  if (ZS.playing) return; const h = mstLoad(); h.add(t.i); try { localStorage.setItem('ashfall.ztapes.munchies', JSON.stringify([...h])); } catch (e) {}
  try { tone(1200, 0.05, 0.08, 'square'); burst(0.3, 3000, 0.04, 'highpass'); } catch (e) {}
  showBanner(t.title, h.size >= 6 ? 'all six tapes found · now you know why the last bus stopped here' : `tape ${h.size} of 6 found`); zsDialog(t.lines);
}
function mstKnock(o) {        // a fist on the inside of a steel lid
  tone(92, 0.12, 0.34, 'sine', 48, o); burst(0.07, 420, 0.3, 'lowpass', o); burst(0.035, 2400, 0.05, 'bandpass', o); MST.lid = 1; MST.knocks++;
}
function mstTick(dt) {
  if (curMap !== 'munchies' || !G || G.state !== 'playing' || !MNS.freezer) { MST.map = null; return; } if (MST.map !== MNS.freezer) { MST.map = MNS.freezer; MST.wait = 4; MST.hits = 0; MST.lid = 0; }
  const f = MNS.freezer, c = MNS.crow, py = P.y || 0;
  // the freezer
  const near = Math.hypot(P.x - f.x, P.z - f.z), same = Math.abs(py - (f.y - 0.87)) < 2;
  if (MST.hits > 0) { MST.next -= dt; if (MST.next <= 0) { MST.hits--; MST.next = MST.hits === 1 ? 0.62 : 0.34; try { mstKnock(at(f.x, f.z, 3.2)); } catch (e) {} } }
  else if (same && near < 11) { MST.wait -= dt * (near < 3 ? 1.7 : 1); if (MST.wait <= 0) { MST.wait = 9 + (MST.knocks * 7) % 8; MST.hits = 3 + MST.knocks % 3; MST.next = 0; } }
  if (MST.lid > 0) { MST.lid = Math.max(0, MST.lid - dt * 6); f.g.position.y = f.y + Math.sin(MST.lid * Math.PI) * 0.022; f.g.rotation.x = Math.sin(MST.lid * Math.PI) * 0.012 * (MST.hits % 2 ? 1 : -1); }
  // the scarecrow: only when he is out of your view
  if (c) { const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz); if (d < 26 && d > 0.6) { const e = camera.matrixWorld.elements, vx = -e[8], vz = -e[10], vl = Math.hypot(vx, vz) || 1, look = (vx * -dx + vz * -dz) / (vl * d); if (look < 0.45) { const yaw = Math.atan2(dx, dz); if (Math.abs(yaw - c.yaw) > 0.04) { c.yaw = yaw; c.g.rotation.y = yaw; MST.turns++; } } } }
  // the tapes
  const use = (typeof kb === 'function' && kb('use')) || (typeof pad !== 'undefined' && pad.use);
  if (!G.interactTxt && !ZS.playing) for (const t of MNS.tapes) if (Math.hypot(P.x - t.x, P.z - t.z) < 1.35 && t.y - py > -0.4 && t.y - py < 1.7) { G.interactTxt = `${t.title.split(' · ')[1]} · PRESS ${actName('use')} TO LISTEN`; showMsgOnce(G.interactTxt); if (use && !MST.useH) mstPlay(t); break; }
  MST.useH = !!use;
}
{ const _t = tick; tick = function (dt) { const r = _t.apply(this, arguments); try { mstTick(dt); } catch (e) { if (!MST.err) { MST.err = 1; console.warn('munchstory', e); } } return r; }; }
window.MST_GET = () => ({ MST, MNS });
