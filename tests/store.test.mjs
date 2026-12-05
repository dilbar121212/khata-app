// Silkyline Khata — store unit tests. Run: node tests/store.test.mjs
// Plain node:assert, no test framework needed.
import assert from 'node:assert/strict';
import {
  CATEGORIES, activeBusiness, addMonths, applyGoogleUser, bcBalanceSheet, bcCanAddMember, bcCanDeleteMember,
  bcCurrentMonth, bcCycle, bcDuration, bcEligible, bcHasPaidAny, bcHasReceived,
  bcHisaab, bcIsPaid, bcLastDraw, bcMonths, bcMonthWinner, bcNextDrawMonth,
  bcPaidCount, bcPot, bcWinMonth, bcWinners, buildCommittee, buildEntry,
  buildExport, buildReceiptData, cashbookTotals, createBusiness, customerEntries, customerMonthTotals,
  customerTotals, dashboardTotals, deleteBcMember, emptyState, ensureProfiles, fmtDate, fmtMoney,
  fmtPKR, hashPin, lastMonthKey, loadState, monthKey, monthLabel, pinMatches,
  purgeDeleted, receiptWhatsAppText, restoreDeleted, saveState, signOutToLocal, softDeleteCashbook,
  softDeleteCustomer, softDeleteEntry, STORAGE_KEY, switchBusiness, thisMonthKey, updateBcMember, updateBusinessInfo, validateCommittee, validateEntry,
  validateImport,
} from '../src/store.js';

let pass = 0;
function check(name, fn) {
  fn();
  pass++;
  console.log('ok - ' + name);
}

// ---------- helpers ----------
const memStorage = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, v); },
    removeItem: (k) => { m.delete(k); },
  };
};

// ---------- itemized udhaar ----------
check('udhaar entry auto-totals qty x rate', () => {
  const e = buildEntry({ type: 'udhaar', category: 'electronics', item: 'Mobile', qty: '2', rate: '50000', date: '2026-12-04', note: '' }, 'c1');
  assert.equal(e.amount, 100000);
  assert.equal(e.category, 'electronics');
  assert.equal(e.item, 'Mobile');
  assert.equal(e.type, 'udhaar');
});

check('udhaar entry with decimals (Chawal 10kg)', () => {
  const e = buildEntry({ type: 'udhaar', category: 'kirana', item: 'Chawal 10kg', qty: '10', rate: '285', date: '2026-12-04', note: '' }, 'c1');
  assert.equal(e.amount, 2850);
});

check('cash entry keeps typed amount, no item', () => {
  const e = buildEntry({ type: 'cash', amount: '15000', date: '2026-12-04', note: '' }, 'c1');
  assert.equal(e.amount, 15000);
  assert.equal(e.category, null);
  assert.equal(e.item, '');
});

check('validateEntry rejects missing item / qty / rate', () => {
  assert.equal(validateEntry({ type: 'udhaar', category: 'electronics', item: '', qty: '1', rate: '100', date: '2026-12-04' }), 'errItemRequired');
  assert.equal(validateEntry({ type: 'udhaar', category: 'electronics', item: 'Mobile', qty: '0', rate: '100', date: '2026-12-04' }), 'errQtyRequired');
  assert.equal(validateEntry({ type: 'udhaar', category: 'electronics', item: 'Mobile', qty: '1', rate: '0', date: '2026-12-04' }), 'errRateRequired');
  assert.equal(validateEntry({ type: 'udhaar', category: '', item: 'Mobile', qty: '1', rate: '100', date: '2026-12-04' }), 'errCategoryRequired');
  assert.equal(validateEntry({ type: 'cash', amount: '0', date: '2026-12-04' }), 'errAmountRequired');
  assert.equal(validateEntry({ type: 'udhaar', category: 'general', item: 'Bartan', qty: '3', rate: '500', date: '2026-12-04' }), '');
});

check('categories: electronics presets + general free text', () => {
  assert.deepEqual(CATEGORIES.electronics, ['Mobile', 'Laptop', 'TV', 'Fridge', 'Fan', 'Washing Machine']);
  assert.ok(CATEGORIES.kirana.includes('Chawal'));
  assert.deepEqual(CATEGORIES.general, []);
});

