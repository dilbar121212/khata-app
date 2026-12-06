// Hisab Khata v3.0.2 — full redesign smoke checks (jsdom + vite preview).
// Covers: first-launch welcome (local create + skip), dashboard (summary
// cards, BC strip, customer list, search/filter/sort, sticky add), Hub
// drawer (open/close + all 8 tools), Profile (header card, shortcuts,
// accordions, helpline, socials, version), Visiting Cards (preview, themes,
// canvas download guard), language switch ur/en/ro, soft-delete + restore,
// business switcher partitioning, v2.1.2 migration regression (13-member
// committee, identical balances), Firebase init with the real config
// (no JS errors; no real sign-in attempted), popup login flow (v3.0.2:
// signInWithPopup only, no signInWithRedirect in the login path).
// Run: npx vite preview --port 8795 (from khata-app/) then
//       node hidden_files/uitest/v3.0-test.mjs
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import {
  buildCommittee, buildEntry, customerTotals, dashboardTotals,
  emptyState, STORAGE_KEY,
} from '/home/hatch/workspace/khata-app/src/store.js';

const URL = 'http://localhost:8795/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
function assert(cond, msg) {
  if (!cond) { failures++; console.error('FAIL: ' + msg); return; }
  console.log('ok - ' + msg);
}

async function loadDom(seedJson) {
  const errors = [];
  const dom = await JSDOM.fromURL(URL, {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.addEventListener('error', (e) => errors.push(String(e.message || e.error)));
      if (seedJson) window.localStorage.setItem(STORAGE_KEY, seedJson);
    },
  });
  await new Promise((resolve) => { dom.window.addEventListener('load', resolve); setTimeout(resolve, 8000); });
  await sleep(800);
  return { dom, errors };
}

function findBtn(doc, pred) {
  return Array.from(doc.querySelectorAll('button')).find(pred);
}
async function hubGo(doc, label) {
  doc.querySelector('.hub-fab').click();
  await sleep(400); // jsdom: React flushes the drawer render on the next tick
  const card = Array.from(doc.querySelectorAll('.hub-card')).find((b) => b.textContent.includes(label));
  assert(!!card, 'Hub has a ' + label + ' tool');
  if (card) card.click();
}
function pillTab(doc, label) {
  const tab = Array.from(doc.querySelectorAll('.float-tab')).find((b) => b.textContent.includes(label));
  assert(!!tab, 'pill bar has a ' + label + ' tab');
  if (tab) tab.click();
}

// ---------- 0. Popup login flow (v3.0.2): static source checks ----------
// Google Sign-In must use signInWithPopup; signInWithRedirect must not be
// imported or called anywhere in the login path. (Comments may still
// mention the name when explaining the removal, so the checks target the
// import list and the call site, not the bare word.)
{
  const fbSrc = readFileSync('/home/hatch/workspace/khata-app/src/firebase.js', 'utf8');
  assert(fbSrc.includes('await signInWithPopup(a, provider)'), 'login uses signInWithPopup');
  assert(!fbSrc.includes('signInWithRedirect,'), 'signInWithRedirect is not imported');
  assert(!fbSrc.includes('await signInWithRedirect('), 'signInWithRedirect is never called');
  assert(fbSrc.includes('getRedirectResult(a)'), 'getRedirectResult kept as mount safety net');
  assert(fbSrc.includes("authDomain: 'hisab-khata-898a2.firebaseapp.com'"),
    'Firebase auth domain is the project handler (OAuth redirect URI is Firebase-owned, nothing malformed to fix)');
}
function clickLangSeg(doc, label) {
  const seg = Array.from(doc.querySelectorAll('.lang-toggle .lang-seg'))
    .find((s) => s.textContent.trim() === label);
  assert(!!seg, 'header has a ' + label + ' segment');
  if (seg) seg.click();
}

