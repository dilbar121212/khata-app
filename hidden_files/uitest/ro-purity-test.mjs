// Hisab Khata v2.1.2 — Roman Urdu mode purity checks.
// Roman Urdu mode must be 100% Roman Urdu (Latin script): every string key
// present, no Arabic-script (Urdu) characters anywhere in ro values, and the
// main labels use Ahmed's own Roman Urdu terms (Khata, Udhaar, Dena, Wasooli,
// BC) — never the English-only words (Ledger, Receivable, Payable,
// Collections, Committee) in those spots. The brand name "Hisab Khata" is
// Latin already. Urdu mode and English mode are untouched.
// Run: npx vite preview --port 8797 (from khata-app/) then
//       node hidden_files/uitest/ro-purity-test.mjs
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import { buildCommittee, buildEntry, emptyState, STORAGE_KEY } from '/home/hatch/workspace/khata-app/src/store.js';

const URL = 'http://localhost:8797/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failures = 0;
function assert(cond, msg) {
  if (!cond) { failures++; console.error('FAIL: ' + msg); return; }
  console.log('ok - ' + msg);
}

// Arabic-script ranges (Urdu). The header toggle's اردو segment label is the
// ONE allowed Arabic-script string in Roman mode UI — strip it before
// checking rendered text.
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
function arabicIn(text) {
  return ARABIC.test(text.replace(/اردو/g, ''));
}
function assertNoArabic(text, where) {
  assert(!arabicIn(text), where + ' has no Urdu-script text' + (arabicIn(text) ? ' (found: ' + (text.match(/[\u0600-\u06FF]+/g) || []).filter((w) => w !== 'اردو').slice(0, 3).join(', ') + ')' : ''));
}

// ---------- Part A: the ro translation block in i18n.js ----------
{
  const src = fs.readFileSync('/home/hatch/workspace/khata-app/src/i18n.js', 'utf-8');
  function block(lang) {
    const seg = src.split(new RegExp('^  ' + lang + ': \\{', 'm'))[1].split(/\n  \},/)[0];
    const keys = Array.from(seg.matchAll(/^\s*([A-Za-z_]+):/gm)).map((m) => m[1]);
    const vals = {};
    Array.from(seg.matchAll(/^\s*([A-Za-z_]+):\s*'((?:[^'\\]|\\.)*)'/gm)).forEach((m) => { vals[m[1]] = m[2]; });
    return { keys, vals };
  }
  const en = block('en');
  const ro = block('ro');
  assert(ro.keys.length === en.keys.length, 'ro block has same key count as en (' + ro.keys.length + ')');
  const missing = en.keys.filter((k) => !ro.keys.includes(k));
  assert(missing.length === 0, 'no keys missing in ro' + (missing.length ? ' (missing: ' + missing.join(', ') + ')' : ''));
  const extra = ro.keys.filter((k) => !en.keys.includes(k));
  assert(extra.length === 0, 'no extra keys in ro' + (extra.length ? ' (extra: ' + extra.join(', ') + ')' : ''));
  const empty = Object.entries(ro.vals).filter(([, v]) => v.trim() === '');
  assert(empty.length === 0, 'no empty ro values');
  const withArabic = Object.entries(ro.vals).filter(([, v]) => ARABIC.test(v));
  assert(withArabic.length === 0, 'no Urdu-script characters in any ro value' + (withArabic.length ? ' (bad: ' + withArabic.map(([k]) => k).join(', ') + ')' : ''));

  // Spot-check the main Roman Urdu terms are the ones used.
  const v = ro.vals;
  assert(v.tagline === 'Committee & Khata Manager', 'tagline is Committee & Khata Manager');
  assert(v.totalUdhaar === 'Total Udhaar', 'Total Udhaar label');
  assert(v.totalDena === 'Total Dena', 'Total Dena label');
  assert(v.todayUdhaar === 'Aaj Udhaar diya', 'today Udhaar label');
  assert(v.wasooli === 'Wasooli', 'Wasooli label');
  assert(v.navBc === 'BC', 'nav BC label');
  assert(v.qaNewEntry === 'Nayi Khata Entry', 'quick action is Nayi Khata Entry');
  assert(v.bcReceived === 'BC Mili', 'BC Mili label');
  assert(v.noBc && v.noBc.includes('BC'), 'no-BC empty state mentions BC');
  assert(v.newBc === 'Nayi BC Banayein', 'new BC button');
  assert(v.statementTitle === 'Khata Hisaab', 'statement title is Khata Hisaab');
  assert(v.bcHisaab === 'BC Hisaab', 'BC Hisaab label');
  // And NOT the English-only words in those spots.
  assert(v.tagline !== 'Committee & Ledger Manager', 'tagline is not the English one');
  assert(v.totalUdhaar !== 'Total Receivable', 'Total Udhaar is not Total Receivable');
  assert(v.totalDena !== 'Total Payable', 'Total Dena is not Total Payable');
  assert(v.wasooli !== 'Collections', 'Wasooli is not Collections');
  assert(v.navBc !== 'Committee', 'nav is not Committee');
  assert(v.qaNewEntry !== 'New Ledger Entry', 'quick action is not New Ledger Entry');
}