check('customerTotals: udhaar - cash = balance', () => {
  const entries = [
    { customerId: 'c1', type: 'udhaar', amount: 100000, date: '2026-12-01' },
    { customerId: 'c1', type: 'udhaar', amount: 2850, date: '2026-12-02' },
    { customerId: 'c1', type: 'cash', amount: 30000, date: '2026-12-03' },
    { customerId: 'c2', type: 'udhaar', amount: 5000, date: '2026-12-01' },
  ];
  assert.deepEqual(customerTotals(entries, 'c1'), { udhaar: 102850, cash: 30000, balance: 72850 });
  assert.deepEqual(customerTotals(entries, 'c2'), { udhaar: 5000, cash: 0, balance: 5000 });
  assert.deepEqual(customerTotals(entries, 'cX'), { udhaar: 0, cash: 0, balance: 0 });
});

check('negative balance = dena (advance payment)', () => {
  const s = emptyState();
  s.customers = [{ id: 'c1', name: 'Ali', phone: '' }];
  s.entries = [{ customerId: 'c1', type: 'cash', amount: 5000, date: '2026-12-04' }];
  const d = dashboardTotals(s, '2026-12-04');
  assert.equal(d.totalUdhaar, 0);
  assert.equal(d.totalDena, 5000);
});

// ---------- month-wise ----------
check('monthKey / labels', () => {
  assert.equal(monthKey('2026-12-04'), '2026-12');
  assert.equal(monthLabel('2026-12', 'en'), 'Dec 2026');
  assert.equal(monthLabel('2026-12', 'ur'), 'دسمبر 2026');
  assert.equal(fmtDate('2026-12-04'), '04 Dec 2026');
  assert.equal(thisMonthKey(new Date(2026, 11, 4)), '2026-12');
  assert.equal(lastMonthKey(new Date(2026, 11, 4)), '2026-11');
  assert.equal(lastMonthKey(new Date(2026, 0, 15)), '2025-12');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-12', 10), '2027-10');
});

check('customerMonthTotals splits by month', () => {
  const entries = [
    { customerId: 'c1', type: 'udhaar', amount: 100000, date: '2026-11-20' },
    { customerId: 'c1', type: 'cash', amount: 20000, date: '2026-11-25' },
    { customerId: 'c1', type: 'udhaar', amount: 50000, date: '2026-12-02' },
    { customerId: 'c1', type: 'cash', amount: 10000, date: '2026-12-03' },
  ];
  assert.deepEqual(customerMonthTotals(entries, 'c1', '2026-12'), { udhaar: 50000, cash: 10000 });
  assert.deepEqual(customerMonthTotals(entries, 'c1', '2026-11'), { udhaar: 100000, cash: 20000 });
  assert.deepEqual(customerMonthTotals(entries, 'c1', '2026-10'), { udhaar: 0, cash: 0 });
});

check('customerEntries month filter all/this/last', () => {
  const now = new Date(2026, 11, 4);
  const entries = [
    { customerId: 'c1', type: 'udhaar', amount: 1, date: '2026-10-01', createdAt: 1 },
    { customerId: 'c1', type: 'udhaar', amount: 2, date: '2026-11-15', createdAt: 2 },
    { customerId: 'c1', type: 'cash', amount: 3, date: '2026-12-02', createdAt: 3 },
    { customerId: 'c2', type: 'udhaar', amount: 9, date: '2026-12-02', createdAt: 4 },
  ];
  assert.equal(customerEntries(entries, 'c1', 'all', now).length, 3);
  assert.equal(customerEntries(entries, 'c1', 'this', now).length, 1);
  assert.equal(customerEntries(entries, 'c1', 'last', now).length, 1);
  assert.equal(customerEntries(entries, 'c1', 'this', now)[0].amount, 3);
  // newest first
  assert.equal(customerEntries(entries, 'c1', 'all', now)[0].date, '2026-12-02');
});

