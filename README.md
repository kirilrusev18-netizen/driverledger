# Progetto 1 – Miles & Money

A free app for UK delivery drivers (Uber Eats, Deliveroo, Just Eat, Amazon Flex, Evri, DPD and more), with a **£3.99 one-off Pro upgrade**.

- **Live app:** https://kirilrusev18-netizen.github.io/driverledger/
- **Shop (Polar):** https://buy.polar.sh/polar_cl_8BJKWrOlwO4Q1RXgfmSmVfIeF3itBpqQDC8bN1CMfp8
- **Privacy policy:** https://kirilrusev18-netizen.github.io/driverledger/privacy.html

## Where things stand (11 December 2026, project paused here)
- ✅ App live on GitHub Pages and tested on iPhone and Android
- ✅ Pro £3.99 one-off through Polar; **free trial is 7 days** (was 14), with a reminder in the last 3 days
- ✅ Find nearby (food, toilets, parking…) fixed and tested on a phone
- ✅ 6 videos made (`marketing/videos/`). Posted on TikTok: the tour, the story video and the 8-second hook
- ✅ First Facebook posts made in 2 driver groups (10 Dec)
- 📊 Results so far: TikTok story video 520 views, but average watch 2.9s. Lesson: text must be on screen from the very first frame, keep videos 8–10s, real phone footage beats animation. Polar sales: £0 so far (trials still running)
- ⏭️ **When we come back:**
  1. Check TikTok numbers for the 8-second video and Polar → Orders
  2. Keep posting in Facebook groups (2–3 a day, Version A/B texts in `marketing/POSTS.md`) and cross-post videos to Instagram Reels, YouTube Shorts and Facebook Reels
  3. Film 3 real seconds from the car; Claude turns it into a short video
  4. Optional: free visitor counting (GoatCounter, needs your own free account), Google Play listing ($25 once)
  5. January tax-season content (deadline 31 January), the best month to sell

## What's in this folder
| Path | What it is |
|---|---|
| `index.html` | The whole app (pages, logic, Pro, tax rules) |
| `privacy.html` | Privacy policy page |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Lets the app install on phones and work offline |
| `LAUNCH.md` | Setup guide: GitHub Pages, Polar, the optional licence relay |
| `worker/licence-proxy.js` | Optional relay if browsers ever can't reach Polar (not needed now) |
| `tests/logic.test.js` | Checks the maths: tax, NI, mileage, weeks, CSV |
| `tests/e2e/` | Full browser tests: whole app, Pro purchase, Find nearby |
| `marketing/videos/` | 6 vertical adverts (no sound; add music when posting). Best style: video-6, 8 seconds |
| `marketing/graphics/`, `marketing/screenshots/` | Images for posts (sample data) |
| `marketing/POSTS.md` | All posts, captions, scripts and the posting plan |
| `marketing/tools/` | Scripts that made the videos and images, to re-make them after app changes |

## Key settings (in `index.html`)
- **Pro shop:** the `PRO` block near the top of the script (checkout link, Polar organisation ID, licence benefit ID, price `£3.99`, 7-day trial).
- **Tax figures:** `DEFAULT_RULES` (2026/27: personal allowance £12,570, 20/40/45%, Class 4 NI 6%/2%, 55p/25p mileage, motorbike 24p, £1,000 trading allowance, minimum wage £12.71). **Update every April.**
- **Delivery apps list:** `PLATFORMS`.
- **Find nearby places:** `PLACES`.

## How to change the app (with Claude)
Open a session on this repository and say what you want, for example "add Bolt Food to the apps list" or "update the tax figures for 2027/28". Claude makes the change on a branch, runs the tests and opens a pull request. **You tap Merge** and the live app updates in about 2 minutes. On your phone, close and reopen the app to load the new version.

Every time the app changes, bump the version in `sw.js` (`milesmoney-vN`) so phones load the new copy.

## Run the tests
Needs Node.js, plus Playwright with Chromium for the browser tests.
```
node tests/logic.test.js
node tests/e2e/full-app.test.js
node tests/e2e/pro-purchase.test.js
node tests/e2e/find-nearby.test.js
```

## Re-make the videos and images
After changing how the app looks:
```
node marketing/tools/rec.js tour      # also: v1, nearby
node marketing/tools/shots.js         # graphics + screenshots
```
These use sample data from `marketing/tools/seed.js`. Needs Node.js, Playwright and ffmpeg.

## Good to know
- Drivers' data stays on their own phones. There's no server and no account. Remind users to download backups.
- Pro licence keys are checked with Polar every 3 days; a refund switches Pro off.
- Lemon Squeezy was the first payment choice but is shutting down (March 2027), so Polar is used instead.
- The app gives estimates only; it is not HMRC-recognised software. Keep that wording in all marketing.
