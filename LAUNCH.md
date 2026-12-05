# Miles & Money — launch checklist

Free app + paid **Pro** upgrade. No server is needed. Payments run through **Lemon Squeezy**. It has no monthly fee and takes about 5% + 50¢ a sale. As "merchant of record" it also handles UK VAT and the receipts for you.

## What's free and what's Pro
| Free forever | Pro (14-day free trial for every new user) |
|---|---|
| Log unlimited days, edit, delete | Real £ per hour **by app** |
| This week / last week totals, take-home, £/hour | Month and tax-year totals + 8-week chart |
| Days list, fuel diary, find nearby | Tax estimate (income tax + NI, trading allowance) |
| Backup, restore, CSV download, so data is never locked | Making Tax Digital quarterly figures, receipt photos |

## Step 1. Put the app online (free, 5 min)
1. GitHub repo → **Settings → Pages** → Source: *Deploy from a branch* → choose your main branch, folder `/ (root)` → Save.
2. The app's address is `https://<your-github-name>.github.io/driverledger/`.
3. Optional: add a support email to the Contact section of `privacy.html`. Use a separate one, not your personal email.

## Step 2. Set up Lemon Squeezy (free, 20 min)
1. Sign up at lemonsqueezy.com and create a store. Complete identity and payout setup (bank account).
2. **Products → New product** → name it "Miles & Money Pro".
   - Pricing: **Subscription**, £2.99 monthly. Add a second variant at £24.99 yearly if you want both.
   - Turn on **Generate license keys**. Set the activation limit to **3** (phone, tablet, new phone).
3. Publish, then copy the product's **Checkout link** (Share button).
4. Find the **store ID** (Settings → Stores) and the **product ID** (shown in the product's URL or details).
5. In `index.html`, near the top of the script, fill in:
   ```js
   var PRO = {
     checkoutUrl: "https://yourstore.lemonsqueezy.com/buy/xxxx",
     storeId: 12345,
     productId: 67890,
   ```
   Change `price` / `priceNote` if you pick other prices. Commit, and GitHub Pages updates in about a minute.
6. Lemon Squeezy's **Test mode** lets you buy with a test card. Do one test purchase, paste the emailed key into
   **GET PRO → Activate** and check the badge says **PRO**.

## Step 3. If Activate says "Could not reach the licence server"
Some browsers block direct calls to Lemon Squeezy. Use the free relay:
1. Make a free account at cloudflare.com → **Workers & Pages → Create → Worker** → paste `worker/licence-proxy.js` → Deploy.
2. In the worker's **Settings → Variables**, add `ALLOWED_ORIGIN` = `https://<your-github-name>.github.io`, `STORE_ID` and `PRODUCT_ID`.
3. Put the worker address (e.g. `https://mm-licence.yourname.workers.dev`) in `PRO.proxyUrl`.

## Step 4. Get your first customers (free)
- Post in driver Facebook groups and Reddit (r/UKcouriers, r/deliveroos, r/UberEATS). Show a screenshot of the
  **"Week by app"** £/hour card. That's the hook.
- Short TikTok/Shorts: "I tracked a week on 3 apps: here's my REAL hourly pay after fuel".
- January is peak season: drivers are filing tax returns. Push the tax estimate then.

## Google Play (later)
Google requires its own billing for digital upgrades in Play Store apps. Inside a Play Store install the app already
hides the Lemon Squeezy buy button. To sell Pro there, add Play Billing (ask Claude) or list the Play version as a paid app.
Until then, launch on the web, where you keep the most money.

## Every April
Check the tax figures against GOV.UK and update `DEFAULT_RULES` in `index.html`. Run `node tests/logic.test.js`.

## Good to know
- The licence check runs on the phone, so a technical user could get round it. That's normal for low-priced apps, and the
  check against your store and product IDs stops keys from other products being reused.
- If a subscription is cancelled or refunded, Pro switches off at the next check (every 3 days when online). The user's days are untouched.
