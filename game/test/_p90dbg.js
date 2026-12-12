module.exports = async p => {
  const ev = (fn, ...a) => p.evaluate(([s, a]) => window.GS_EV('(' + s + ')')(...a), [fn.toString(), a]);
  await ev(() => startMatch('tdm', { map: 'dustwater' })); await p.waitForTimeout(1500); await ev(() => { G.loadT = 0; G.holdT = 0; }); await p.waitForTimeout(1200);
  console.log(JSON.stringify(await ev(() => { let s = null; for (let rr = 0; rr < 120 && !s; rr += 1.5) for (let a = 0; a < 28; a++) { const x = P.x + Math.cos(a / 28 * TAU) * rr, z = P.z + Math.sin(a / 28 * TAU) * rr; if (Math.abs(x) > ARENA - 14 || Math.abs(z) > ARENA - 14) continue; if (P89_KIND(x, z) === 'sand') { s = { x, z }; break; } }
    explode(new THREE.Vector3(s.x, 0.1, s.z), 'grenade', 8, 0, 'test'); for (const t of P89.tiles.values()) p89Draw(t);
    const T = P89.T, t = P89.tiles.get(Math.floor(s.x / T) * 4096 + Math.floor(s.z / T)); const c = T / P89.N, q = Math.round((s.x - t.tx * T) / c), r = Math.round((s.z - t.tz * T) / c), i = r * 97 + q; const sa = t.mesh.geometry.attributes.sa.array;
    return { s, burn: t.burn && t.burn[i], soft: t.soft[i], sa: [sa[i * 2], sa[i * 2 + 1]], h: t.h[i], shader: !!t.mesh.material.onBeforeCompile }; })));
};