// Seed: v2.1.2-shaped store (no welcomed key, no user/businesses) with a
// 13-member committee, customers, entries, cashbook — the migration case.
function seedV212() {
  const s = emptyState();
  delete s.settings.welcomed;
  delete s.settings.user;
  delete s.settings.businesses;
  delete s.settings.activeBusinessId;
  s.settings.lang = 'ur';
  s.settings.currency = 'PKR';
  s.settings.businessName = 'Ahmed Store';
  s.customers = [
    { id: 'c1', name: 'Danish Yousuf', phone: '03001111111', createdAt: 1 },
    { id: 'c2', name: 'Rashid Aslam', phone: '03002222222', createdAt: 2 },
    { id: 'c3', name: 'Bilal Ahmed', phone: '', createdAt: 3 },
  ];
  s.entries = [
    buildEntry({ type: 'udhaar', category: 'kirana', item: 'Chawal', qty: '10', rate: '4500', date: '2026-12-04', note: '' }, 'c1'),
    buildEntry({ type: 'cash', amount: '1500', date: '2026-12-05', note: '' }, 'c1'),
    buildEntry({ type: 'udhaar', category: 'electronics', item: 'Other', qty: '1', rate: '16600', date: '2026-12-03', note: '' }, 'c2'),
    buildEntry({ type: 'cash', amount: '20000', date: '2026-12-05', note: '' }, 'c2'),
  ];
  s.cashbook = [
    { id: 'k1', type: 'in', amount: 5000, date: '2026-12-05', note: 'sale' },
    { id: 'k2', type: 'out', amount: 1200, date: '2026-12-04', note: 'kharacha' },
  ];
  const bc = buildCommittee({ name: 'Molvi Committee', monthlyAmount: '15000', targetMembers: 10, startMonth: '2026-11' });
  bc.members = Array.from({ length: 13 }, function (_, i) {
    return { id: 'm' + (i + 1), name: 'Member ' + (i + 1), phone: '', joinedAt: i + 1 };
  });
  s.committees = [bc];
  return { json: JSON.stringify(s), state: s };
}

// ---------- 1. Fresh install: welcome screen, skip path ----------
{
  const { dom, errors } = await loadDom(null);
  const doc = dom.window.document;
  assert(doc.getElementById('root').children.length > 0, 'fresh install mounts');
  assert(errors.length === 0, 'no JS errors on fresh load (got: ' + errors.join('; ') + ')');
  assert(doc.documentElement.dir === 'rtl', 'dir=rtl in Urdu mode');
  assert(doc.querySelector('.welcome-card'), 'welcome card shows on first launch');
  assert(doc.body.textContent.includes('گوگل سے جاری رکھیں'), 'welcome offers Google sign-in');
  assert(doc.body.textContent.includes('بغیر لاگ ان لوکل پروفائل بنائیں'), 'welcome offers local profile');
  assert(doc.querySelector('.google-btn .rec-badge'), 'Google option marked Recommended');
  assert(!doc.querySelector('.topbar-v3'), 'no app header before welcome choice');
  // Skip: start immediately with neutral defaults.
  findBtn(doc, (b) => b.textContent.includes('خالی چھوڑ کر شروع کریں')).click();
  await sleep(500);
  assert(doc.querySelector('.topbar-v3'), 'dashboard header appears after skip');
  assert(doc.body.textContent.includes('میرا کاروبار'), 'default business name is Mera Karobar');
  assert(!doc.body.textContent.includes('Molvi'), 'no demo data on first launch');
  assert(doc.querySelectorAll('.cust-row').length === 0, 'customer list starts empty');
  const saved = JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY));
  assert(saved.settings.welcomed === true, 'welcome choice persisted');
  assert(saved.settings.user.authMode === 'local', 'skipped user is local mode');
  dom.window.close();
}

// ---------- 2. Fresh install: local profile with name + shop ----------
{
  const { dom, errors } = await loadDom(null);
  const doc = dom.window.document;
  const inputs = Array.from(doc.querySelectorAll('.welcome-card .input'));
  assert(inputs.length === 2, 'welcome local form has name + shop inputs');
  // jsdom: set values via native setter so React onChange fires.
  const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
  setter.call(inputs[0], 'Ahmed');
  inputs[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  setter.call(inputs[1], 'Ahmed Store');
  inputs[1].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  findBtn(doc, (b) => b.textContent.trim() === 'شروع کریں').click();
  await sleep(500);
  assert(errors.length === 0, 'no JS errors on local create (got: ' + errors.join('; ') + ')');
  assert(doc.body.textContent.includes('Ahmed Store'), 'header shows the shop name given at welcome');
  const saved = JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY));
  assert(saved.settings.user.userName === 'Ahmed', 'user name saved from welcome form');
  dom.window.close();
}

