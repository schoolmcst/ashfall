// The zombies quest kit (zquest.js) with a map that is not LULLABY LANE: a tiny two-chapter story is put on another map at run time and
// played to the end, to be sure a new zombies map only needs its own words and puzzles. node run.js s_zquest.js  (MAP=id)
module.exports = async p => {
  const r = { bad: [] }, id = process.env.MAP || 'greenhouse', ev = async s => { try { return await p.evaluate(x => window.GS_EV(x), s); } catch (e) { r.bad.push(s.slice(0, 80) + ' -> ' + String(e.message).slice(0, 200)); return null; } };
  await p.evaluate(() => { const h = document.getElementById('hcSplash'); if (h) h.remove(); });
  r.setup = await ev(`(() => { const id = '${id}', s = MAPS[id].layout.spawn, a = s[0], line = t => [['smokes', t]];
    ZMAP_LIST.push(id); ZMAPCFG[id] = { chapter: 'TEST STREET', mapLine: 'a test', info: 'a test', doors: [], walls: [], path: [[a.x, a.z, 0]], up: { x: a.x, z: a.z, y: 0 }, strips: [], perks: {}, pads: [], stash: [], windows: [],
      story: { chapters: [{ name: 'ONE', goal: 'find the seed' }, { name: 'TWO', goal: 'water it', more: ['again'] }, { name: 'AFTER', goal: 'done' }], scenes: [line('one'), line('two'), line('three')], tapes: [{ at: { x: a.x + 1, z: a.z, y: 0 }, title: 'A SHOE', lines: line('a shoe') }], intro: line('hello'), end: line('bye'), rounds: {},
        text: Object.assign({}, ZMAPCFG.lullaby.story.text, { title: 'TEST STREET', keyDone: 'ashfall.zstory.test', keyTapes: 'ashfall.ztapes.test' }) } };
    window.Q_ = { built: 0, cleared: 0, ticks: 0, ev: [] };
    ZQUEST[id] = { build(R, deal, pick) { Q_.built++; Q_.roll = [R(), pick([1, 2, 3]), deal([1, 2, 3], 2).length]; const at = { x: a.x, z: a.z, y: 0 }, g = hqG(a.x, 0.5, a.z); g.put(hqBox(0.2, 0.2, 0.2), 'steel');
        hqAdd('hseed', at, { g, on: () => !zsHas('hseed'), txt: 'A SEED · PRESS # TO TAKE IT', use: () => hqTake('hseed', 'A SEED') }); hqAdd('water', at, { on: () => zsHas('hseed') && !zsHas('hwet2'), txt: 'PRESS # TO WATER IT', use: () => { hqSend('w1', P); if (!zsFlag('hwet1')) zsFlag('hwet2'); zsCheckChapter(); } });
        hqBlock('wall', 'hwet2', a.x + 4, a.z, 1, 1, 0, 2, m => m.put(hqBox(1, 2, 1), 'steel', 0, 1, 0), (m, k) => { m.position.y = -2.1 * k; }); },
      chapter: () => !zsHas('hseed') ? 0 : !zsHas('hwet2') ? 1 : 2, sub: () => zsHas('hwet1') ? 1 : 0, count: () => zsHas('hseed') ? [zsHas('hwet1') ? 1 : 0, 2] : null, event(t) { Q_.ev.push(t); }, tick() { Q_.ticks++; }, clear() { Q_.cleared++; },
      sync() { if (zsHas('hwet2') && !ZS.done) zsComplete(); }, reward: 'lullaby' };
    localStorage.removeItem('ashfall.zstory.test'); G.noRender = true; ZV.enabled = false; ZL.net = 'solo'; ZL.story = true; ZL.map = id; openZLobby(); return document.getElementById('lobSel').textContent.includes('TEST STREET'); })()`);
  if (r.setup !== true) r.bad.push('the lobby does not show the new map');
  await ev(`zombAct('z-start'); 0`); await p.waitForTimeout(1500);
  const step = () => ev(`(() => { Z.toSpawn = 0; Z.breakT = 1e9; const it = HQ.list.find(i => i.id !== 'see0' && i.on()); if (it) Object.assign(P, { x: it.at.x, z: it.at.z, y: groundAt(it.at.x, it.at.z, 0.7) }); const t = zsPrompt(false), g = zsGoal() + zsExtra(); if (it) zsPrompt(true); for (let i = 0; i < 40; i++) { NOW += 0.05; zsTick(0.05); } return [zsChapterNow(), g, t]; })()`);
  r.steps = []; for (let i = 0; i < 4; i++) r.steps.push(await step());
  r.end = await ev(`({ map: curMap, done: ZS.done, once: zmapStoryDone('${id}'), hood: zmapStoryDone('lullaby'), blocks: HQ.blocks.map(b => b.done), q: Q_, list: HQ.list.map(i => i.id) })`);
  if (!r.end || r.end.map !== id || !r.end.done || !r.end.once || !r.end.blocks[0] || r.end.q.ev[0] !== 'w1' || !r.end.q.ticks) r.bad.push('the test story did not play through');
  // then LULLABY LANE again: nothing of the other map is left in it
  await ev(`leaveGame(); 0`); await p.waitForTimeout(400); r.after = await ev(`(() => { ZL.map = 'lullaby'; startMatch('zomb', { map: 'lullaby' }); return { map: curMap, cleared: Q_.cleared, chapter: zsChapterNow(), gone: !HQ.list.some(i => i.id === 'water'), items: HQ.list.length }; })()`);
  if (!r.after || r.after.map !== 'lullaby' || !r.after.cleared || !r.after.gone || r.after.items < 60) r.bad.push('going back to LULLABY LANE'); return r;
};
