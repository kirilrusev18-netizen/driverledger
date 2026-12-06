const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', '..'), seed = require('./seed')();
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; const f = path.join(APP, u.replace(/^\/app\//, '/')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'text/javascript' }); r.end(b); } }); }).listen(8781);
const LOGO = '<svg viewBox="0 0 64 64" style="width:120px;height:120px"><rect width="64" height="64" rx="14" fill="#0b7a4b"/><rect x="14" y="34" width="9" height="16" rx="3" fill="#fff"/><rect x="28" y="25" width="9" height="25" rx="3" fill="#fff"/><rect x="42" y="14" width="9" height="36" rx="3" fill="#fff"/></svg>';
const graphic = (big, small) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:1080px;height:1080px;background:#0a0d0c;color:#fff;font-family:Inter,"Noto Color Emoji",sans-serif;overflow:hidden}
body{display:flex;flex-direction:column;justify-content:space-between;padding:90px;box-sizing:border-box;background:radial-gradient(800px 600px at 30% 20%,rgba(47,212,122,.18),transparent 70%),#0a0d0c}
.big{font-weight:900;font-size:112px;line-height:1.02;letter-spacing:-.02em}.big em{font-style:normal;color:#2fd47a}
.small{font-size:44px;color:#b9c9c0;font-weight:600;margin-top:30px;line-height:1.3}
.foot{display:flex;align-items:center;gap:28px;font-weight:900;font-size:52px}.foot em{font-style:normal;color:#2fd47a}
.foot span{font-size:30px;color:#93a29b;font-weight:600;display:block;margin-top:6px}
</style></head><body><div><div class="big">${big}</div><div class="small">${small}</div></div>
<div class="foot">${LOGO}<div>MILES &amp; <em>MONEY</em><span>Free app for UK delivery drivers</span></div></div></body></html>`;
(async () => {
  const b = await chromium.launch({ env: { ...process.env, LANG: 'en_GB.UTF-8', LANGUAGE: 'en_GB' } });
  // graphics
  const g = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  const G = [
    ['graphic-1-55p-a-mile.png', '<em>55p</em> a mile 🚗<br>Are you claiming it?', 'From April 2026 the HMRC mileage rate went up from 45p to 55p for your first 10,000 business miles.'],
    ['graphic-2-christmas-tax.png', 'Busy December =<br><em>bigger tax bill</em> 🎄', 'Put 15–20% of every week’s take-home in a separate savings pot.'],
    ['graphic-3-real-hourly-pay.png', 'Know your <em>REAL</em><br>hourly pay<br>after fuel 💷', 'Earnings and hours for every app, in one place.'],
  ];
  for (const [f, big, small] of G) { await g.setContent(graphic(big, small)); await g.waitForTimeout(300); await g.screenshot({ path: path.join(__dirname, '..', 'graphics', f) }); }
  // app screenshots (phone size, sharp)
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8781/app/privacy.html');
  await p.evaluate(s => { localStorage.setItem('milesmoney.v1', JSON.stringify(s.state)); localStorage.setItem('milesmoney.pro', JSON.stringify(s.pro)); }, seed);
  await p.goto('http://localhost:8781/app/index.html'); await p.waitForSelector('#oTake');
  const card = async (sel, file, pad = 12) => { const el = await p.$(sel); await el.scrollIntoViewIfNeeded(); const bb = await el.boundingBox(); await p.screenshot({ path: path.join(__dirname, '..', 'screenshots', file), clip: { x: Math.max(0, bb.x - pad), y: bb.y - pad, width: Math.min(390, bb.width + pad * 2), height: bb.height + pad * 2 } }); };
  await card('.hero', 'screenshot-1-take-home.png');
  await p.evaluate(() => document.getElementById('oApps').closest('.card').id = 'appsCard'); await card('#appsCard', 'screenshot-2-week-by-app.png');
  await p.screenshot({ path: path.join(__dirname, '..', 'screenshots', 'screenshot-4-full-overview.png') });
  await p.click('nav [data-tab="t-tax"]'); await p.selectOption('#xMethod', 'simple'); await p.selectOption('#xVeh', 'car'); await p.fill('#xEarn', '28000'); await p.fill('#xOther', '600'); await p.fill('#xMiles', '14000'); await p.click('#btnEst');
  await p.evaluate(() => document.querySelector('#xOut .hero').id = 'taxHero'); await card('#taxHero', 'screenshot-3-tax-estimate.png'); const rows = await p.$('#xOut .card:nth-child(2)'); await rows.evaluate(e => e.id = 'taxRows'); console.log(await p.textContent('#xOut'));
  await b.close(); srv.close();
})();