// ---------- cashbook / dashboard ----------
check('cashbookTotals + dashboard today', () => {
  const s = emptyState();
  s.cashbook = [
    { type: 'in', amount: 20000, date: '2026-12-04' },
    { type: 'out', amount: 5000, date: '2026-12-04' },
    { type: 'in', amount: 3000, date: '2026-12-03' },
  ];
  assert.deepEqual(cashbookTotals(s.cashbook), { inTotal: 23000, outTotal: 5000, balance: 18000 });
  s.customers = [{ id: 'c1', name: 'Ali', phone: '' }];
  s.entries = [{ customerId: 'c1', type: 'udhaar', amount: 10000, date: '2026-12-04' }];
  const d = dashboardTotals(s, '2026-12-04');
  assert.equal(d.todayCount, 1);
  assert.equal(d.todayUdhaar, 10000);
  assert.equal(d.cashBalance, 18000);
});

check('fmtPKR', () => {
  assert.equal(fmtPKR(12500), 'Rs 12,500');
  assert.equal(fmtPKR(0), 'Rs 0');
});

// ---------- PIN ----------
check('PIN hash: deterministic, matches, wrong fails', () => {
  const h = hashPin('1234');
  assert.equal(typeof h, 'string');
  assert.ok(h.length > 0);
  assert.equal(hashPin('1234'), h);
  assert.notEqual(hashPin('4321'), h);
  assert.equal(pinMatches('1234', h), true);
  assert.equal(pinMatches('0000', h), false);
  assert.equal(pinMatches('1234', null), false);
});

// ---------- backup round-trip ----------
check('backup export/import round-trip via mock storage', () => {
  const s = emptyState();
  s.customers = [{ id: 'c1', name: 'Ali', phone: '0300' }];
  s.entries = [buildEntry({ type: 'udhaar', category: 'electronics', item: 'TV', qty: '1', rate: '85000', date: '2026-12-04', note: '' }, 'c1')];
  s.cashbook = [{ id: 'k1', date: '2026-12-04', type: 'in', category: 'sale', amount: 5000, note: '', createdAt: 1 }];
  s.committees = [buildCommittee({ name: 'Dec Committee', monthlyAmount: '5000', targetMembers: 10, startMonth: '2026-12' })];
  const exp = buildExport(s);
  assert.equal(validateImport(exp), '');
  assert.equal(validateImport({}), 'errBadFile');
  assert.equal(validateImport({ customers: 'x' }), 'errBadFile');
  const st = memStorage();
  assert.equal(saveState(st, s), true);
  const back = loadState(st);
  assert.equal(back.customers[0].name, 'Ali');
  assert.equal(back.entries[0].amount, 85000);
  assert.equal(back.committees[0].name, 'Dec Committee');
  assert.equal(loadState(memStorage()).customers.length, 0);
});

// ---------- BC / committee ----------
function mkBc() {
  const bc = buildCommittee({ name: 'December Committee', monthlyAmount: '5000', targetMembers: 3, startMonth: '2026-12' });
  bc.members = [
    { id: 'm1', name: 'Ali', phone: '', joinedAt: 1 },
    { id: 'm2', name: 'Bilal', phone: '', joinedAt: 2 },
    { id: 'm3', name: 'Usman', phone: '', joinedAt: 3 },
  ];
  return bc;
}

check('BC create + validate', () => {
  assert.equal(validateCommittee({ name: '', monthlyAmount: '5000', startMonth: '2026-12' }), 'errNameRequired');
  assert.equal(validateCommittee({ name: 'X', monthlyAmount: '0', startMonth: '2026-12' }), 'errAmountRequired');
  assert.equal(validateCommittee({ name: 'X', monthlyAmount: '5000', startMonth: '' }), 'errDateRequired');
  const bc = mkBc();
  assert.equal(bc.monthlyAmount, 5000);
  assert.equal(bc.targetMembers, 3);
  assert.equal(bcDuration(bc), 3);
  assert.equal(bcPot(bc), 15000);
});

check('BC schedule months = duration from start', () => {
  const bc = mkBc();
  assert.deepEqual(bcMonths(bc), ['2026-12', '2027-01', '2027-02']);
  assert.equal(bcNextDrawMonth(bc), '2026-12');
  assert.equal(bcCycle(bc), 0);
});

