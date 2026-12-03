/* ================================================================== BULK CASES (1.2.132, the owner: "change the loot boxes ... just
   buying flower packs like real dispensaries ... a case of packs with lower odds, but cheaper and you get more. It's a bulk buy.")
   The three loot boxes are replaced on the PACKS tab by four bulk CASES named after dispensary weights. Every pack in a case
   rolls with the old STANDARD box odds (lower than the premium packs, duplicates possible and they pay DZ back), the price per
   pack drops the bigger the case, and the bigger cases guarantee one good pull:
     THE EIGHTH   3 packs   1,200 DZ (400 a pack)
     THE QUARTER  7 packs   2,400 DZ (343 a pack)   one RARE or better guaranteed
     THE HALF    15 packs   4,500 DZ (300 a pack)   one EPIC or better guaranteed
     THE ZIP     32 packs   8,000 DZ (250 a pack)   one LEGENDARY guaranteed
   Each pack is a normal box roll through openBox (so everything a box could give still can, with the same rules), on hidden
   box ids 'bulk' / 'bulk1'..'bulk3' that cost 0 (the case is paid once). Opening: the case overlay #bkOv shows the case, CLICK ->
   the flaps open and every pack flips over one by one, lowest rarity first, the best last; a summary (NEW / DUPLICATES +DZ) and
   EQUIP BEST. Battle-pass box tokens (PROG.tok) still open from here (FREE PACKS FROM THE PASS, actions rw-tok-*). */
const BULK = [
  { id: 'eighth', name: 'THE EIGHTH', w: '3.5 G', n: 3, cost: 1200, g: 0, col: '#9fd07a' },
  { id: 'quarter', name: 'THE QUARTER', w: '7 G', n: 7, cost: 2400, g: 1, col: '#4aa3ff' },
  { id: 'half', name: 'THE HALF', w: '14 G', n: 15, cost: 4500, g: 2, col: '#b36bff' },
  { id: 'zip', name: 'THE ZIP', w: '28 G', n: 32, cost: 8000, g: 3, col: '#ffb02e' },
];
const BKV = { res: null, ov: null };
// hidden box definitions: 'bulk' = the STANDARD odds; 'bulk<g>' = that rarity or better (same proportions, the rest unchanged)
(() => { const o = BOXES[0].odds; BOXK.bulk = { id: 'bulk', name: 'CASE', cost: 0, odds: o.slice(), col: '#9aa3a9' };
  for (let g = 1; g <= 3; g++) { const odds = o.map((v, i) => i < g ? 0 : v), main = odds.slice(g, 4).reduce((a, b) => a + b, 0), want = 100 - odds[4] - odds[5]; for (let i = g; i < 4; i++) odds[i] = odds[i] / main * want; BOXK['bulk' + g] = { id: 'bulk' + g, name: 'CASE', cost: 0, odds, col: '#9aa3a9' }; } })();
const bkPer = c => Math.round(c.cost / c.n);
function bkBuy(id) {
  const C = BULK.find(c => c.id === id); if (!C || PROG.dz < C.cost) return; PROG.dz -= C.cost;
  const res = []; for (let i = 0; i < C.n; i++) { const r = openBox(i === C.n - 1 && C.g ? 'bulk' + C.g : 'bulk'); if (r) res.push(r); }
  saveProg(); bkShow(C, res);
}
function bkJar() { try { return sj3Snap('jar'); } catch (e) { return ''; } }
function bkLabel(M, C) { if (M && M.setLabel) M.setLabel(C.name, C.n + ' PACKS · ' + C.w, C.col); }
function bkCaseImg(C) { try { return sj3Snap('case', null, 'case_' + C.id, M => bkLabel(M, C)); } catch (e) { return ''; } }
function bkArt(C) { const c = bkCaseImg(C); if (c) return `<div class="bk-art bk-3d" style="--bc:${C.col}"><img src="${c}" alt=""><i class="bk-sz">${C.n} PACKS</i></div>`;
  const u = bkJar(), k = Math.min(5, 1 + C.g + (C.n > 10 ? 1 : 0));
  return `<div class="bk-art" style="--bc:${C.col}">${u ? `<div class="bk-jars">${Array.from({ length: k }, (_, i) => `<img src="${u}" alt="" style="--i:${i - (k - 1) / 2}">`).join('')}</div>` : ''}<div class="bk-box"><span class="bk-flap"></span><b>${C.name}</b><small>${C.n} PACKS · ${C.w}</small><i>BULK</i></div></div>`; }