// ---------- 3. v2.1.2 migration regression ----------
const { json: v212json, state: v212state } = seedV212();
const expectedTotals = dashboardTotals(v212state);
const expectedC1 = customerTotals(v212state.entries, 'c1').balance;
const expectedC2 = customerTotals(v212state.entries, 'c2').balance;
{
  const { dom, errors } = await loadDom(v212json);
  let doc = dom.window.document;
  assert(errors.length === 0, 'no JS errors on migrated load (got: ' + errors.join('; ') + ')');
  assert(!doc.querySelector('.welcome-card'), 'migrated user skips the welcome screen');
  assert(doc.body.textContent.includes('Ahmed Store'), 'migrated business name in header');
  assert(doc.body.textContent.includes('Molvi Committee'), 'migrated committee visible in BC strip');
  // Balances identical: c1 = 45000 - 1500 = 43500 (owes you, red);
  // c2 = 16600 - 20000 = -3400 (you owe them, green).
  assert(expectedC1 === 43500, 'seed c1 balance is 43500 (sanity)');
  assert(expectedC2 === -3400, 'seed c2 balance is -3400 (sanity)');
  assert(expectedTotals.totalUdhaar === 43500 && expectedTotals.totalDena === 3400, 'seed dashboard totals are 43500 / 3400 (sanity)');
  assert(doc.body.textContent.includes('43,500') || doc.body.textContent.includes('43500'), 'dashboard shows c1 balance 43,500');
  const neg = doc.querySelector('.cust-bal.neg');
  assert(!!neg && neg.textContent.includes('43,500'), 'c1 balance renders red as - Rs 43,500');
  const pos = doc.querySelector('.cust-bal.pos');
  assert(!!pos && pos.textContent.includes('3,400'), 'c2 balance renders green as + Rs 3,400');
  assert(doc.querySelectorAll('.sum-card').length === 2, '2 summary cards on migrated dashboard');
  assert(doc.querySelector('.sum-card.rose') && doc.querySelector('.sum-card.mint'), 'rose + mint summary tints');
  assert(doc.querySelectorAll('.cust-row').length === 3, 'all 3 migrated customers listed');
  const avatars = Array.from(doc.querySelectorAll('.cust-row .avatar.sq')).map((a) => a.textContent.trim());
  assert(avatars.includes('DY') && avatars.includes('RA') && avatars.includes('BA'), 'initials avatars DY / RA / BA (got: ' + avatars.join(',') + ')');

  // Search filters the list.
  const search = doc.querySelector('.search-box input');
  const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set;
  setter.call(search, 'Rashid');
  search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.cust-row').length === 1, 'search narrows to 1 customer');
  setter.call(search, '');
  search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.cust-row').length === 3, 'clearing search restores all 3');

  // Filter pills: Lene Hain (balance > 0) vs Dene Hain (balance < 0).
  findBtn(doc, (b) => b.classList.contains('pill') && b.textContent.includes('لینے ہیں')).click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.cust-row').length === 1, 'Lene Hain filter shows 1 customer');
  findBtn(doc, (b) => b.classList.contains('pill') && b.textContent.includes('دینے ہیں')).click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.cust-row').length === 1, 'Dene Hain filter shows 1 customer');
  findBtn(doc, (b) => b.classList.contains('pill') && b.textContent.trim() === 'سب').click();
  await sleep(400);

  // Sticky + Add Customer modal.
  doc.querySelector('.sticky-add').click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.modal-card'), 'Add Customer modal opens');
  const nameInput = doc.querySelector('.modal-card .input');
  setter.call(nameInput, 'New Customer');
  nameInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  findBtn(doc, (b) => b.classList.contains('btn') && b.classList.contains('primary') && b.textContent.includes('محفوظ')).click();
  await sleep(500);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.cust-row').length === 4, 'new customer appears in the list');
  assert(doc.body.textContent.includes('New Customer'), 'new customer name visible');

  // Hub drawer: open, 8 tools, close via X.
  doc.querySelector('.hub-fab').click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.hub-sheet'), 'Hub sheet slides up');
  assert(doc.body.textContent.includes('آپ کے سارے ٹولز، ایک جگہ'), 'Hub title present');
  assert(doc.querySelectorAll('.hub-card').length === 8, 'Hub has 8 tool cards (got ' + doc.querySelectorAll('.hub-card').length + ')');
  assert(doc.querySelector('.hub-fab.open'), 'Hub FAB turns into purple X while open');
  findBtn(doc, (b) => b.classList.contains('hub-fab')).click();
  await sleep(400);
  doc = dom.window.document;
  assert(!doc.querySelector('.hub-sheet'), 'Hub sheet closes');

  // Hub navigation: Cashbook, Committees, Lucky Draw, Wasooli, History, Members.
  await hubGo(doc, 'کیش بک');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.mini-stat').length >= 3, 'Cashbook screen shows in/out/balance stats');
  assert(doc.body.textContent.includes('کیش انٹری شامل کریں'), 'Cashbook add-entry form renders');
  await hubGo(doc, 'بی سی');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.body.textContent.includes('Molvi Committee'), 'Committees screen lists the migrated BC');
  await hubGo(doc, 'لکی ڈرا');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.wheel'), 'Lucky Draw wheel renders');
  assert(doc.querySelector('.wheel-hub'), 'wheel hub present');
  await hubGo(doc, 'وصولی');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.body.textContent.includes('جن سے پیسے لینے ہیں'), 'Wasooli screen renders');
  await hubGo(doc, 'تاریخ');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.main').textContent.length > 0, 'History screen renders');
  await hubGo(doc, 'ممبرز');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.member-card').length === 13, 'Members tab shows all 13 migrated members');
  // Receipt: toggle one installment, open the receipt modal.
  const badgeBtns = Array.from(doc.querySelectorAll('.badge-btn'));
  assert(badgeBtns.length === 13, '13 installment toggle badges');
  badgeBtns[0].click();
  await sleep(400);
  doc = dom.window.document;
  const m1 = Array.from(doc.querySelectorAll('.member-card')).find((c) => c.textContent.includes('Member 1'));
  const receiptBtn = Array.from(m1.querySelectorAll('button')).find((b) => b.textContent.includes('رسید دیکھیں'));
  assert(!!receiptBtn, 'View Receipt button appears after payment');
  receiptBtn.click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.receipt-overlay'), 'receipt modal opens');
  assert(doc.querySelector('.receipt-print-card'), 'receipt print card present');
  findBtn(doc, (b) => b.textContent.trim() === 'بند کریں').click();
  await sleep(300);

  // Profile via pill bar.
  pillTab(doc, 'پروفائل');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.profile-card'), 'Profile header card renders');
  assert(doc.body.textContent.includes('آف لائن لوکل پروفائل'), 'local profile badge shows');
  assert(doc.querySelectorAll('.shortcut').length === 3, '3 profile shortcuts');
  assert(doc.body.textContent.includes('ایپ ورژن 3.0.2'), 'version footer reads 3.0.2');
  assert(doc.querySelector('.helpline-btn'), 'WhatsApp Helpline button present');
  // Support contacts (v3.0.1, unchanged in v3.0.2): fixed WhatsApp number + support email.
  const mailto = doc.querySelector('a[href^="mailto:"]');
  assert(!!mailto && mailto.getAttribute('href') === 'mailto:silkylineai@gmail.com', 'support email mailto link present');
  assert(doc.body.textContent.includes('silkylineai@gmail.com'), 'support email address shown');
  const opened = [];
  dom.window.open = function (url) { opened.push(url); };
  doc.querySelector('.helpline-btn').click();
  await sleep(300);
  assert(opened.length === 1 && opened[0].startsWith('https://wa.me/923456434988'), 'Helpline opens fixed support wa.me number');
  assert(doc.querySelectorAll('.social-btn').length === 3, '3 social links');
  // Accordions: Business Info + App Settings + Deleted Items + Backup.
  const accHeads = Array.from(doc.querySelectorAll('.acc-head')).map((b) => b.textContent);
  assert(accHeads.some((t) => t.includes('کاروبار کی معلومات')), 'Business Info accordion present');
  assert(accHeads.some((t) => t.includes('ایپ سیٹنگ')), 'App Settings accordion present');
  assert(accHeads.some((t) => t.includes('حذف شدہ اشیاء')), 'Deleted Items accordion present');
  assert(accHeads.some((t) => t.includes('بیک اپ اور ریسٹور')), 'Backup & Restore accordion present');
  // Visiting Cards from the shortcut.
  findBtn(doc, (b) => b.classList.contains('shortcut') && b.textContent.includes('وزٹنگ کارڈز')).click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.vcard-preview'), 'Visiting Card live preview renders');
  assert(doc.querySelectorAll('.theme-dot').length === 4, '4 card themes');
  assert(doc.body.textContent.includes('Ahmed Store'), 'card preview shows the business name');
  // Download: jsdom has no canvas 2d — must not crash, toast fires.
  findBtn(doc, (b) => b.textContent.includes('ڈاؤن لوڈ')).click();
  await sleep(500);
  doc = dom.window.document;
  assert(doc.querySelector('.toast'), 'card download shows a toast (canvas absent in jsdom)');
  findBtn(doc, (b) => b.textContent.includes('واپس')).click();
  await sleep(400);

  // Soft-delete: open a customer, delete one entry, restore from Profile.
  pillTab(doc, 'کھاتہ');
  await sleep(400);
  doc = dom.window.document;
  doc.querySelector('.cust-row').click();
  await sleep(400);
  doc = dom.window.document;
  const delBtn = doc.querySelector('.del');
  assert(!!delBtn, 'ledger entry has a delete button');
  dom.window.confirm = function () { return true; };
  delBtn.click();
  await sleep(400);
  doc = dom.window.document;
  const savedAfterDel = JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY));
  assert((savedAfterDel.deletedItems || []).length === 1, 'deleted entry lands in the recycle bin');
  findBtn(doc, (b) => b.textContent.includes('واپس')).click(); // leave the ledger (pill bar hides in detail views)
  await sleep(400);
  doc = dom.window.document;
  pillTab(doc, 'پروفائل');
  await sleep(400);
  doc = dom.window.document;
  const delHead = Array.from(doc.querySelectorAll('.acc-head')).find((b) => b.textContent.includes('حذف شدہ اشیاء'));
  delHead.click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.deleted-row'), 'deleted item listed in the bin');
  findBtn(doc, (b) => b.textContent.includes('واپس لائیں')).click();
  await sleep(400);
  doc = dom.window.document;
  const savedAfterRestore = JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY));
  assert((savedAfterRestore.deletedItems || []).length === 0, 'restore empties the bin');

  // Business switcher: add a business -> empty partition -> switch back.
  doc.querySelector('.biz-btn').click();
  await sleep(300);
  doc = dom.window.document;
  assert(doc.querySelector('.biz-menu'), 'business menu opens');
  findBtn(doc, (b) => b.classList.contains('biz-item') && b.classList.contains('add')).click();
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelector('.modal-card'), 'New Business modal opens');
  const bizInput = doc.querySelector('.modal-card .input');
  setter.call(bizInput, 'Second Shop');
  bizInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  findBtn(doc, (b) => b.classList.contains('btn') && b.classList.contains('primary') && b.textContent.includes('محفوظ')).click();
  await sleep(500);
  doc = dom.window.document;
  assert(doc.body.textContent.includes('Second Shop'), 'header shows the new business');
  assert(doc.querySelectorAll('.cust-row').length === 0, 'new business starts with an empty ledger');
  doc.querySelector('.biz-btn').click();
  await sleep(300);
  doc = dom.window.document;
  const backItem = Array.from(doc.querySelectorAll('.biz-item')).find((b) => b.textContent.includes('Ahmed Store'));
  backItem.click();
  await sleep(500);
  doc = dom.window.document;
  pillTab(doc, 'کھاتہ'); // back on the dashboard to count customers
  await sleep(400);
  doc = dom.window.document;
  assert(doc.querySelectorAll('.cust-row').length === 4, 'switching back restores the first business data (4 customers)');

  // Language switch on the new screens (header pill).
  clickLangSeg(doc, 'EN');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.documentElement.dir === 'ltr', 'dir=ltr in English mode');
  assert(doc.body.textContent.includes('You will get'), 'English dashboard labels render');
  assert(doc.body.textContent.includes('Second Shop') || doc.body.textContent.includes('Ahmed Store'), 'business name survives language switch');
  clickLangSeg(doc, 'Roman');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.documentElement.dir === 'ltr', 'dir=ltr in Roman mode');
  assert(doc.body.textContent.includes('Lene hain'), 'Roman dashboard labels render');
  clickLangSeg(doc, 'اردو');
  await sleep(400);
  doc = dom.window.document;
  assert(doc.documentElement.dir === 'rtl', 'dir=rtl back in Urdu mode');

  dom.window.close();
}

if (failures > 0) { console.error(failures + ' check(s) FAILED'); process.exit(1); }
console.log('All v3.0.2 smoke checks passed.');
