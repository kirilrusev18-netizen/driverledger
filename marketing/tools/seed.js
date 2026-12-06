// realistic sample data: this week (Mon 30 Nov - Sun 6 Dec 2026) + 7 earlier weeks
module.exports = function seed() {
  const iso = d => d.toISOString().slice(0, 10);
  const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
  const days = []; let id = 0;
  const add = (date, earn, hrs, miles, del, fuel, park) => days.push({ id: 'd' + (id++), date, veh: 'car', miles, del, earn, hrs, fuel, park: park || 0, other: 0, note: '' });
  add('2026-11-30', { 'Uber Eats': 62.4, 'Deliveroo': 28.5 }, { 'Uber Eats': 3, 'Deliveroo': 2 }, 48, 14, 9.2);
  add('2026-12-01', { 'Uber Eats': 71.8, 'Just Eat': 22 }, { 'Uber Eats': 3.5, 'Just Eat': 1.5 }, 55, 16, 10.4, 2);
  add('2026-12-02', { 'Deliveroo': 54.2, 'Uber Eats': 31 }, { 'Deliveroo': 3.5, 'Uber Eats': 1.5 }, 44, 13, 8.6);
  add('2026-12-04', { 'Uber Eats': 96.5, 'Deliveroo': 41.3 }, { 'Uber Eats': 4.5, 'Deliveroo': 2.5 }, 78, 22, 14.1, 3);
  add('2026-12-05', { 'Uber Eats': 118.2, 'Just Eat': 46, 'Deliveroo': 30 }, { 'Uber Eats': 5, 'Just Eat': 2.5, 'Deliveroo': 2 }, 96, 28, 17.3);
  // earlier weeks: steady pattern with variation (deterministic)
  const weekly = [312, 288, 341, 365, 298, 377, 402]; // target take-home per week, oldest first
  weekly.forEach((target, w) => {
    const mon = D(2026, 10, 12 + 7 * w);
    [0, 2, 4, 5].forEach((off, k) => {
      const d = new Date(mon); d.setUTCDate(d.getUTCDate() + off);
      const share = [0.2, 0.22, 0.27, 0.31][k], take = target * share, fuel = Math.round(take * 0.11 * 10) / 10;
      const ue = Math.round((take + fuel) * 0.62 * 10) / 10, dr = Math.round((take + fuel - ue) * 10) / 10;
      add(iso(d), { 'Uber Eats': ue, 'Deliveroo': dr }, { 'Uber Eats': Math.round(ue / 20 * 2) / 2, 'Deliveroo': Math.round(dr / 15 * 2) / 2 }, Math.round(take / 1.9), Math.round(take / 6), fuel);
    });
  });
  return {
    state: { v: 2, profile: { name: '', apps: ['Uber Eats', 'Deliveroo', 'Just Eat'], veh: 'car', setupDone: true }, days,
      fills: [{ id: 'f1', date: '2026-11-30', stn: 'Supermarket, Ring Road', lit: 32.4, ppl: 134.9 }, { id: 'f2', date: '2026-12-03', stn: 'Town centre garage', lit: 28.1, ppl: 139.9 }, { id: 'f3', date: '2026-12-05', stn: 'Motorway services', lit: 20.5, ppl: 152.9 }],
      recs: (() => { const r = require('./receipts.json'); return [{ id: 'r1', date: '2026-12-05', label: 'Parking', amt: 3.2, img: r.park }, { id: 'r2', date: '2026-12-01', label: 'Phone holder + charger', amt: 14.99, img: r.kit }]; })(), taxPct: 20, lastBackup: '2026-12-06' },
    pro: { key: 'XXXX-XXXX-XXXX', inst: 'demo', ok: true, checked: Date.now(), trial: '2026-12-01', lapsed: false }
  };
};