check('BC eligible excludes winners in current cycle, resets next cycle', () => {
  const bc = mkBc();
  assert.equal(bcEligible(bc).length, 3);
  bc.draws.push({ month: '2026-12', winnerId: 'm1', cycle: 0, drawnAt: 1 });
  assert.deepEqual(bcEligible(bc).map((m) => m.id), ['m2', 'm3']);
  assert.equal(bcNextDrawMonth(bc), '2027-01');
  assert.equal(bcMonthWinner(bc, '2026-12').name, 'Ali');
  assert.equal(bcMonthWinner(bc, '2027-01'), null);
  bc.draws.push({ month: '2027-01', winnerId: 'm2', cycle: 0, drawnAt: 2 });
  bc.draws.push({ month: '2027-02', winnerId: 'm3', cycle: 0, drawnAt: 3 });
  // Cycle complete: a new cycle starts immediately, everyone eligible again.
  assert.equal(bcCycle(bc), 1);
  assert.equal(bcEligible(bc).length, 3);
  assert.deepEqual(bcMonths(bc).slice(3), ['2027-03', '2027-04', '2027-05']);
  assert.equal(bcNextDrawMonth(bc), '2027-03');
  assert.equal(bcWinners(bc).length, 3);
});

check('BC payments tick per month per member', () => {
  const bc = mkBc();
  assert.equal(bcIsPaid(bc, '2026-12', 'm1'), false);
  assert.equal(bcPaidCount(bc, '2026-12'), 0);
  bc.payments.push({ month: '2026-12', memberId: 'm1', paidAt: 1 });
  bc.payments.push({ month: '2026-12', memberId: 'm2', paidAt: 2 });
  assert.equal(bcIsPaid(bc, '2026-12', 'm1'), true);
  assert.equal(bcIsPaid(bc, '2027-01', 'm1'), false);
  assert.equal(bcPaidCount(bc, '2026-12'), 2);
  assert.equal(bcPaidCount(bc, '2027-01'), 0);
});

check('BC member cap: cannot add beyond targetMembers', () => {
  const bc = mkBc();
  bc.targetMembers = 3;
  assert.equal(bcCanAddMember(bc), false);
  bc.members.pop();
  assert.equal(bcCanAddMember(bc), true);
  const noTarget = mkBc();
  noTarget.targetMembers = 0;
  assert.equal(bcCanAddMember(noTarget), true);
});

check('BC delete blocked for winner AND for anyone who paid (safety lock)', () => {
  const bc = mkBc();
  bc.draws.push({ month: '2026-12', winnerId: 'm1', cycle: 0, drawnAt: 1 });
  bc.payments.push({ month: '2026-12', memberId: 'm2', paidAt: 1 });
  assert.equal(bcHasReceived(bc, 'm1'), true);
  assert.equal(bcHasPaidAny(bc, 'm2'), true);
  assert.equal(bcHasPaidAny(bc, 'm3'), false);
  assert.equal(bcCanDeleteMember(bc, 'm1'), false);
  assert.equal(deleteBcMember(bc, 'm1'), false);
  assert.equal(bcCanDeleteMember(bc, 'm2'), false);
  assert.equal(deleteBcMember(bc, 'm2'), false);
  assert.equal(bc.members.length, 3);
  assert.equal(bc.payments.length, 1);
  // m3 never won, never paid: deletable, other records untouched.
  assert.equal(bcCanDeleteMember(bc, 'm3'), true);
  assert.equal(deleteBcMember(bc, 'm3'), true);
  assert.equal(bc.members.length, 2);
  assert.equal(bc.payments.length, 1);
  assert.equal(deleteBcMember(bc, 'mX'), false);
});

check('BC member edit: rename + phone, empty name rejected', () => {
  const bc = mkBc();
  assert.equal(updateBcMember(bc, 'm1', { name: '  Ahmed  ', phone: ' 0300 ' }), true);
  assert.equal(bc.members[0].name, 'Ahmed');
  assert.equal(bc.members[0].phone, '0300');
  assert.equal(updateBcMember(bc, 'm1', { name: '   ' }), false);
  assert.equal(bc.members[0].name, 'Ahmed');
  assert.equal(updateBcMember(bc, 'mX', { name: 'Z' }), false);
});