function bkPkg(it, i) { try { const p = pkgFor(it), u = pkgUrl(p.type, (p.seed + (i | 0) * 5) % 97); return `<div class="bko-pk" data-pk="${p.type}"><img class="pb" src="${u}" alt=""><img class="pt" src="${u}" alt=""></div>`; } catch (e) { return '<i></i>'; } }
function bkHtml() {
  const tok = BOXES.filter(b => PROG.tok && PROG.tok[b.id] > 0);
  return `<div class="bk"><div class="bk-h"><small>BULK CASES · BUY IN BULK LIKE THE DISPENSARY</small><span>MORE PACKS FOR LESS DZ A PACK · LOWER ODDS THAN THE PREMIUM PACKS · DUPLICATES PAY DZ BACK (${RAR.slice(0, 4).map(r => r.refund.toLocaleString()).join(' / ')})</span></div>
<div class="bk-row">${BULK.map(C => `<div class="bk-c" style="--bc:${C.col}">${bkArt(C)}<div class="bk-t"><b>${C.name}</b><span class="bk-n">${C.n} PACKS</span><span class="bk-per">${bkPer(C)} DZ A PACK${C.id !== 'eighth' ? ` · SAVE ${Math.round((1 - bkPer(C) / bkPer(BULK[0])) * 100)}%` : ''}</span>
<span class="bk-g">${C.g ? `1 ${RAR[C.g].name}${C.g < 3 ? ' OR BETTER' : ''} GUARANTEED` : 'STARTER SIZE'}</span></div><button class="sh-b" data-act="rw-bk-${C.id}"${PROG.dz < C.cost ? ' disabled' : ''}>BUY · ${dzIcon()}${C.cost.toLocaleString()}</button></div>`).join('')}</div>
<div class="bk-odds">EVERY PACK IN A CASE: ${[0, 1, 2, 3].map(r => `<span style="color:${RAR[r].col}">${RAR[r].name} ${BOXES[0].odds[r]}%</span>`).join(' · ')}</div>
${tok.length ? `<div class="bk-tok"><small>FREE PACKS FROM THE PASS</small>${tok.map(b => `<button class="btn primary" data-act="rw-tok-${b.id}">OPEN ${b.name} · ${PROG.tok[b.id]} LEFT</button>`).join('')}</div>` : ''}</div>`;
}
// the case opening
function bkShow(C, res) {
  const old = $('bkOv'); if (old) old.remove(); const order = res.map((r, i) => ({ r, i })).sort((a, b) => a.r.it.r - b.r.it.r || a.i - b.i).map(o => o.r); BKV.res = order; BKV.C = C;
  let bk3 = false; try { bk3 = !!sj3Build(); } catch (e) {} BKV.d3 = bk3;
  const best = bkBest(order), dupN = order.filter(r => r.dup).length, dz = order.reduce((a, r) => a + (r.refund || 0), 0), u = bkJar(), big = C.n > 15;
  const ov = document.createElement('div'); ov.id = 'bkOv'; ov.style.setProperty('--bc', C.col);
  ov.innerHTML = `<div class="bko-in"><small>${C.name} · ${C.n} PACKS</small><button class="bko-case" data-act="rw-bk-crack">${bk3 ? '<canvas class="bk3c" width="1400" height="1000"></canvas>' : bkArt(C)}</button><div class="bko-tip">CLICK THE CASE TO OPEN IT</div>
<div class="bko-grid${big ? ' bkbig' : ''}">${order.map((r, i) => `<div class="bko-p" style="--rc:${RAR[r.it.r].col};--d:${i}"><div class="bko-f">${bkPkg(r.it, i)}</div><div class="bko-b"><img src="${swatchUrl(r.it.id)}" alt=""><b>${r.it.name}${r.gun && ARM[r.gun] ? ' · ' + ARM[r.gun].name : ''}</b><small>${r.it.sprout ? 'GREEN SPROUT' : RAR[r.it.r].name}${r.dup ? ` · +${r.refund} DZ` : ' · NEW'}</small></div></div>`).join('')}</div>
<div class="bko-sum hide"><span><b>${order.length - dupN}</b> NEW</span><span><b>${dupN}</b> DUPLICATE${dupN === 1 ? '' : 'S'} · +${dz.toLocaleString()} DZ</span><span>BEST: <b style="color:${RAR[best.it.r].col}">${best.it.name}</b></span>
<div class="bko-acts">${best.dup ? '' : '<button class="btn primary" data-act="rw-bk-eq">EQUIP BEST</button>'}<button class="btn" data-act="rw-bk-close">OK</button></div></div></div>`;
  document.body.appendChild(ov); BKV.ov = ov; BKV.cracked = false;
  if (bk3) { try { sj3Reset('case'); bkLabel(SJ3.m, C); SJ3.r.setSize(840, 600, false); SJ3.cam.aspect = 1.4; SJ3.cam.fov = 37; SJ3.cam.updateProjectionMatrix(); sj3Loop(ov.querySelector('.bk3c')); ov.classList.add('d3'); } catch (e) { reportError(e); } } try { sfx.ui(); } catch (e) {} setTimeout(() => focusFirst('#bkOv .bko-case'), 30);
}
function bkCrack() {
  const ov = BKV.ov; if (!ov || BKV.cracked) return; BKV.cracked = true; try { sfx.click && sfx.click(); } catch (e) {}
  if (BKV.d3 && ov.classList.contains('d3')) { ov.classList.add('bkgo'); const top = BKV.res.reduce((a, r) => Math.max(a, r.it.r), 0); sj3Run(top, 'bkOv', bkPacks); } else bkPacks();
}
// every pack: a little shake, the top tears off along the notch, the bag drops away, the reward rises out
function bkPacks() {
  const ov = BKV.ov; if (!ov) return; ov.classList.add('open'); cancelAnimationFrame(SJ3.raf);
  const cards = [...ov.querySelectorAll('.bko-p')], step = Math.max(70, Math.min(300, 3600 / cards.length)), t0 = 500;
  cards.forEach((c, i) => { const at = t0 + i * step + (i === cards.length - 1 ? 600 : 0);
    setTimeout(() => { c.classList.add('tear'); try { sfx.click && sfx.click(); } catch (e) {} }, at);
    setTimeout(() => { c.classList.add('flip'); try { const it = BKV.res[i].it; (it.r >= 3 ? sfx.streak : sfx.ui)(); } catch (e) {} }, at + 260); });
  const endT = t0 + cards.length * step + 1200;
  setTimeout(() => { if (!BKV.ov) return; const fin = () => { const s = ov.querySelector('.bko-sum'); if (s) s.classList.remove('hide'); ov.classList.add('done'); focusFirst('#bkOv .bko-acts .btn'); };
    const sec = BKV.res.filter(r => r.it.secret && !r.dup); let k = 0; const nextVid = () => { if (k < sec.length) { const r = sec[k++]; if (!playSecretReveal(r.it.id, nextVid)) nextVid(); } else fin(); }; nextVid(); }, endT);
}
function bkClose() { cancelAnimationFrame(SJ3.raf); if (BKV.ov) BKV.ov.remove(); BKV.ov = null; BKV.res = null; if (curScreen === 'rewards') { renderRewards(); focusFirst('[data-act^="rw-bk-"]'); } }
function bkBest(L) { return [...L].reverse().find(r => !r.dup) || L[L.length - 1]; }
function bkEquipBest() {
  const best = BKV.res && bkBest(BKV.res); if (!best || best.dup) return bkClose();
  if ((best.it.secret && !best.it.universal) || best.it.sprout) { BOXV.res = best; lockerAct('rw-box-equip'); return bkClose(); }
  PK3.cur = { it: best.it }; pk3Equip(); bkClose();
}
// the PACKS tab: the old boxes section becomes the cases
{ const _bkR = renderRewards; renderRewards = function () { const r = _bkR.apply(this, arguments); try { const b = $('rwBox'); if (b) { const bx = b.querySelector(':scope > .rw-boxes'); if (bx) {
  const hd = bx.previousElementSibling; if (hd && hd.tagName === 'SMALL') hd.remove(); const nx = bx.nextElementSibling; if (nx && nx.tagName === 'P') nx.remove(); bx.insertAdjacentHTML('beforebegin', bkHtml()); bx.remove(); } } } catch (e) { reportError(e); } return r; }; }
{ const _bkA = lockerAct; lockerAct = function (act) {
  const m = /^rw-bk-(eighth|quarter|half|zip)$/.exec(act || ''); if (m) { bkBuy(m[1]); return true; }
  if (act === 'rw-bk-crack') { bkCrack(); return true; } if (act === 'rw-bk-close') { bkClose(); return true; } if (act === 'rw-bk-eq') { bkEquipBest(); return true; }
  return _bkA.apply(this, arguments); }; }
{ const st = document.createElement('style'); st.textContent = `.bk{display:flex;flex-direction:column;gap:10px;margin-top:6px}.bk-h{display:flex;flex-direction:column;gap:3px}.bk-h small{color:#c8a36a;letter-spacing:.3em;font-size:11px}.bk-h span{font-size:11px;opacity:.7;letter-spacing:.06em}
.bk-row{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.bk-c{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid rgba(200,163,106,.25);border-top:3px solid var(--bc);border-radius:6px;background:linear-gradient(180deg,rgba(200,163,106,.07),rgba(0,0,0,.3))}
.bk-art{position:relative;height:118px;display:flex;justify-content:center;align-items:flex-end}.bk-jars{position:absolute;bottom:44px;left:50%;width:0}.bk-jars img{position:absolute;width:52px;bottom:0;left:calc(var(--i) * 30px - 26px);filter:drop-shadow(0 4px 6px rgba(0,0,0,.6));transform:rotate(calc(var(--i) * 4deg))}
.bk-box{position:relative;width:150px;height:62px;background:linear-gradient(180deg,#b88a52,#8a6234);border:1px solid #5e4222;border-radius:3px;box-shadow:inset 0 0 0 4px rgba(0,0,0,.08),0 8px 18px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#2a1a08;z-index:1}
.bk-box b{font-size:15px;letter-spacing:.14em}.bk-box small{font-size:10px;letter-spacing:.12em;font-weight:700}.bk-box i{position:absolute;right:6px;top:5px;font-style:normal;font-size:8px;letter-spacing:.2em;border:1.5px solid var(--bc);color:#2a1a08;background:var(--bc);padding:1px 4px;border-radius:2px;font-weight:800}
.bk-flap{position:absolute;left:-2px;right:-2px;top:-9px;height:10px;background:linear-gradient(180deg,#c99a60,#a77a44);border:1px solid #5e4222;border-bottom:0;transform-origin:50% 100%}
.bk-t{display:flex;flex-direction:column;gap:2px}.bk-t b{font-size:16px;letter-spacing:.16em;color:var(--bc)}.bk-n{font-size:13px;font-weight:800;letter-spacing:.1em}.bk-per{font-size:11px;opacity:.8;letter-spacing:.06em}.bk-g{font-size:10px;letter-spacing:.1em;color:#ffd78a}
.bk-odds{font-size:11px;letter-spacing:.08em;opacity:.85}.bk-tok{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.bk-tok small{letter-spacing:.2em;font-size:11px;color:#5dff7a}
@media (max-width:1250px){.bk-row{grid-template-columns:1fr 1fr}}
#bkOv{position:fixed;inset:0;z-index:300;background:radial-gradient(circle at 50% 40%,#1c170e,#040508) #040508;display:flex;align-items:center;justify-content:center;overflow:auto}
.bko-in{display:flex;flex-direction:column;align-items:center;gap:14px;max-width:1100px;width:100%;padding:24px}.bko-in>small{letter-spacing:.35em;color:var(--bc)}
.bko-case{background:none;border:0;padding:0;cursor:pointer;transform:scale(1.8);margin:60px 0 50px;transition:transform .5s,opacity .5s}.bko-case:focus-visible .bk-box{outline:2px solid #fff}
.bko-case .bk-art{animation:bkBob 1.8s ease-in-out infinite}@keyframes bkBob{50%{transform:translateY(-4px) rotate(-1deg)}}
#bkOv.open .bko-case{transform:scale(1.1);margin:0;opacity:.0;height:0;overflow:hidden;pointer-events:none}#bkOv.open .bk-flap{transform:rotateX(120deg)}#bkOv.open .bko-tip{display:none}
.bko-grid{display:none;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px;width:100%}.bko-grid.bkbig{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}#bkOv.open .bko-grid{display:grid}
.bko-p{position:relative;aspect-ratio:3/4;perspective:600px;animation:bkIn .35s calc(var(--d) * 25ms) both}@keyframes bkIn{from{opacity:0;transform:translateY(30px) scale(.7)}}
.bko-f,.bko-b{position:absolute;inset:0;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.bko-f>i{position:absolute;inset:0;background:linear-gradient(180deg,#1a2234,#0d1220);border-radius:6px}.bko-pk{position:absolute;inset:0;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55))}.bko-pk img{position:absolute;inset:0;width:100%;height:100%;display:block}
.bko-pk .pt{clip-path:polygon(0 0,100% 0,100% 8.6%,0 8.6%);transition:transform .5s cubic-bezier(.3,.6,.4,1),opacity .5s .15s}.bko-pk .pb{clip-path:polygon(0 8.6%,100% 8.6%,100% 100%,0 100%);transition:transform .55s cubic-bezier(.5,0,.8,.4),opacity .45s}
.bko-p:not(.tear) .bko-pk{animation:bkWig 2.4s calc(var(--d) * 90ms) ease-in-out infinite}@keyframes bkWig{0%,90%,100%{transform:none}93%{transform:rotate(-2deg)}96%{transform:rotate(2deg)}}
.bko-p.tear .pt{transform:translate(26%,-60%) rotate(24deg);opacity:0}.bko-p.flip .pb{transform:translateY(55%) rotate(-6deg) scale(.9);opacity:0}
.bko-b{background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--rc) 40%,transparent),#0e121c 70%);border:2px solid var(--rc);gap:4px;padding:6px;text-align:center;opacity:0;transform:translateY(30%) scale(.5);transition:transform .5s cubic-bezier(.2,1.5,.4,1),opacity .3s}
.bko-b img{width:66%;border-radius:4px}.bko-b b{font-size:11px;letter-spacing:.06em;line-height:1.1}.bko-b small{font-size:9px;letter-spacing:.1em;color:var(--rc)}
.bko-p.flip .bko-b{opacity:1;transform:none;box-shadow:0 0 22px color-mix(in srgb,var(--rc) 60%,transparent)}
.bk-3d{height:150px;align-items:center}.bk-3d img{width:100%;max-width:230px;height:auto;filter:drop-shadow(0 10px 16px rgba(0,0,0,.55))}.bk-sz{position:absolute;top:4px;right:4px;font-style:normal;font-size:9px;letter-spacing:.15em;font-weight:800;background:var(--bc);color:#111;padding:2px 6px;border-radius:3px}
#bkOv.d3 .bko-case{transform:none;margin:-40px 0 -30px;outline:none}#bkOv.d3 .bk3c{width:700px;height:500px;display:block;-webkit-mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 50%,transparent 95%);mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 50%,transparent 95%)}#bkOv.d3 .bko-case .bk-art{animation:none}#bkOv.bkgo .bko-tip{visibility:hidden}
.bko-tip{letter-spacing:.3em;font-size:12px;opacity:.8}.bko-sum{display:flex;gap:22px;align-items:center;flex-wrap:wrap;justify-content:center;letter-spacing:.1em;font-size:13px}.bko-sum.hide{display:none}.bko-sum b{font-size:18px}.bko-acts{display:flex;gap:10px}`; document.head.appendChild(st); }
window.BK_GET = () => ({ BULK, BKV, BOXK });
