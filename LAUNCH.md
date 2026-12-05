# Miles & Money — launch checklist

Free app + paid **Pro** upgrade. No server is needed. Payments run through **Polar** (polar.sh).
Polar is the "merchant of record": it takes the payment, handles UK VAT and other sales taxes, emails receipts and licence keys, and pays you out.
Polar's fee was about 4% + 40¢ per sale with no monthly fee when this was written. Check polar.sh/pricing.

> Lemon Squeezy was the first choice but is closing: no new sign-ups since 16 Nov 2026, and payments stop 31 Mar 2027.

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

## Step 2. Set up Polar (free, about 20 min)
1. Go to **polar.sh**, sign up and create an organisation called **Miles & Money**.
2. **Finance / Payouts:** connect your bank account through Polar's payout setup (it uses Stripe). You'll be asked for photo ID.
3. **Benefits → New benefit → License Keys.** Name it "Miles & Money Pro licence", set **activation limit 3**
   (phone, tablet, new phone). Leave "expires" off: the key is revoked automatically if a subscription ends.
4. **Products → New product:** "Miles & Money Pro", **recurring**, £2.99 a month. Add a yearly price of £24.99 if you want one.
   If Polar doesn't offer pounds, use $3.99 / $29.99 and change `price` and `priceNote` in `index.html` to match.
   Attach the licence key benefit to the product. Publish.
5. **Checkout links → New link** for the product and copy it.
6. Copy your **Organization ID** (Settings) and the licence benefit's **ID** (Benefits page).
7. In `index.html`, near the top of the script, fill in:
   ```js
   var PRO = {
     checkoutUrl: "https://buy.polar.sh/polar_cl_xxxx",
     organizationId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
     benefitId: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
     sandbox: false,
   ```
8. **Test first:** do steps 1–6 at **sandbox.polar.sh** (free test mode with test cards), put those IDs in with `sandbox: true`,
   buy Pro with test card 4242 4242 4242 4242, paste the emailed key into **GET PRO → Activate**, and check the badge says **PRO**.
   Then switch to your live IDs with `sandbox: false`.

## Step 3. If Activate says "Could not reach the licence server"
Some browsers may block direct calls to Polar. Use the free relay:
1. Make a free account at cloudflare.com → **Workers & Pages → Create → Worker** → paste `worker/licence-proxy.js` → Deploy.
2. In the worker's **Settings → Variables**, add `ALLOWED_ORIGIN` = `https://<your-github-name>.github.io` and `ORG_ID` (add `SANDBOX` = `true` while testing).
3. Put the worker address (e.g. `https://mm-licence.yourname.workers.dev`) in `PRO.proxyUrl`.

## Step 4. Get your first customers (free)
- Post in driver Facebook groups and Reddit (r/UKcouriers, r/deliveroos, r/UberEATS). Show a screenshot of the
  **"Week by app"** £/hour card. That's the hook.
- Short TikTok/Shorts: "I tracked a week on 3 apps: here's my REAL hourly pay after fuel".
- January is peak season: drivers are filing tax returns. Push the tax estimate then.

## Google Play (later)
Google requires its own billing for digital upgrades in Play Store apps. Inside a Play Store install the app already
hides the Polar buy button. To sell Pro there, add Play Billing (ask Claude) or list the Play version as a paid app.
Until then, launch on the web, where you keep the most money.

## Every April
Check the tax figures against GOV.UK and update `DEFAULT_RULES` in `index.html`. Run `node tests/logic.test.js`.

## Good to know
- The licence check runs on the phone, so a technical user could get round it. That's normal for low-priced apps. Keys are
  checked against your organisation and licence benefit, so keys from other products don't work.
- If a subscription is cancelled or refunded, Pro switches off at the next check (every 3 days when online). The user's days are untouched.
