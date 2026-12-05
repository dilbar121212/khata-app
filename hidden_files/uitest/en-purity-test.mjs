// Hisab Khata v2.1.1 — English-mode purity checks.
// English mode must be 100% pure English: no Roman Urdu / Hinglish words
// (Khata, Udhaar, Dena, Wasooli, BC, Kirana, or preset item names like
// Chawal/Cheeni/Aata/Daal/Chai Patti) anywhere in visible UI text.
// The brand name "Hisab Khata" is allowed. Urdu mode is untouched.
// Run: npx vite preview --port 8796 (from khata-app/) then
//       node hidden_files/uitest/en-purity-test.mjs
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import { buildCommittee, buildEntry, emptyState, STORAGE_KEY } from '/home/hatch/workspace/khata-app/src/store.js';

const URL = 'http://localhost:8796/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
function assert(cond, msg) {
  if (!cond) { failures++; console.error('FAIL: ' + msg); return; }
  console.log('ok - ' + msg);
}

// Banned in English UI (word-boundary, case-insensitive). The brand name
// "Hisab Khata" is stripped before checking.
const BANNED = [
  /\bkhata\b/i, /\budhaar\b/i, /\bdena\b/i, /\bwasooli\b/i, /\bkirana\b/i,
  /\bBC\b/, /\bchawal\b/i, /\bcheeni\b/i, /\baata\b/i, /\bdaal\b/i, /\bchai patti\b/i,
];
function bannedIn(text) {
  const clean = text.replace(/Hisab Khata/g, '');
  return BANNED.filter((re) => re.test(clean)).map((re) => String(re));
}
function assertClean(text, where) {
  const hits = bannedIn(text);
  assert(hits.length === 0, where + ' has no Roman Urdu words' + (hits.length ? ' (found: ' + hits.join(', ') + ')' : ''));
}

// ---------- Part A: every English string value in i18n.js ----------
{
  const src = fs.readFileSync('/home/hatch/workspace/khata-app/src/i18n.js', 'utf-8');
  // v2.1.2: the ro block now follows en — stop at the block's closing brace.
  const en = src.split('  en: {')[1].split(/\n  \},/)[0];
  const values = Array.from(en.matchAll(/:\s*'((?:[^'\\]|\\.)*)'/g)).map((m) => m[1]);
  assert(values.length > 150, 'en block parsed (' + values.length + ' string values)');
  const bad = [];
  values.forEach((v) => { const h = bannedIn(v); if (h.length) bad.push(v + '  <-- ' + h.join(',')); });
  assert(bad.length === 0, 'all en i18n values are pure English' + (bad.length ? '\n  ' + bad.join('\n  ') : ''));
}

