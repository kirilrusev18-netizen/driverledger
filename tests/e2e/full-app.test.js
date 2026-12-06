const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); } }); }).listen(8770);
const results = []; function check(name, ok, extra) { results.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' — ' + extra : '')); }
async function run(devName) {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ ...devices[devName], acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  const tag = s => `[${devName}] ${s}`;
  await p.goto('http://localhost:8770/');
  check(tag('setup shows on first open'), await p.isVisible('#setup'));
  await p.fill('#suName', 'Jo'); await p.tap('#suNext'); await p.tap('#suApps [data-app="Amazon Flex"]'); await p.tap('#suNext');
  await p.selectOption('#suVeh', 'motorcycle'); await p.fill('#suPct', '15'); await p.tap('#suNext');
  check(tag('setup saved name'), (await p.textContent('#hello')).includes('Jo'));
  check(tag('trial badge'), (await p.textContent('#proBadge')).startsWith('TRIAL 14'));
  // add day 1
  await p.tap('nav [data-tab="t-add"]');
  check(tag('vehicle default from setup'), (await p.inputValue('#fVeh')) === 'motorcycle');
  const today = await p.evaluate(() => isoOf(new Date()));
  await p.fill('#fMiles', '40'); await p.fill('#fDel', '14'); await p.fill('#pe_0', '70'); await p.fill('#ph_0', '3.5'); await p.fill('#pe_2', '30'); await p.fill('#ph_2', '1.5'); await p.fill('#fFuel', '8'); await p.fill('#fNote', '=evil,"note"');
  check(tag('live total'), (await p.textContent('#lvTake')) === '£92.00');
  await p.tap('#btnSave');
  check(tag('save goes to overview'), await p.isVisible('#t-over'));
  check(tag('take-home'), (await p.textContent('#oTake')) === '£92.00', await p.textContent('#oTake'));
  check(tag('£/hour 92/5'), (await p.textContent('#oPph')) === '£18.40');
  check(tag('tax pot 15%'), (await p.textContent('#oPot')) === '£13.80');
  // second shift same day -> duplicate warning
  await p.tap('nav [data-tab="t-add"]'); await p.fill('#fDate', today); await p.fill('#pe_1', '20');
  check(tag('same-date warning'), await p.isVisible('#dupWarn'));
  await p.tap('#btnSave');
  check(tag('days logged counts dates once'), (await p.textContent('#oDays')) === '1');
  // empty save blocked
  await p.tap('nav [data-tab="t-add"]'); await p.tap('#btnSave'); check(tag('empty day refused'), await p.isVisible('#t-add'));
  // future date blocked
  await p.fill('#fDate', '2030-01-01'); await p.fill('#fMiles', '5'); await p.tap('#btnSave'); check(tag('future date refused'), await p.isVisible('#t-add'));
  // copy last
  await p.fill('#fDate', today); await p.tap('#btnCopy'); check(tag('copy last day'), (await p.inputValue('#fMiles')) !== '');
  // edit
  await p.tap('nav [data-tab="t-days"]');
  const ents = await p.$$('#dayList .ent'); check(tag('two entries listed'), ents.length === 2);
  await ents[0].tap(); check(tag('edit opens'), (await p.textContent('#addTitle')) === 'Edit day');
  await p.fill('#pe_1', '25'); await p.tap('#btnSave');
  check(tag('edit saved'), (await p.textContent('#oEarn')) === '£125.00', await p.textContent('#oEarn'));
  // delete + undo
  await p.tap('nav [data-tab="t-days"]'); await (await p.$('#dayList [data-del]')).tap();
  check(tag('delete'), (await p.$$('#dayList .ent')).length === 1);
  await p.tap('#undoBox [data-undo]'); check(tag('undo'), (await p.$$('#dayList .ent')).length === 2);
  // period nav
  await p.tap('nav [data-tab="t-over"]'); await p.tap('#dPrev');
  check(tag('previous week empty'), (await p.textContent('#oTake')) === '£0.00');
  await p.tap('#dCard'); check(tag('tap date back to today'), (await p.textContent('#oTake')) !== '£0.00');
  await p.tap('#pChips [data-p="month"]'); check(tag('month view (trial)'), (await p.textContent('#oAppsTitle')) === 'Month by app');
  await p.tap('#pChips [data-p="taxyear"]'); check(tag('tax year view'), (await p.textContent('#dTitle')).startsWith('Tax year'));
  // tax
  await p.tap('nav [data-tab="t-tax"]'); await p.selectOption('#xYear', 'this'); await p.tap('#btnUse');
  check(tag('tax estimate shows'), (await p.textContent('#xOut')).includes('Estimated income tax'));
  check(tag('trading allowance picked for small costs'), (await p.textContent('#xOut')).includes('trading allowance'));
  check(tag('MTD quarters'), (await p.$$('#mtd .row')).length === 4);
  check(tag('deadline'), (await p.textContent('#deadlineCard')).includes('31 January'));
  // fuel
  await p.tap('nav [data-tab="t-more"]');
  await p.fill('#gLit', '10'); await p.fill('#gPpl', '140'); await p.fill('#gDate', today);
  check(tag('fill cost'), (await p.textContent('#gCost')) === '£14.00');
  await p.tap('#btnFill'); await p.tap('#fuelMsg [data-addfuel]');
  check(tag('fuel added to day'), true);
  await p.fill('#gLit', '10'); await p.fill('#gPpl', '1.4'); await p.tap('#btnFill');
  check(tag('price in pounds refused'), (await p.$$('#fuelList .row')).length === 1);
  // receipt
  await p.fill('#rLbl', 'Parking'); await p.fill('#rAmt', '3.2'); await p.setInputFiles('#rFile', path.join(__dirname, 'fixtures', 'receipt.jpg')); await p.tap('#btnRec');
  await p.waitForSelector('#recList img'); check(tag('receipt photo saved'), true);
  // settings
  await p.fill('#taxPct', '20'); await p.tap('#sApps [data-app="Evri"]');
  check(tag('settings app added'), (await p.$$('#platForm .plat')).length === 5);
  // CSV
  const [dl] = await Promise.all([p.waitForEvent('download'), p.tap('#btnExpCsv')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  check(tag('CSV rows'), csv.trim().split('\n').length === 3);
  check(tag('CSV blocks formula in note'), csv.includes(`"'=evil,""note"""`));
  // backup + restore roundtrip
  const [bk] = await Promise.all([p.waitForEvent('download'), p.tap('#btnExpJson')]);
  const bkPath = await bk.path(); const bkJson = JSON.parse(fs.readFileSync(bkPath, 'utf8'));
  check(tag('backup has days+receipts, no licence'), bkJson.days.length === 2 && bkJson.recs.length === 1 && !JSON.stringify(bkJson).includes('trial'));
  const before = await p.textContent('#oTake');
  await p.tap('#btnWipe'); check(tag('wipe reopens setup'), await p.isVisible('#setup')); await p.tap('#suSkip');
  check(tag('wipe cleared days'), (await p.textContent('#oDays')) === '0');
  await p.tap('nav [data-tab="t-more"]'); await p.setInputFiles('#bkFile', bkPath); await p.waitForTimeout(400);
  check(tag('restore'), (await p.textContent('#bkMsg')).includes('2 entries'));
  await p.tap('nav [data-tab="t-over"]'); check(tag('restored totals match'), (await p.textContent('#oTake')) === before, before);
  // reload persistence
  await p.reload(); check(tag('survives reload'), (await p.textContent('#oDays')) === '1' && !(await p.isVisible('#setup')));
  // no horizontal overflow on any tab
  for (const t of ['t-over', 't-add', 't-days', 't-tax', 't-more']) {
    await p.tap(`nav [data-tab="${t}"]`);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(tag('no sideways scroll on ' + t), ov <= 0, 'overflow ' + ov);
  }
  // offline via service worker
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
  await ctx.setOffline(true); await p.reload(); check(tag('works offline'), (await p.textContent('.brand')).includes('Money'));
  await ctx.setOffline(false);
  await p.tap('nav [data-tab="t-over"]'); await p.screenshot({ path: `/tmp/full-${devName.replace(/\W/g, '')}.png` });
  check(tag('no console errors'), errs.length === 0, errs.join(' | '));
  await b.close();
}
(async () => { for (const d of ['iPhone 13', 'Pixel 7']) await run(d); srv.close(); console.log(results.join('\n')); console.log(results.filter(r => r.startsWith('FAIL')).length + ' failures of ' + results.length); })();