check('BC last draw + hisaab derived from persisted draws', () => {
  const bc = mkBc();
  assert.equal(bcLastDraw(bc), null);
  assert.deepEqual(bcHisaab(bc), { members: 3, winners: 0, distributed: 0, pot: 15000, remainingDraws: 3, remainingBalance: 45000 });
  bc.draws.push({ month: '2026-12', winnerId: 'm1', cycle: 0, drawnAt: 1 });
  bc.draws.push({ month: '2027-01', winnerId: 'm2', cycle: 0, drawnAt: 2 });
  assert.equal(bcLastDraw(bc).month, '2027-01');
  assert.equal(bcLastDraw(bc).winnerId, 'm2');
  assert.deepEqual(bcHisaab(bc), { members: 3, winners: 2, distributed: 30000, pot: 15000, remainingDraws: 1, remainingBalance: 15000 });
  // Cycle complete: a fresh cycle starts, remaining = full duration again.
  bc.draws.push({ month: '2027-02', winnerId: 'm3', cycle: 0, drawnAt: 3 });
  assert.equal(bcHisaab(bc).remainingDraws, 3);
  assert.equal(bcHisaab(bc).remainingBalance, 45000);
});

// ---------- v2.0.0 ----------
check('currency formatter: Rs / ₹ / ৳', () => {
  assert.equal(fmtMoney(12500, 'PKR'), 'Rs 12,500');
  assert.equal(fmtMoney(12500, 'INR'), '₹ 12,500');
  assert.equal(fmtMoney(12500, 'BDT'), '৳ 12,500');
  assert.equal(fmtMoney(0), 'Rs 0');
  assert.equal(fmtMoney(999, 'XXX'), 'Rs 999');
  assert.equal(fmtPKR(5000, 'INR'), '₹ 5,000');
});

check('BC duration = max(target, members) — legacy 13/10 shows 13/13', () => {
  const bc = mkBc();
  bc.targetMembers = 10; // target 10, 3 members
  assert.equal(bcDuration(bc), 10);
  for (let i = 4; i <= 13; i++) bc.members.push({ id: 'm' + i, name: 'M' + i, phone: '', joinedAt: i });
  assert.equal(bc.members.length, 13);
  assert.equal(bcDuration(bc), 13);
  assert.equal(bcCanAddMember(bc), false);
  assert.equal(bcPot(bc), 13 * 5000);
});

check('BC win month + current month + balance sheet', () => {
  const bc = mkBc();
  assert.equal(bcWinMonth(bc, 'm1'), null);
  assert.equal(bcCurrentMonth(bc), '2026-12');
  bc.draws.push({ month: '2026-12', winnerId: 'm1', cycle: 0, drawnAt: 1 });
  assert.equal(bcWinMonth(bc, 'm1'), '2026-12');
  assert.equal(bcWinMonth(bc, 'm2'), null);
  assert.equal(bcCurrentMonth(bc), '2027-01');
  bc.payments.push({ month: '2026-12', memberId: 'm1', paidAt: 1 });
  bc.payments.push({ month: '2026-12', memberId: 'm2', paidAt: 2 });
  bc.payments.push({ month: '2027-01', memberId: 'm3', paidAt: 3 });
  // collected = 3 payments x 5000; distributed = 1 draw x pot 15000.
  assert.deepEqual(bcBalanceSheet(bc), { collected: 15000, distributed: 15000, balance: 0 });
  bc.payments.push({ month: '2027-01', memberId: 'm1', paidAt: 4 });
  assert.deepEqual(bcBalanceSheet(bc), { collected: 20000, distributed: 15000, balance: 5000 });
});