// ---------- Part B: rendered Roman Urdu UI ----------
function seedState() {
  const s = emptyState();
  s.settings.lang = 'ro';
  s.settings.currency = 'PKR';
  s.settings.welcomed = true; // v3: skip the first-launch welcome screen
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
// v3 navigation: Hub drawer (.hub-fab opens it, .hub-card picks a tool) and
// the floating pill bar (.float-tab) for Khata / Profile.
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

const { dom, errors } = await loadDom(seedState());
let doc = dom.window.document;
assert(doc.getElementById('root').children.length > 0, 'app mounts in Roman Urdu mode');
assert(errors.length === 0, 'no JS errors on load (got: ' + errors.join('; ') + ')');
assert(doc.documentElement.dir === 'ltr', 'dir=ltr in Roman mode');
assert(doc.documentElement.lang === 'ro', 'lang=ro in Roman mode');
const toggle = doc.querySelector('.lang-toggle');
assert(!!toggle, 'header language toggle pill exists');
const segs = Array.from(toggle.querySelectorAll('.lang-seg'));
assert(segs.length === 3, 'toggle has 3 segments');
assert(segs.find((s) => s.textContent.trim() === 'Roman').classList.contains('active'), 'Roman segment is active');

// Dashboard (v3)
assertNoArabic(doc.body.textContent, 'Dashboard (Roman)');
assert(doc.body.textContent.includes('Lene hain'), 'dashboard shows Lene hain');
assert(doc.body.textContent.includes('Dene hain'), 'dashboard shows Dene hain');
assert(doc.body.textContent.includes('Gahakon se lena hai'), 'dashboard shows Gahakon se lena hai');
assert(doc.querySelectorAll('.sum-card').length === 2, '2 summary cards');
assert(doc.body.textContent.includes('December Committee'), 'BC strip shows the active committee');
assert(doc.body.textContent.includes('Ahmed Store Customer'), 'customer row on dashboard');
assert(doc.querySelector('.cust-row .avatar.sq'), 'customer row has initials avatar');
assert(doc.querySelector('.sticky-add'), 'sticky + Add Customer button present');
assert(doc.querySelector('.hub-fab'), 'Hub FAB present');
assert(doc.querySelectorAll('.float-tab').length === 2, 'pill bar has Khata + Profile');

// Customer ledger: Chawal (as stored), not Rice
doc.querySelector('.cust-row').click();
await sleep(400);
doc = dom.window.document;
assertNoArabic(doc.body.textContent, 'Customer ledger (Roman)');
assert(doc.body.textContent.includes('Total Udhaar'), 'ledger shows Total Udhaar');
assert(doc.body.textContent.includes('Chawal'), 'kirana preset shows as Chawal (as stored), not Rice');
assert(!doc.body.textContent.includes('Rice'), 'no Rice visible in ledger');
const addEntryBtn = findBtn(doc, (b) => b.textContent.includes('Nayi Entry'));
assert(!!addEntryBtn, 'ledger has + Nayi Entry button');
if (addEntryBtn) {
  addEntryBtn.click();
  await sleep(400);
  doc = dom.window.document;
  const groceryChip = findBtn(doc, (b) => b.textContent.trim() === 'Kirana / Grocery');
  assert(!!groceryChip, 'entry form has Kirana / Grocery category chip');
  groceryChip.click();
  await sleep(300);
  doc = dom.window.document;
  const opts = Array.from(doc.querySelectorAll('select option')).map((o) => o.textContent);
  assert(opts.includes('Chawal'), 'entry form dropdown offers Chawal');
  assert(!opts.some((o) => /\b(Rice|Sugar|Flour|Lentils|Tea Leaves)\b/.test(o)), 'entry form dropdown has no English item names');
  assertNoArabic(doc.body.textContent, 'Entry form (Roman)');
  findBtn(doc, (b) => b.textContent.trim() === 'Cancel').click();
  await sleep(300);
  doc = dom.window.document;
  findBtn(doc, (b) => b.textContent.includes('Wapas')).click();
  await sleep(300);
  doc = dom.window.document;
}

// Members tab + payment receipt modal (via Hub)
await hubGo(doc, 'Members');
await sleep(400);
doc = dom.window.document;
assertNoArabic(doc.body.textContent, 'Members tab (Roman)');
assert(doc.body.textContent.includes('BC Status'), 'member cards show BC Status');
const badgeBtns = Array.from(doc.querySelectorAll('.badge-btn'));
assert(badgeBtns.length === 3, '3 installment toggle badges');
badgeBtns[0].click();
await sleep(400);
doc = dom.window.document;
const aliCard = Array.from(doc.querySelectorAll('.member-card')).find((c) => c.textContent.includes('Ali'));
const receiptBtn = Array.from(aliCard.querySelectorAll('button')).find((b) => b.textContent.includes('Receipt Dekhein'));
receiptBtn.click();
await sleep(400);
doc = dom.window.document;
assert(doc.querySelector('.receipt-overlay'), 'receipt modal opens');
assertNoArabic(doc.querySelector('.receipt-overlay').textContent, 'Payment receipt modal (Roman)');
assert(doc.querySelector('.receipt-print-card').textContent.includes('Kamyabi se ada ho gayi'), 'receipt says Kamyabi se ada ho gayi');
findBtn(doc, (b) => b.textContent.trim() === 'Band karein').click();
await sleep(300);
doc = dom.window.document;

// Lucky Draw tab (wheel hub must say BC in Roman mode)
await hubGo(doc, 'Lucky Draw');
await sleep(400);
doc = dom.window.document;
assertNoArabic(doc.body.textContent, 'Lucky Draw tab (Roman)');
assert(doc.querySelector('.wheel-hub') && doc.querySelector('.wheel-hub').textContent.trim() === 'BC', 'wheel hub reads BC in Roman mode');

// History tab
await hubGo(doc, 'History');
await sleep(400);
doc = dom.window.document;
assertNoArabic(doc.body.textContent, 'History tab (Roman)');

// Wasooli view via Hub
await hubGo(doc, 'Wasooli');
await sleep(400);
doc = dom.window.document;
assertNoArabic(doc.body.textContent, 'Wasooli view (Roman)');
assert(doc.body.textContent.includes('Jin se paise lene hain'), 'Wasooli view shows its subtitle');

// Profile view via pill bar (replaces old Settings)
pillTab(doc, 'Profile');
await sleep(400);
doc = dom.window.document;
assertNoArabic(doc.body.textContent, 'Profile view (Roman)');
assert(doc.body.textContent.includes('Offline Local Profile'), 'profile shows local badge');
assert(doc.body.textContent.includes('App version 3.0.1'), 'profile shows version 3.0.1');
// Open the App Settings accordion: language selector must be there
const accHead = Array.from(doc.querySelectorAll('.acc-head')).find((b) => b.textContent.includes('App Settings'));
assert(!!accHead, 'Profile has an App Settings accordion');
accHead.click();
await sleep(300);
doc = dom.window.document;
assert(doc.body.textContent.includes('App ki Zuban'), 'App Settings shows App ki Zuban');
const langBtns = Array.from(doc.querySelectorAll('.lang-toggle.wide .lang-seg')).map((b) => b.textContent.trim());
assert(langBtns.includes('اردو') && langBtns.includes('Roman') && langBtns.includes('EN'), 'App Settings has all 3 language buttons (got: ' + langBtns.join(', ') + ')');

dom.window.close();
if (failures > 0) { console.error(failures + ' check(s) FAILED'); process.exit(1); }
console.log('All v3.0.1 Roman Urdu purity checks passed.');
