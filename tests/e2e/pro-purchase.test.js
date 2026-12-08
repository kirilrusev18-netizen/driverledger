const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, {'content-type': f.endsWith('.html')?'text/html':'text/javascript'}); r.end(b); } }); }).listen(8767);
const ORG = '4334ba6c-1074-4d18-8ffe-73243cd95415', BEN = '6cd8734f-0abb-4b67-883e-3bbd131367fb';
const out = []; const check = (n, ok, x) => out.push((ok ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : ''));
(async () => {
  const b = await chromium.launch(), errs = [], seen = [];
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  let validate = { status: 200, body: { id: 'lk1', status: 'granted', organization_id: ORG, benefit_id: BEN, expires_at: null } };
  await ctx.route('https://buy.polar.sh/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: 'checkout' }));
  await ctx.route('https://api.polar.sh/**', async route => {
    const url = route.request().url(), body = JSON.parse(route.request().postData() || '{}'); seen.push(url.split('/').pop() + ':' + body.organization_id);
    let st = 200, j;
    if (url.endsWith('/activate')) {
      if (body.key.startsWith('GOOD')) j = { id: 'act-1', license_key: { status: 'granted', organization_id: ORG, benefit_id: BEN, expires_at: null } };
      else if (body.key.startsWith('OTHER')) j = { id: 'act-x', license_key: { status: 'granted', organization_id: ORG, benefit_id: 'zzz', expires_at: null } };
      else if (body.key.startsWith('FULL')) { st = 403; j = { error: 'NotPermitted', detail: 'License key activation limit reached' }; }
      else { st = 404; j = { error: 'ResourceNotFound', detail: 'Not found' }; }
    } else if (url.endsWith('/validate')) { st = validate.status; j = validate.body; }
    else { st = 204; }
    await route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: st === 204 ? '' : JSON.stringify(j) });
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const cfg = async () => {};
  await p.goto('http://localhost:8767/');
  await p.evaluate(() => { localStorage.setItem('milesmoney.v1', JSON.stringify({ v: 2, profile: { name: 'Sam', apps: ['Uber Eats'], veh: 'car', setupDone: true }, days: [{ id: 'a', date: (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date()), miles: 50, earn: { 'Uber Eats': 90 }, hrs: { 'Uber Eats': 5 }, fuel: 10 }] })); localStorage.setItem('milesmoney.pro', JSON.stringify({ trial: '2026-10-01' })); });
  await p.reload();
  await p.click('#proBadge');
  check('real checkout link and IDs set', await p.evaluate(() => PRO.checkoutUrl.startsWith('https://buy.polar.sh/') && PRO.organizationId.length === 36 && PRO.benefitId.length === 36 && PRO.sandbox === false));
  const [shop] = await Promise.all([ctx.waitForEvent('page'), p.click('#proBuy')]);
  check('Buy button opens your Polar checkout', shop.url().startsWith('https://buy.polar.sh/polar_cl_8BJK'), shop.url()); await shop.close();
  await cfg();
  const tryKey = async k => { await p.fill('#proKey', k); await p.click('#proAct'); await p.waitForTimeout(300); return p.textContent('#proMsg'); };
  check('unknown key', (await tryKey('BAD-KEY-1234')).includes('not found'));
  check('device limit', (await tryKey('FULL-KEY-1234')).includes('most devices'));
  check('other product refused', (await tryKey('OTHER-KEY-1234')).includes('not active for Miles'));
  await tryKey('GOOD-KEY-1234');
  check('good key turns Pro on', (await p.textContent('#proBadge')) === 'PRO');
  check('org id always sent', seen.every(s => s.endsWith(':' + ORG)), seen.join(','));
  await p.click('#pChips [data-p="month"]'); check('Pro feature opens', (await p.textContent('#dTitle')) === 'December 2026');
  // still valid on recheck
  const age = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('milesmoney.pro')); o.checked = 0; localStorage.setItem('milesmoney.pro', JSON.stringify(o)); });
  await age(); await p.reload(); await cfg(); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(400);
  check('recheck keeps Pro', (await p.textContent('#proBadge')) === 'PRO');
  // server down: keep Pro
  validate = { status: 503, body: {} }; await age(); await p.reload(); await cfg(); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(400);
  check('server down keeps Pro', (await p.textContent('#proBadge')) === 'PRO');
  // revoked (cancelled/refunded)
  validate = { status: 200, body: { status: 'revoked', organization_id: ORG, benefit_id: BEN } }; await age(); await p.reload(); await cfg(); await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(400);
  check('revoked removes Pro', (await p.textContent('#proBadge')) === 'GET PRO', await p.textContent('#proBadge'));
  check('days untouched', (await p.textContent('#oTake')) === '£80.00');
  check('no page errors', errs.length === 0, errs.join('|'));
  console.log(out.join('\n')); console.log(out.filter(x => x.startsWith('FAIL')).length + ' failures of ' + out.length);
  await b.close(); srv.close();
})();