// ---------- v2.0.1: printable receipt ----------
check('receipt data: payment uses selected currency, never hardcoded Rs', () => {
  const s = emptyState();
  s.settings.currency = 'INR';
  const bc = mkBc();
  // Ali paid Dec 2026 already: 1 of 3 months paid -> 2 months remain.
  bc.payments.push({ month: '2026-12', memberId: 'm1', paidAt: 1 });
  const r = buildReceiptData(s, bc, bc.members[0], '2026-12', 'payment');
  assert.equal(r.kind, 'payment');
  assert.equal(r.memberName, 'Ali');
  assert.equal(r.committeeName, 'December Committee');
  assert.equal(r.month, '2026-12');
  assert.equal(r.amount, 5000);
  assert.equal(r.amountText, '₹ 5,000');
  assert.equal(r.status, 'paid');
  assert.equal(r.remainingMonths, 2);
  assert.equal(r.remainingBalance, 10000);
  assert.equal(r.remainingBalanceText, '₹ 10,000');
});

check('receipt data: winner uses pot + BDT symbol + remaining draws balance', () => {
  const s = emptyState();
  s.settings.currency = 'BDT';
  const bc = mkBc();
  bc.draws.push({ month: '2026-12', winnerId: 'm1', cycle: 0, drawnAt: 1 });
  const r = buildReceiptData(s, bc, bc.members[0], '2026-12', 'winner');
  assert.equal(r.kind, 'winner');
  assert.equal(r.amount, 15000);
  assert.equal(r.amountText, '৳ 15,000');
  assert.equal(r.status, 'received');
  // 1 draw done of 3 -> 2 draws remain -> remaining balance 2 x 15000.
  assert.equal(r.remainingMonths, 2);
  assert.equal(r.remainingBalance, 30000);
  assert.equal(r.remainingBalanceText, '৳ 30,000');
});

check('receipt WhatsApp text: Ahmed exact format with selected currency', () => {
  const s = emptyState();
  s.settings.currency = 'INR';
  const bc = mkBc();
  const r = buildReceiptData(s, bc, bc.members[0], '2026-12', 'payment');
  const text = receiptWhatsAppText(r);
  assert.equal(text, '*Hisab Khata Receipt*\nMember: Ali\nCommittee: December Committee\nAmount: ₹ 5,000\nStatus: Paid Successfully');
  const rw = buildReceiptData(s, bc, bc.members[0], '2026-12', 'winner');
  assert.ok(receiptWhatsAppText(rw).includes('Status: BC Received'));
  assert.ok(receiptWhatsAppText(rw).includes('Amount: ₹ 15,000'));
});

console.log('\nAll ' + pass + ' store tests passed.');

// ---------- v3.0.0: business profiles, auth user, soft-delete ----------
check('v3 legacy migration: v2.1.2 store gains profile + user, data intact', () => {
  const legacy = {
    version: 1,
    customers: [{ id: 'c1', name: 'Ali', phone: '0300', createdAt: 1 }],
    entries: [buildEntry({ type: 'udhaar', category: 'kirana', item: 'Chawal', qty: '2', rate: '500', date: '2026-12-05', note: '' }, 'c1')],
    cashbook: [{ id: 'k1', date: '2026-12-05', type: 'in', category: 'sale', amount: 5000, note: '', createdAt: 1 }],
    committees: [],
    settings: { lang: 'ur', businessName: 'Ahmed Store', pinHash: null, pinEnabled: false, currency: 'PKR' },
  };
  const st = memStorage();
  st.setItem(STORAGE_KEY, JSON.stringify(legacy));
  const s = loadState(st);
  assert.equal(s.settings.welcomed, true);
  assert.equal(s.settings.businesses.length, 1);
  assert.equal(activeBusiness(s).name, 'Ahmed Store');
  assert.equal(s.customers.length, 1);
  assert.equal(customerTotals(s.entries, 'c1').balance, 1000);
  assert.equal(s.settings.user.authMode, 'local');
  assert.equal(s.settings.user.userName, '');
});

check('v3 fresh install: welcome not done, empty default business', () => {
  const st = memStorage();
  st.setItem(STORAGE_KEY, JSON.stringify({
    version: 1, customers: [], entries: [], cashbook: [], committees: [],
    settings: { lang: 'ur', businessName: 'Hisab Khata', pinHash: null, pinEnabled: false, currency: 'PKR' },
  }));
  const s = loadState(st);
  assert.equal(s.settings.welcomed, false);
  assert.equal(activeBusiness(s).name, '');
});

