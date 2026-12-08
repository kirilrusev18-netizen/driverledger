// Run: node tests/logic.test.js  (pulls the pure functions out of index.html)
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const src = html.split("<script>")[1].split("/* ===== Miles & Money: app ===== */")[0];
const m = { exports: {} }; new Function("module", src)(m); const L = m.exports;
const R = L.DEFAULT_RULES; let n = 0;
function t(name, fn) { fn(); n++; console.log("ok -", name); }

t("mileage 2026/27: 55p then 25p", () => {
  assert.strictEqual(L.mileageClaim("car", 10000, R), 5500);
  assert.strictEqual(L.mileageClaim("van", 12000, R), 6000);
  assert.strictEqual(L.mileageClaim("motorcycle", 1000, R), 240);
  assert.strictEqual(L.mileageClaim("ebike", 1000, R), 0);
});
t("income tax bands", () => {
  assert.strictEqual(L.incomeTax(12570, R), 0);
  assert.strictEqual(L.incomeTax(50270, R), 7540);
  assert.strictEqual(L.incomeTax(60000, R), 7540 + 9730 * 0.4);
  assert.strictEqual(L.incomeTax(125140, R), 7540 + 87440 * 0.4);
});
t("class 4 NI", () => {
  assert.strictEqual(L.class4(12570, R), 0);
  assert.strictEqual(L.class4(30000, R), 1045.8);
  assert.strictEqual(L.class4(60000, R), 2262 + 194.6);
});
t("trading allowance used when costs are small", () => {
  const e = L.estimateTax({ method: "actual", earn: 5000, other: 100, act: 200 }, R);
  assert.ok(e.useTA); assert.strictEqual(e.profit, 4000);
  const f = L.estimateTax({ method: "simple", veh: "car", earn: 30000, other: 500, miles: 10000 }, R);
  assert.ok(!f.useTA); assert.strictEqual(f.profit, 24000);
});
t("week starts Monday and survives the October clock change", () => {
  const sel = new Date(2026, 11, 5); // Sat 5 Dec 2026
  const s = L.weeklySeries([], sel, 8).map(x => L.shortDate(x.start));
  assert.deepStrictEqual(s, ["12 Oct", "19 Oct", "26 Oct", "2 Nov", "9 Nov", "16 Nov", "23 Nov", "30 Nov"]);
  const r = L.periodRange("week", sel);
  assert.strictEqual(L.isoOf(r.start), "2026-11-30"); assert.strictEqual(L.isoOf(r.end), "2026-12-07");
  assert.strictEqual(L.isoOf(L.periodRange("last", sel).start), "2026-11-23");
});
t("tax year and MTD quarters", () => {
  const ty = L.taxYearRange(new Date(2026, 3, 5));
  assert.strictEqual(L.isoOf(ty.start), "2025-04-06");
  const q = L.mtdQuarters(new Date(2026, 3, 6));
  assert.strictEqual(L.isoOf(q[0].due), "2026-08-07");
  assert.strictEqual(L.isoOf(q[3].end), "2027-04-06");
  assert.strictEqual(L.isoOf(q[3].due), "2027-05-07");
});
t("day totals, hours per app, period sums", () => {
  const days = [
    { date: "2026-12-01", miles: 40, del: 12, earn: { "Uber Eats": 60, "Deliveroo": 30 }, hrs: { "Uber Eats": 3, "Deliveroo": 2 }, fuel: 10, park: 2, other: 0 },
    { date: "2026-12-01", miles: 5, earn: { "Just Eat": 10 }, hrs: {}, hours: 1, fuel: 0, park: 0, other: 0 },
    { date: "2026-12-02", miles: 10, earn: {}, hrs: {}, fuel: 30, park: 0, other: 0 }];
  const s = L.sumDays(days, 20);
  assert.strictEqual(s.earned, 100); assert.strictEqual(s.costs, 42); assert.strictEqual(s.profit, 58);
  assert.strictEqual(s.pot, 11.6); assert.strictEqual(s.hours, 6); assert.strictEqual(s.days, 2);
  const bp = L.byPlatform(days); assert.strictEqual(bp["Uber Eats"].earn / bp["Uber Eats"].hours, 20);
});
t("CSV keeps negative numbers as numbers but blocks formula text", () => {
  assert.strictEqual(L.csvCell(-5.5), "-5.5");
  assert.strictEqual(L.csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  const csv = L.toCsv([{ date: "2026-12-02", veh: "car", miles: 1, earn: {}, hrs: {}, fuel: 30 }], 20);
  assert.ok(csv.split("\n")[1].includes(",-30,"));
});
t("backups and dates validated", () => {
  assert.ok(L.validBackup({ days: [{ date: "2026-12-01" }] }));
  assert.ok(!L.validBackup({ days: [{ date: "2026-02-31" }] }));
  assert.strictEqual(L.esc("<b>"), "&lt;b&gt;");
});
t("Pro trial and licence product check", () => {
  const now = new Date(2026, 11, 5);
  assert.strictEqual(L.trialDaysLeft("2026-12-05", 14, now), 14);
  assert.strictEqual(L.trialDaysLeft("2026-11-25", 14, now), 4);
  assert.strictEqual(L.trialDaysLeft("2026-10-01", 14, now), 0);
  assert.strictEqual(L.trialDaysLeft("", 14, now), 0);
  assert.strictEqual(L.trialDaysLeft("2026-12-01", 7, now), 3); // 7-day trial started Tue 1 Dec
  const cfg = { organizationId: "org1", benefitId: "ben1" };
  const ok = { status: "granted", organization_id: "org1", benefit_id: "ben1", expires_at: null };
  assert.ok(L.licenceOk(ok, cfg, now));
  assert.ok(!L.licenceOk({ ...ok, status: "revoked" }, cfg, now));
  assert.ok(!L.licenceOk({ ...ok, benefit_id: "other" }, cfg, now));
  assert.ok(!L.licenceOk({ ...ok, organization_id: "org2" }, cfg, now));
  assert.ok(!L.licenceOk({ ...ok, expires_at: "2026-12-01T00:00:00Z" }, cfg, now));
  assert.ok(L.licenceOk({ ...ok, expires_at: "2027-12-01T00:00:00Z" }, cfg, now));
  assert.ok(!L.licenceOk(null, cfg, now));
});
console.log(n + " tests passed");
