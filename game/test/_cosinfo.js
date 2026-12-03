module.exports = async p => { const r = await p.evaluate(() => { const L = window.__A.COSM, keys = {}, mk = {}, ex = {};
  for (const c of L) { if (c.r < 2) continue; for (const k in (c.g || {})) { const v = c.g[k], t = Array.isArray(v) ? 'arr:' + typeof v[0] : typeof v; keys[c.kind + '.' + k + ':' + t] = (keys[c.kind + '.' + k + ':' + t] || 0) + 1; if (!ex[c.kind + '.' + k]) ex[c.kind + '.' + k] = String(JSON.stringify(v)).slice(0, 60); }
    for (const k in (c.m || {})) mk[k + ':' + c.m[k]] = 1; for (const k in c) if (!['id','name','kind','r','g','m'].includes(k)) keys['top.' + k] = (keys['top.' + k] || 0) + 1; }
  return { keys, ex, mk: Object.keys(mk).filter(k => /anim|t:/.test(k)) }; }); console.log(JSON.stringify(r)); };
