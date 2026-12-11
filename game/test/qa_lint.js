// QA LINT (no browser): node game/test/qa_lint.js
// The game is one script scope (build.sh joins game/src/*), so:
//  1. two top-level `function x(` with the same name -> the LATER one silently replaces the earlier everywhere (even in calls
//     made by the earlier file). Reported unless the later file says it means to (a comment with "replace" / "replaced" on the
//     line before or the same line).
//  2. the same top-level const/let/class name twice is a syntax error the build would catch; a var twice is reported.
//  3. element ids created twice in head.html.
//  4. setInterval without a matching clear in the same file (runs forever, piles up when a screen is opened again).
//  5. localStorage.setItem outside a try (a full or blocked storage throws and breaks the caller).
// Prints QA ALL OK / QA FAILED like the browser tests; NO ERRORS at the end so tools/qa.sh can run it ('lint').
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src');
const order = (() => { const b = fs.readFileSync(path.join(__dirname, '..', 'build.sh'), 'utf8'); const m = b.match(/\{([^}]+)\}\.js/); return m ? m[1].split(',').map(s => s.trim() + '.js') : fs.readdirSync(dir).filter(f => f.endsWith('.js')); })();
const files = order.filter(f => fs.existsSync(path.join(dir, f)));
const fails = [], notes = []; let checks = 0;
const check = (name, ok, info) => { checks++; const line = (ok ? 'ok   ' : 'FAIL ') + name + (info ? ' ' + info : ''); console.log(line); if (!ok) fails.push(name); };
const fns = {}, vars = {};
const known = new Set(['hydrant', 'manhole'].concat((process.env.LINT_OK || '').split(',').filter(Boolean)));   // props2.js redraws these two on purpose
for (const f of files) {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
  lines.forEach((l, i) => {
    let m = l.match(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/);
    if (m) { const prev = (lines[i - 1] || '') + l; (fns[m[1]] = fns[m[1]] || []).push({ f, line: i + 1, meant: /replac|overrid|redefin|instead of the old|new version/i.test(prev) }); }
    m = l.match(/^var\s+([A-Za-z_$][\w$]*)\s*[=;]/); if (m) (vars[m[1]] = vars[m[1]] || []).push(f + ':' + (i + 1));
  });
}
const dupF = Object.entries(fns).filter(([n, a]) => a.length > 1);
const unmeant = dupF.filter(([n, a]) => a.slice(1).some(x => !x.meant) && !known.has(n));
for (const [n, a] of dupF) console.log((a.slice(1).some(x => !x.meant) ? 'note ' : 'meant') + ' function ' + n + ' declared ' + a.length + 'x: ' + a.map(x => x.f + ':' + x.line).join(' -> '));
check('no unintended duplicate top-level functions', !unmeant.length, unmeant.length ? unmeant.map(([n]) => n).join(', ') : '');
const dupV = Object.entries(vars).filter(([n, a]) => a.length > 1);
for (const [n, a] of dupV) console.log('note var ' + n + ' declared ' + a.length + 'x: ' + a.join(' '));
check('no var declared twice', !dupV.length, dupV.map(([n]) => n).join(', '));
// ids in head.html
const headF = path.join(dir, 'head.html');
if (fs.existsSync(headF)) { const h = fs.readFileSync(headF, 'utf8'); const ids = {}; for (const m of h.matchAll(/\sid="([^"]+)"/g)) ids[m[1]] = (ids[m[1]] || 0) + 1; const d = Object.entries(ids).filter(([, n]) => n > 1); check('no duplicate ids in head.html', !d.length, d.map(([k]) => k).join(', ')); }
// setInterval with no clearInterval in the same file
const iv = files.filter(f => { const s = fs.readFileSync(path.join(dir, f), 'utf8'); return /setInterval\(/.test(s) && !/clearInterval\(/.test(s) && (s.match(/setInterval\(/g) || []).length > 0; });
for (const f of iv) { const s = fs.readFileSync(path.join(dir, f), 'utf8'); s.split('\n').forEach((l, i) => { if (/^\s+.*setInterval\(/.test(l) && !/^\s*\(?\(\) =>/.test(l)) notes.push('setInterval never cleared ' + f + ':' + (i + 1) + '  ' + l.trim().slice(0, 110)); }); }
// localStorage.setItem outside try
const bare = [];
for (const f of files) { const L = fs.readFileSync(path.join(dir, f), 'utf8').split('\n'); L.forEach((l, i) => { if (!/localStorage\.setItem\(/.test(l) || /try\s*\{/.test(l)) return;
  // inside a try block that opened on an earlier line? count braces back to the nearest 'try {' within 12 lines
  let depth = 0, inTry = false; for (let j = i - 1; j >= Math.max(0, i - 12); j--) { const t = L[j]; depth += (t.match(/\}/g) || []).length - (t.match(/\{/g) || []).length; if (/\btry\s*\{/.test(t) && depth < 0) { inTry = true; break; } }
  if (!inTry) bare.push(f + ':' + (i + 1)); }); }
check('localStorage writes are inside try', bare.length <= 0, bare.slice(0, 12).join(' '));
for (const n of notes) console.log('note ' + n);
console.log(fails.length ? 'QA FAILED ' + fails.length + ' of ' + checks : 'QA ALL OK (' + checks + ' checks)');
console.log('NO ERRORS');
