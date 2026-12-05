# Miles & Money — launch checklist

The app is one offline web app (`index.html`). There is no server, no account and nothing to pay to run it.

## 1. Put it online (free)
1. On GitHub: **Settings → Pages → Deploy from branch →** pick your main branch and the `/ (root)` folder.
2. Your app is then live at `https://<your-username>.github.io/driverledger/`.
3. Open it on your phone and install it (Safari: Share → Add to Home Screen. Chrome: ⋮ → Install app).

## 2. Get it into app stores
- **Google Play:** go to pwabuilder.com, paste your Pages URL and download the Android package. A Play developer account costs a one-off US$25.
- **Apple App Store:** PWABuilder also makes an iOS package. Apple charges US$99 a year, and Apple is stricter about apps that are only a website.

## 3. Ways to charge (pick one)
| Model | How | Cost to you |
|---|---|---|
| Paid app on Google Play (e.g. £2.99) | Set the price in Play Console | Google takes 15% |
| Free with a "Pro" unlock | Needs licence checking or Play Billing. Ask Claude to build it once you choose | 15% |
| Sell a download / bundle | Gumroad or Lemon Squeezy. Sell the app with a "driver tax pack" PDF | ~5–10% per sale |

## 4. Before you charge money
- Add a short privacy policy page. The app stores no data off the device, so the policy can be short. Both stores require one.
- Check the tax figures each April against GOV.UK and update `DEFAULT_RULES` in `index.html`.
- Do not call it "HMRC-recognised" or "MTD software". It is not, and the app says so.
- Run `node tests/logic.test.js` after any change to the maths.
