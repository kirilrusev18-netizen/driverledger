const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'text/javascript' }); r.end(b); } }); }).listen(8772);
const out = []; const check = (n, ok, x) => out.push((ok ? 'PASS ' : 'FAIL ') + n + (x ? ' — ' + x : ''));
const seed = () => { localStorage.setItem('milesmoney.v1', JSON.stringify({ v: 2, profile: { name: 'Sam', apps: ['Uber Eats'], veh: 'car', setupDone: true }, days: [] })); };
async function ctxFor(b, dev, opts) {
  const ctx = await b.newContext({ ...devices[dev], ...opts });
  await ctx.route('https://www.google.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>Google Maps (stand-in)</title><h1>MAP</h1>' }));
  return ctx;
}
async function openMore(ctx) {
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8772/'); await p.evaluate(seed); await p.reload();
  await p.tap('nav [data-tab="t-more"]'); await p.waitForTimeout(300); return { p, errs };
}
async function tapPlace(ctx, p, name) {
  const [pop] = await Promise.all([ctx.waitForEvent('page'), p.getByRole('link', { name, exact: true }).tap()]);
  await pop.waitForLoadState(); const u = pop.url(), body = await pop.textContent('body'); await pop.close(); return { u, body };
}
(async () => {
  const b = await chromium.launch();
  for (const dev of ['iPhone 13', 'Pixel 7']) {
    const T = s => `[${dev}] ${s}`;
    // 1. no location permission at all
    let ctx = await ctxFor(b, dev, {}); let { p, errs } = await openMore(ctx);
    check(T('8 place buttons shown'), (await p.$$('#placeGrid a')).length === 8);
    let r = await tapPlace(ctx, p, 'Toilets');
    check(T('Toilets opens Google Maps, not blank'), r.u.startsWith('https://www.google.com/maps/search/') && r.body.includes('MAP'), decodeURIComponent(r.u));
    check(T('searches toilets near me'), decodeURIComponent(r.u).includes('public toilets near me'));
    r = await tapPlace(ctx, p, 'Food'); check(T('Food opens map'), decodeURIComponent(r.u).includes('food near me'));
    check(T('no errors'), errs.length === 0, errs.join('|')); await ctx.close();
    // 2. user taps "Use my exact location" and allows
    ctx = await ctxFor(b, dev, { geolocation: { latitude: 52.2297, longitude: -0.8939 }, permissions: [] });
    ({ p, errs } = await openMore(ctx));
    await ctx.grantPermissions(['geolocation']);
    await p.tap('#placeLoc [data-loc]'); await p.waitForTimeout(500);
    check(T('location found message'), (await p.textContent('#placeLoc')).includes('around you'));
    r = await tapPlace(ctx, p, 'Toilets');
    check(T('map centred on driver'), r.u.includes('@52.2297,-0.8939,15z') && r.u.includes('public%20toilets'), r.u);
    await ctx.close();
    // 3. location refused
    ctx = await ctxFor(b, dev, { geolocation: { latitude: 52, longitude: 0 } }); ({ p, errs } = await openMore(ctx));
    await p.evaluate(() => { navigator.geolocation.getCurrentPosition = (ok, bad) => setTimeout(() => bad({ code: 1 }), 50); });
    await p.tap('#placeLoc [data-loc]'); await p.waitForTimeout(400);
    check(T('refused: clear message'), (await p.textContent('#toast')).includes('switched off'));
    r = await tapPlace(ctx, p, 'Fuel'); check(T('refused: Fuel still opens map'), decodeURIComponent(r.u).includes('petrol station near me'));
    await ctx.close();
    // 4. permission already granted earlier -> centred automatically, no tap needed
    ctx = await ctxFor(b, dev, { geolocation: { latitude: 51.5074, longitude: -0.1278 }, permissions: ['geolocation'] }); ({ p, errs } = await openMore(ctx));
    await p.waitForTimeout(500);
    r = await tapPlace(ctx, p, 'Parking'); check(T('already allowed: centred automatically'), r.u.includes('@51.5074,-0.1278,15z'), r.u);
    check(T('no errors'), errs.length === 0, errs.join('|'));
    await p.screenshot({ path: `/tmp/nearby-${dev.replace(/\W/g, '')}.png` });
    await ctx.close();
  }
  console.log(out.join('\n')); console.log(out.filter(x => x.startsWith('FAIL')).length + ' failures of ' + out.length);
  await b.close(); srv.close();
})();
