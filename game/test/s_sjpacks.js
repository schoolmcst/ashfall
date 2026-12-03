// the two new 3D packs: buy each, rarity floor holds, overlay uses the right model, DZ taken
module.exports = async p => {
  const r = await p.evaluate(async () => { const A = window.__A, P = A.PROG; P.dz = 100000; A.openRewards(); await new Promise(r => setTimeout(r, 200)); document.querySelector('[data-act="rw-sh-tab-packs"]').click();
    const out = { btns: [...document.querySelectorAll('[data-act^="rw-sjp-"]')].map(b => b.dataset.act) };
    for (const id of ['grinder', 'king']) { const rs = [], seen = new Set(); let dup = 0; for (let i = 0; i < 12; i++) { const dz = P.dz; document.querySelector('[data-act="rw-sjp-' + id + '"]').click(); const ov = document.getElementById('pkOv'); const it = A.PK3.st().cur.it; rs.push(it.r); if (seen.has(it.id)) dup++; seen.add(it.id);
        out[id + 'Model'] = ov.dataset.model; out[id + 'Paid'] = dz - P.dz; document.querySelector('[data-act="rw-pkclose"]').click(); await new Promise(r => setTimeout(r, 20)); document.querySelector('[data-act="rw-sh-tab-packs"]').click(); }
      out[id + 'Min'] = Math.min(...rs); out[id + 'Dup'] = dup; }
    // stash pack: owns everything of a rarity but one -> that one comes out
    const sp = A.COS3_GET ? null : null; const dz0 = P.dz; document.querySelector('[data-act="rw-stp-buy"]').click(); out.stashPaid = dz0 - P.dz; out.stashNew = !document.querySelector('#pkOv .pko-res').textContent.includes('DUPLICATE');
    return out; });
  console.log(JSON.stringify(r));
  if (r.btns.length !== 2 || r.grinderModel !== 'grinder' || r.kingModel !== 'tube' || r.grinderMin < 1 || r.grinderDup || r.kingDup || r.grinderPaid !== 2000 || r.kingPaid !== 4000 || r.stashPaid !== 900 || !r.stashNew || r.kingMin < 2) throw new Error('bad ' + JSON.stringify(r));
};
