// G key and the EQUIP AND OPEN GUNSMITH button in weapon select, opened the way the WEAPONS tab opens it
module.exports = async p => {
  await p.setViewportSize({ width: 1600, height: 900 });
  const st = () => p.evaluate(() => ({ mode: window.L3_GET().mode, scr: document.querySelector('.screen.show, .screen.on') ? 1 : 0, act: document.activeElement && (document.activeElement.className || document.activeElement.tagName) }));
  const out = {};
  await p.evaluate(() => { for (const o of document.querySelectorAll('.onb-ov,#hcSplash')) o.style.display = 'none'; document.querySelector('#menu [data-act="loadout"]') ? document.querySelector('#menu [data-act="loadout"]').click() : window.GB_API.openLo(); });
  await p.waitForTimeout(2500); out.open = await st();
  await p.keyboard.press('KeyG'); await p.waitForTimeout(1500); out.afterG = await st();
  await p.evaluate(() => window.L3_ACT('ws')); await p.waitForTimeout(1200);
  await p.hover('#l3 .l3-card:nth-child(2)'); await p.waitForTimeout(800);
  await p.keyboard.press('KeyG'); await p.waitForTimeout(1500); out.afterHoverG = await st();
  await p.evaluate(() => window.L3_ACT('ws')); await p.waitForTimeout(1200);
  const btn = await p.$('#l3 [data-l3^="eqgs"]'); out.btn = btn ? await btn.evaluate(b => b.outerHTML.slice(0, 160)) : null;
  if (btn) { await btn.click(); await p.waitForTimeout(1500); } out.afterBtn = await st();
  const clk = async sel => { const el = await p.$(sel); if (!el) return 'missing ' + sel; await el.click(); await p.waitForTimeout(900); return await p.evaluate(() => ({ mode: window.L3_GET().mode, dr: window.L3_GET().drawer, tab: window.L3_GET().tab })); };
  out.box = await clk('#l3 .l3-box');
  out.item = await clk('#l3Dr .l3-it:nth-child(2)');
  out.rand = await clk('#l3 [data-l3="rand"]');
  out.cus = await clk('#l3 [data-l3="tab:cus"]');
  out.adv = await clk('#l3 [data-l3="adv"]');
  out.chg = await clk('#l3 [data-l3="ws"]');
  out.card = await clk('#l3 .l3-card:nth-child(3)');
  out.sec = await clk('#l3 [data-l3="row:s"]');
  out.cls = await clk('#l3 [data-l3="cls"]');
  out.info = await p.evaluate(() => document.querySelector('#l3Info') && document.querySelector('#l3Info').innerHTML.slice(0, 600));
  return out;
};
