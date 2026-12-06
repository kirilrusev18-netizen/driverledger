const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const APP = path.join(__dirname, '..', '..'), HERE = __dirname, seed = require('./seed')();
const which = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; const f = u.startsWith('/app/') ? path.join(APP, u.slice(5)) : path.join(HERE, u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b); } }); }).listen(8790);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const dir = path.join(require('os').tmpdir(), 'mm-frames-' + which); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const b = await chromium.launch({ env: { ...process.env, LANG: 'en_GB.UTF-8', LANGUAGE: 'en_GB' } });
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, serviceWorkers: 'block', locale: 'en-GB', timezoneId: 'Europe/London', geolocation: { latitude: 52.2405, longitude: -0.9027 }, permissions: ['geolocation'] });
  const opened = []; await ctx.route('https://www.google.com/**', r => { opened.push(decodeURIComponent(r.request().url()).replace(/.*\/maps\/search\//, '').split('/@')[0]); return r.fulfill({ status: 200, contentType: 'text/html', body: 'map' }); });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8790/app/privacy.html');
  await p.evaluate(s => { localStorage.setItem('milesmoney.v1', JSON.stringify(s.state)); localStorage.setItem('milesmoney.pro', JSON.stringify(s.pro)); }, seed);
  await p.goto('http://localhost:8790/stage.html'); await p.evaluate(() => card(''));
  const app = p.frame({ name: 'app' }); await app.waitForSelector('#oTake'); await sleep(900);
  const cdp = await ctx.newCDPSession(p), frames = [];
  cdp.on('Page.screencastFrame', async f => { const n = String(frames.length).padStart(5, '0'); fs.writeFileSync(path.join(dir, `f${n}.jpg`), Buffer.from(f.data, 'base64')); frames.push({ file: `f${n}.jpg`, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { } });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1080, maxHeight: 1920 });
  // helpers
  const L = (s, o) => app.locator(s, o);
  const S = (fn, ...a) => p.evaluate(fn, ...a);
  /* map an element inside the (scaled, zoomed) phone to stage pixels ourselves, then tap exactly there */
  const tapEl = async loc => {
    await loc.evaluate(e => { if (getComputedStyle(e.closest('nav') || e).position !== 'fixed' && !e.closest('nav')) e.scrollIntoView({ block: 'center' }); }); await sleep(350);
    const r = await loc.evaluate(e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    const f = await p.evaluate(() => { const b = document.getElementById('app').getBoundingClientRect(); return { l: b.left, t: b.top, k: b.width / 390 }; });
    const x = f.l + r.x * f.k, y = f.t + r.y * f.k;
    if (process.env.DBG) console.log('tap', await loc.evaluate(e => e.id || e.textContent), r, f, 'stage hit:', await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.id || e.tagName); }, [x, y]), 'inner hit:', await loc.evaluate((e, pt) => { const h = document.elementFromPoint(pt.x, pt.y); return h && (h.id || h.tagName + ':' + h.textContent.slice(0, 20)); }, r));
    await S(([x, y]) => tap(x, y), [x, y]); await sleep(180); await p.mouse.click(x, y);
  };
  const nav = async t => { await tapEl(L(`nav [data-tab="${t}"]`)); await sleep(350); };
  const scrollTo = async (sel, block = 'center') => { await app.evaluate(([s, bl]) => { const e = document.querySelector(s); (e.closest('.card') || e).scrollIntoView({ behavior: 'smooth', block: bl }); }, [sel, block]); };
  const top = () => app.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  const hideToast = () => app.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.display = 'none'; });
  const typeIn = async (sel, v, d = 70) => { await L(sel).scrollIntoViewIfNeeded(); await L(sel).click(); await L(sel).pressSequentially(v, { delay: d }); await sleep(80); };
  const END = (sub) => S(s => card(LOGO + '<div class="brand">MILES &amp; <em>MONEY</em></div><div class="s">' + s + '</div><div class="pill">🔗 Link in bio</div>'), sub);
  const zoomTo = async (sel, sc = 2.2) => { const ey = await app.evaluate(s => { const r = document.querySelector(s).closest('.card').getBoundingClientRect(); return r.top + r.height / 2; }, sel); await S(([e, z]) => zoom(e, z), [ey, sc]); await sleep(750); };
  const unzoom = async () => { await S(() => zoom(null)); await sleep(600); };
  const nearbyScene = async (capHtml, place) => {
    await S(h => cap(h), capHtml);
    if (!(await L('#t-more').isVisible())) await nav('t-more');
    await scrollTo('#placeGrid'); await sleep(900); await zoomTo('#placeGrid');
    await tapEl(L('#placeGrid a', { hasText: place }).first()); await sleep(200);
    await S(() => badge('📍 Opens Google Maps near you')); await sleep(2300); await S(() => badge('')); await unzoom();
  };
  // timelines
  const T = {
    v1: async () => {
      await S(() => card('<div class="t">Which delivery app pays you <em>BEST?</em> 🤔</div>')); await sleep(2800);
      await S(() => card('<div class="t">…after <em>fuel?</em> ⛽</div><div class="s">Most drivers never work it out.</div>')); await sleep(2800);
      await S(() => { hideCard(); cap('Log a shift in <em>30 seconds</em> ⏱️'); });
      await nav('t-add');
      for (const [s, v] of [['#fMiles', '38'], ['#fDel', '11'], ['#pe_0', '58.40'], ['#ph_0', '2.5'], ['#pe_1', '24'], ['#ph_1', '1.5'], ['#fFuel', '7.80']]) await typeIn(s, v, 80);
      await app.evaluate(() => document.getElementById('lvTake').scrollIntoView({ behavior: 'smooth', block: 'center' })); await sleep(1200);
      await tapEl(L('#btnSave')); await sleep(1200); await hideToast();
      await S(() => cap('Your <em>REAL £/hour</em> for each app 👀')); await scrollTo('#oApps'); await sleep(4000);
      await S(() => cap('Real take-home <em>after fuel</em> 💷')); await top(); await sleep(700); await scrollTo('.hero'); await sleep(2400);
      await nearbyScene('Food, toilets &amp; parking <em>near you</em> 📍', 'Toilets');
      await END('Free app for UK delivery drivers'); await sleep(3200);
    },
    nearby: async () => {
      await S(() => card('<div class="t">On shift and need a <em>toilet?</em> 🚽</div>')); await sleep(2400);
      await S(() => card('<div class="t">Food? 🍔 Parking? 🅿️<br><em>Fuel?</em> ⛽</div><div class="s">A break between drops?</div>')); await sleep(2400);
      await S(() => { hideCard(); cap('All in <em>one tap</em> 👇'); });
      await nav('t-more'); await scrollTo('#placeGrid'); await sleep(900); await zoomTo('#placeGrid'); await sleep(500);
      await S(() => cap('Food, cafés, toilets, <em>fuel &amp; EV</em>')); await sleep(400);
      await tapEl(L('#placeGrid a', { hasText: 'Food' }).first()); await S(() => badge('📍 Opens Google Maps near you')); await sleep(2000); await S(() => badge(''));
      await S(() => cap('Parking, <em>van &amp; lorry parking</em>, services')); await sleep(400);
      await tapEl(L('#placeGrid a', { hasText: 'Van & lorry parking' }).first()); await S(() => badge('📍 Opens Google Maps near you')); await sleep(2000); await S(() => badge(''));
      await S(() => cap('Rest, food &amp; parking <em>near you</em> 📍')); await sleep(400);
      await tapEl(L('#placeGrid a', { hasText: 'Motorway services' }).first()); await S(() => badge('📍 Opens Google Maps near you')); await sleep(1800); await S(() => badge('')); await unzoom();
      await END('Free app for UK delivery drivers'); await sleep(3000);
    },
    tour: async () => {
      await S(() => card('<div class="t">The app every <em>delivery driver</em> needs 🚗🛵</div><div class="s">10 things it does for you 👇</div>')); await sleep(3000);
      const step = (n, h) => S(([n, h]) => { num(n); cap(h); }, [n, h]);
      await S(() => hideCard());
      await step('1 / 10', 'Log <em>every app</em> in one place');
      await nav('t-add');
      for (const [s, v] of [['#fMiles', '38'], ['#pe_0', '58.40'], ['#ph_0', '2.5'], ['#pe_1', '24'], ['#ph_1', '1.5'], ['#fFuel', '7.80']]) await typeIn(s, v, 55);
      await tapEl(L('#btnSave')); await sleep(900); await hideToast(); console.log('after save, take-home:', await L('#oTake').textContent());
      await step('2 / 10', 'Real <em>take-home</em> &amp; £/hour'); await top(); await sleep(2800);
      await step('3 / 10', 'See which app <em>pays best</em>'); await scrollTo('#oApps'); await sleep(3000);
      await step('4 / 10', 'Week, month &amp; <em>tax year</em>'); await top(); await sleep(600);
      await tapEl(L('#pChips [data-p="month"]')); await sleep(900); await tapEl(L('#pChips [data-p="week"]')); await sleep(300);
      await scrollTo('#o8'); await sleep(2200);
      await step('5 / 10', 'Tax estimate with <em>55p a mile</em>');
      await nav('t-tax'); await L('#xYear').selectOption('this'); await L('#xEarn').fill('28000'); await L('#xOther').fill('600'); await L('#xMiles').fill('14000');
      await scrollTo('#btnEst'); await sleep(700); await tapEl(L('#btnEst')); await sleep(300); console.log('estimate shown:', await L('#xOut .hero').count() === 1); await scrollTo('#xOut .hero'); await sleep(2600);
      await step('6 / 10', '<em>Making Tax Digital</em> ready'); await scrollTo('#mtd'); await sleep(2800);
      await step('7 / 10', 'Fuel diary: <em>cheapest price</em> ⛽'); await nav('t-more'); await scrollTo('#fuelInfo'); await sleep(3000);
      await step('8 / 10', 'Snap your <em>receipts</em> 🧾'); await scrollTo('#recList', 'end'); await sleep(2800);
      await step('9 / 10', 'Food, toilets &amp; <em>parking nearby</em> 📍'); await scrollTo('#placeGrid'); await sleep(800); await zoomTo('#placeGrid');
      await tapEl(L('#placeGrid a', { hasText: 'Toilets' }).first()); await S(() => badge('📍 Opens Google Maps near you')); await sleep(2300); await S(() => badge('')); await unzoom();
      await step('10 / 10', 'Private. <em>Offline.</em> Backups. 🔒'); await scrollTo('#btnExpJson'); await sleep(3000);
      await S(() => num(''));
      await END('Free · Pro just £3.99 one-off'); await sleep(3500);
    },
  };
  await T[which]();
  const stop = Date.now() / 1000; await cdp.send('Page.stopScreencast'); await sleep(300);
  // screencast timestamps and Date.now share the wall clock
  let list = '';
  frames.forEach((f, i) => { const next = i + 1 < frames.length ? frames[i + 1].t : stop; list += `file '${f.file}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`; });
  list += `file '${frames[frames.length - 1].file}'\n`;
  fs.writeFileSync(path.join(dir, 'list.txt'), list);
  await b.close(); srv.close();
  const out = path.join(HERE, '..', 'videos', { v1: 'video-1-which-app-pays-best.mp4', nearby: 'video-2-find-food-toilets-parking.mp4', tour: 'video-3-full-app-tour.mp4' }[which]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-vf', 'fps=30,scale=1080:1920,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', out]);
  console.log('maps opened:', opened.join(' | ')); console.log(which, 'frames', frames.length, 'secs', (stop - frames[0].t).toFixed(1), '->', path.basename(out));
})().catch(e => { console.error(e); process.exit(1); });