// ---------- Part B: rendered English UI ----------
function seedState() {
  const s = emptyState();
  s.settings.lang = 'en';
  s.settings.currency = 'PKR';
  s.customers = [{ id: 'c1', name: 'Ahmed Store Customer', phone: '03001234567', createdAt: 1 }];
  s.entries = [
    buildEntry({ type: 'udhaar', category: 'kirana', item: 'Chawal', qty: '2', rate: '500', date: '2026-12-05', note: '' }, 'c1'),
    buildEntry({ type: 'cash', amount: '200', date: '2026-12-05', note: '' }, 'c1'),
  ];
  const bc = buildCommittee({ name: 'December Committee', monthlyAmount: '15000', targetMembers: 10, startMonth: '2026-12' });
  bc.members = [
    { id: 'm1', name: 'Ali', phone: '03001234567', joinedAt: 1 },
    { id: 'm2', name: 'Bilal', phone: '', joinedAt: 2 },
    { id: 'm3', name: 'Usman', phone: '', joinedAt: 3 },
  ];
  s.committees = [bc];
  return JSON.stringify(s);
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
function navBtn(doc, label) {
  return findBtn(doc, (b) => b.classList.contains('navbtn') && b.textContent.includes(label));
}

const { dom, errors } = await loadDom(seedState());
let doc = dom.window.document;
assert(doc.getElementById('root').children.length > 0, 'app mounts in English mode');
assert(errors.length === 0, 'no JS errors on load (got: ' + errors.join('; ') + ')');
assert(doc.documentElement.dir === 'ltr', 'dir=ltr in English mode');

assertClean(doc.body.textContent, 'Dashboard (English)');
assert(doc.body.textContent.includes('Total Receivable'), 'dashboard shows Total Receivable');
assert(doc.body.textContent.includes('Total Payable'), 'dashboard shows Total Payable');
assert(doc.body.textContent.includes('Committee & Ledger Manager'), 'tagline is Committee & Ledger Manager');
assert(doc.body.textContent.includes('Rice'), 'kirana preset shows as Rice, not Chawal');
assert(!doc.body.textContent.includes('Chawal'), 'no Chawal visible on dashboard');

// Members tab + payment receipt modal
navBtn(doc, 'Members').click();
await sleep(400);
doc = dom.window.document;
assertClean(doc.body.textContent, 'Members tab (English)');
assert(doc.body.textContent.includes('Committee Status'), 'member cards show Committee Status');
const badgeBtns = Array.from(doc.querySelectorAll('.badge-btn'));
assert(badgeBtns.length === 3, '3 installment toggle badges');
badgeBtns[0].click();
await sleep(400);
doc = dom.window.document;
const aliCard = Array.from(doc.querySelectorAll('.member-card')).find((c) => c.textContent.includes('Ali'));
const receiptBtn = Array.from(aliCard.querySelectorAll('button')).find((b) => b.textContent.includes('View Receipt'));
receiptBtn.click();
await sleep(400);
doc = dom.window.document;
assert(doc.querySelector('.receipt-overlay'), 'receipt modal opens');
assertClean(doc.querySelector('.receipt-overlay').textContent, 'Payment receipt modal (English)');
assert(doc.querySelector('.receipt-print-card').textContent.includes('Committee Received') === false, 'payment receipt is not a winner receipt');
findBtn(doc, (b) => b.textContent.trim() === 'Close').click();
await sleep(300);
doc = dom.window.document;

// Lucky Draw tab (wheel hub must not say BC in English)
navBtn(doc, 'Lucky Draw').click();
await sleep(400);
doc = dom.window.document;
assertClean(doc.body.textContent, 'Lucky Draw tab (English)');
assert(doc.querySelector('.wheel-hub') && doc.querySelector('.wheel-hub').textContent.trim() === 'Draw', 'wheel hub reads Draw in English');

// History tab
navBtn(doc, 'History').click();
await sleep(400);
doc = dom.window.document;
assertClean(doc.body.textContent, 'History tab (English)');

// Dashboard again -> Khata view via Quick Action, then entry form dropdown
navBtn(doc, 'Dashboard').click();
await sleep(400);
doc = dom.window.document;
findBtn(doc, (b) => b.classList.contains('qa-btn') && b.textContent.includes('New Ledger Entry')).click();
await sleep(400);
doc = dom.window.document;
assertClean(doc.body.textContent, 'Khata view (English)');
assert(doc.body.textContent.includes('Ledger'), 'Khata view is titled Ledger in English');
// Open the customer ledger, then the entry form, and check its dropdown
const custRow = Array.from(doc.querySelectorAll('button.rowcard')).find((b) => b.textContent.includes('Ahmed Store Customer'));
assert(!!custRow, 'customer row present in Ledger view');
custRow.click();
await sleep(400);
doc = dom.window.document;
assertClean(doc.body.textContent, 'Customer ledger (English)');
assert(doc.body.textContent.includes('Total Receivable'), 'ledger shows Total Receivable');
const addEntryBtn = findBtn(doc, (b) => b.textContent.includes('New Entry'));
assert(!!addEntryBtn, 'ledger has + New Entry button');
if (addEntryBtn) {
  addEntryBtn.click();
  await sleep(400);
  doc = dom.window.document;
  const groceryChip = findBtn(doc, (b) => b.textContent.trim() === 'Grocery');
  assert(!!groceryChip, 'entry form has Grocery category chip');
  groceryChip.click();
  await sleep(300);
  doc = dom.window.document;
  const opts = Array.from(doc.querySelectorAll('select option')).map((o) => o.textContent);
  assert(opts.includes('Rice'), 'entry form dropdown offers Rice');
  assert(!opts.some((o) => /\b(Chawal|Cheeni|Aata|Daal|Chai Patti)\b/.test(o)), 'entry form dropdown has no Roman Urdu item names');
  assertClean(doc.body.textContent, 'Entry form (English)');
  findBtn(doc, (b) => b.textContent.trim() === 'Cancel').click();
  await sleep(300);
  doc = dom.window.document;
  findBtn(doc, (b) => b.textContent.includes('Back')).click();
  await sleep(300);
  doc = dom.window.document;
}

// Wasooli -> Collections, via Quick Action
navBtn(doc, 'Dashboard').click();
await sleep(400);
doc = dom.window.document;
findBtn(doc, (b) => b.classList.contains('qa-btn') && b.textContent.includes('Collections')).click();
await sleep(400);
doc = dom.window.document;
assertClean(doc.body.textContent, 'Collections view (English)');
assert(doc.body.textContent.includes('People who owe you'), 'Collections view shows its subtitle');

// Settings view via Quick Action
navBtn(doc, 'Dashboard').click();
await sleep(400);
doc = dom.window.document;
findBtn(doc, (b) => b.classList.contains('qa-btn') && b.textContent.trim() === 'Settings').click();
await sleep(400);
doc = dom.window.document;
assertClean(doc.body.textContent, 'Settings view (English)');

dom.window.close();
if (failures > 0) { console.error(failures + ' check(s) FAILED'); process.exit(1); }
console.log('All v2.1.1 English-purity checks passed.');
