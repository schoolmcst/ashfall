module.exports = async p => { const ev = s => p.evaluate(x => window.GS_EV(x), s); await ev(`G.noRender = true; ZL.net='solo'; ZL.story=false; const h=document.getElementById('hcSplash'); h&&h.remove(); openZLobby(); 0`);
 await ev(`zombAct('z-start'); 0`); await p.waitForTimeout(2500);
 const r = await ev(`(()=>{G.state='playing';G.health=G.maxHp=1e6;for(let i=0;i<600;i++){NOW+=.05;zsTick(.05);} return {off:ZS.off,map:curMap,gen:hqGen(),lit:MAT.hdWarm.emissiveIntensity,exp:ENV_EXPOSURE,items:HQ.list.length,blocks:HQ.blocks.length,doors:ZDOORS.length,round:Z.round,tro:typeof TRO,pts:zdSpawnPts().length}})()`);
 await p.waitForTimeout(9000); r.z = await ev(`[Z.round, enemies.filter(e=>e.zombie&&!e.dead).length, Z.toSpawn]`); return r; };