check('v3 business switching partitions data with zero loss', () => {
  const s = emptyState();
  ensureProfiles(s);
  s.customers = [{ id: 'c1', name: 'Ali', phone: '', createdAt: 1 }];
  s.entries = [buildEntry({ type: 'udhaar', category: 'kirana', item: 'Chawal', qty: '1', rate: '100', date: '2026-12-05', note: '' }, 'c1')];
  const p2 = createBusiness(s, { name: 'Second Shop' });
  assert.equal(s.customers.length, 0);
  assert.equal(activeBusiness(s).name, 'Second Shop');
  assert.equal(s.settings.businessName, 'Second Shop');
  assert.equal(switchBusiness(s, 'default'), true);
  assert.equal(s.customers.length, 1);
  assert.equal(customerTotals(s.entries, 'c1').balance, 100);
  assert.equal(switchBusiness(s, 'nope'), false);
});

check('v3 updateBusinessInfo syncs settings.businessName', () => {
  const s = emptyState();
  ensureProfiles(s);
  assert.equal(updateBusinessInfo(s, { name: 'My Shop', owner: 'Rashid', phone: '0300' }), true);
  assert.equal(activeBusiness(s).name, 'My Shop');
  assert.equal(activeBusiness(s).owner, 'Rashid');
  assert.equal(s.settings.businessName, 'My Shop');
});

check('v3 soft-delete + restore: entry, customer with entries, cashbook', () => {
  const s = emptyState();
  ensureProfiles(s);
  s.customers = [{ id: 'c1', name: 'Ali', phone: '', createdAt: 1 }];
  const e1 = buildEntry({ type: 'udhaar', category: 'general', item: 'Loan', qty: '1', rate: '500', date: '2026-12-05', note: '' }, 'c1');
  const e2 = buildEntry({ type: 'cash', amount: '200', date: '2026-12-05', note: '' }, 'c1');
  s.entries = [e1, e2];
  s.cashbook = [{ id: 'k1', date: '2026-12-05', type: 'in', category: 'sale', amount: 700, note: '', createdAt: 1 }];
  assert.equal(softDeleteEntry(s, e1.id), true);
  assert.equal(s.entries.length, 1);
  assert.equal(s.deletedItems.length, 1);
  assert.equal(restoreDeleted(s, s.deletedItems[0].id), true);
  assert.equal(s.entries.length, 2);
  assert.equal(softDeleteCashbook(s, 'k1'), true);
  assert.equal(s.cashbook.length, 0);
  assert.equal(softDeleteCustomer(s, 'c1'), true);
  assert.equal(s.customers.length, 0);
  assert.equal(s.entries.length, 0);
  assert.equal(restoreDeleted(s, s.deletedItems.find((d) => d.kind === 'customer').id), true);
  assert.equal(s.customers.length, 1);
  assert.equal(s.entries.length, 2);
  const delId = s.deletedItems[0].id;
  assert.equal(purgeDeleted(s, delId), true);
  assert.equal(purgeDeleted(s, delId), false);
});

check('v3 Google apply + sign-out keeps ledger data and local name', () => {
  const s = emptyState();
  ensureProfiles(s);
  s.settings.user.userName = 'Rashid';
  s.customers = [{ id: 'c1', name: 'Ali', phone: '', createdAt: 1 }];
  applyGoogleUser(s, { uid: 'u1', displayName: 'Rashid Aslam', email: 'r@gmail.com', photoURL: 'http://x/p.jpg' }, false);
  assert.equal(s.settings.user.authMode, 'google');
  assert.equal(s.settings.user.userName, 'Rashid');
  assert.equal(s.settings.user.googleEmail, 'r@gmail.com');
  applyGoogleUser(s, { uid: 'u1', displayName: 'Rashid Aslam', email: 'r@gmail.com', photoURL: 'http://x/p.jpg' }, true);
  assert.equal(s.settings.user.userName, 'Rashid Aslam');
  signOutToLocal(s);
  assert.equal(s.settings.user.authMode, 'local');
  assert.equal(s.settings.user.googleEmail, '');
  assert.equal(s.settings.user.userName, 'Rashid Aslam');
  assert.equal(s.customers.length, 1);
});

console.log('\nAll ' + pass + ' store tests passed (incl. v3 additions).');
