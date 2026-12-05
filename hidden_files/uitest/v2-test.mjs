// Hisab Khata v2.0.0 — jsdom end-to-end checks.
// Seeds a committee in localStorage, drives the real built app (4-tab nav,
// Members badges, Lucky Draw spin, currency switch), then RELOADS in a
// fresh jsdom instance with the same localStorage and confirms the winner
// banner, history, member ticks and currency all persist.
import { JSDOM } from 'jsdom';
import { buildCommittee, emptyState, STORAGE_KEY } from '/home/hatch/workspace/khata-app/src/store.js';

const URL = 'http://localhost:8793/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function seedState() {
  const s = emptyState();
  s.settings.lang = 'en';
  s.settings.currency = 'INR';
  const bc = buildCommittee({ name: 'Test BC', monthlyAmount: '15000', targetMembers: 10, startMonth: '2026-12' });
  bc.members = [
    { id: 'm1', name: 'Ali', phone: '03001234567', joinedAt: 1 },
    { id: 'm2', name: 'Bilal', phone: '', joinedAt: 2 },
    { id: 'm3', name: 'Usman', phone: '', joinedAt: 3 },
  ];
  s.committees = [bc];
  return JSON.stringify(s);
}

function assert(cond, msg) {
  if (!cond) throw new Error('FAIL: ' + msg);
  console.log('ok - ' + msg);
}
function findBtn(doc, pred) {
  return Array.from(doc.querySelectorAll('button')).find(pred);
}
function navBtn(doc, label) {
  return findBtn(doc, (b) => b.classList.contains('navbtn') && b.textContent.includes(label));
}
function readState(dom) {
  return JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY));
}
async function loadDom(seedJson) {
  const dom = await JSDOM.fromURL(URL, {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    beforeParse(window) { window.localStorage.setItem(STORAGE_KEY, seedJson); },
  });
  await new Promise((resolve) => { dom.window.addEventListener('load', resolve); setTimeout(resolve, 8000); });
  await sleep(800);
  return dom;
}

// ---------- instance 1 ----------
const seed = seedState();
const dom1 = await loadDom(seed);
let doc = dom1.window.document;
assert(doc.getElementById('root') && doc.getElementById('root').children.length > 0, 'app renders');
assert(doc.body.textContent.includes('Hisab Khata'), 'header shows Hisab Khata');
assert(doc.body.textContent.includes('Committee & Ledger Manager'), 'subtitle shows Committee & Ledger Manager');
for (const label of ['Dashboard', 'Members', 'Lucky Draw', 'History']) {
  assert(navBtn(doc, label), 'bottom nav has ' + label);
}
assert(doc.querySelectorAll('.navbtn').length === 4, 'exactly 4 bottom nav tabs');
assert(doc.body.textContent.includes('₹'), 'currency INR shows ₹ somewhere');
assert(doc.querySelector('.progress-track'), 'dashboard collection progress bar present');
assert(doc.querySelector('.qa-grid'), 'dashboard quick actions present');
assert(doc.body.textContent.includes('Test BC'), 'dashboard committee summary shows Test BC');
assert(doc.body.textContent.includes('3 / 10'), 'dashboard shows members 3 / 10');

// Members tab: installment toggle
navBtn(doc, 'Members').click();
await sleep(400);
doc = dom1.window.document;
assert(doc.body.textContent.includes('Monthly Installment'), 'member cards show installment badge');
assert(doc.body.textContent.includes('Committee Status'), 'member cards show committee status badge');
assert(doc.body.textContent.includes('Call'), 'member cards show Call button');
const badgeBtns = Array.from(doc.querySelectorAll('.badge-btn'));
assert(badgeBtns.length === 3, '3 installment toggle badges (one per member)');
assert(badgeBtns[0].textContent.includes('Pending'), 'Ali installment starts Pending');
badgeBtns[0].click();
await sleep(400);
const st1a = readState(dom1);
assert(st1a.committees[0].payments.length === 1, 'payment tick persisted for Ali');
assert(st1a.committees[0].payments[0].memberId === 'm1' && st1a.committees[0].payments[0].month === '2026-12', 'payment is Ali / Dec 2026');
doc = dom1.window.document;
assert(Array.from(doc.querySelectorAll('.badge-btn'))[0].textContent.includes('Paid'), 'Ali badge flips to Paid after tap');

// Lucky Draw tab: spin the wheel
navBtn(doc, 'Lucky Draw').click();
await sleep(400);
doc = dom1.window.document;
assert(doc.body.textContent.includes('Spin the Wheel'), 'draw tab shows wheel section');
assert(doc.body.textContent.includes('Members: 3 / 3'), 'wheel count shows eligible 3 / 3');
const spinBtn = findBtn(doc, (b) => b.textContent.includes('Spin') && !b.textContent.includes('Spinning'));
if (!spinBtn) throw new Error('Spin button not found');
spinBtn.click();
await sleep(6500); // wheel spins 4.2s, then recordDraw persists
const st1b = readState(dom1);
assert(st1b.committees[0].draws.length === 1, 'draw persisted to localStorage after spin');
const winnerId = st1b.committees[0].draws[0].winnerId;
const winnerName = st1b.committees[0].members.find((m) => m.id === winnerId).name;
console.log('winner:', winnerName, '| month:', st1b.committees[0].draws[0].month);
doc = dom1.window.document;
assert(doc.querySelector('.modal-card'), 'winner popup opens after spin');
assert(doc.querySelector('.modal-card').textContent.includes(winnerName), 'popup shows winner ' + winnerName);
assert(doc.querySelector('.modal-card').textContent.includes('Share Winner Card'), 'popup has WhatsApp share button');
const closeBtn = findBtn(doc, (b) => b.textContent.trim() === 'Close');
closeBtn.click();
await sleep(300);
doc = dom1.window.document;
const banner1 = doc.querySelector('.winner-banner');
assert(banner1 && banner1.textContent.includes(winnerName), 'persistent winner banner shows ' + winnerName);

// Safety lock: winner cannot be deleted
navBtn(doc, 'Members').click();
await sleep(400);
doc = dom1.window.document;
const winnerCard = Array.from(doc.querySelectorAll('.member-card')).find((c) => c.textContent.includes(winnerName));
if (!winnerCard) throw new Error('winner member card not found');
const delBtn = Array.from(winnerCard.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Delete');
delBtn.click();
await sleep(300);
doc = dom1.window.document;
assert(doc.body.textContent.includes('cannot delete'), 'safety lock: winner delete blocked with message');

// Currency switch: Settings -> BDT
navBtn(doc, 'Dashboard').click();
await sleep(300);
doc = dom1.window.document;
const settingsQa = Array.from(doc.querySelectorAll('.qa-btn')).find((b) => b.textContent.includes('Settings'));
settingsQa.click();
await sleep(400);
doc = dom1.window.document;
const bdtChip = findBtn(doc, (b) => b.classList.contains('chip') && b.textContent.includes('BDT'));
if (!bdtChip) throw new Error('BDT currency chip not found');
bdtChip.click();
await sleep(400);
const st1c = readState(dom1);
assert(st1c.settings.currency === 'BDT', 'currency setting saved as BDT');
const savedJson = dom1.window.localStorage.getItem(STORAGE_KEY);

// ---------- instance 2: FRESH load, same localStorage ----------
const dom2 = await loadDom(savedJson);
doc = dom2.window.document;
assert(doc.body.textContent.includes('৳'), 'PERSISTED: currency BDT shows ৳ after reload');

// Lucky Draw: persistent banner
navBtn(doc, 'Lucky Draw').click();
await sleep(400);
doc = dom2.window.document;
const banner2 = doc.querySelector('.winner-banner');
assert(banner2 && banner2.textContent.includes(winnerName), 'PERSISTED: winner banner still shows ' + winnerName + ' after reload');

// History: month row + balance sheet
navBtn(doc, 'History').click();
await sleep(400);
doc = dom2.window.document;
assert(doc.body.textContent.includes('Balance Sheet'), 'history shows balance sheet');
assert(doc.body.textContent.includes('Dec 2026'), 'history shows Dec 2026 row');
assert(doc.body.textContent.includes(winnerName), 'history row shows winner ' + winnerName);
assert(doc.body.textContent.includes('৳ 15,000'), 'history shows collected ৳ 15,000 for Dec (Ali paid)');

// Members: winner BC status tick persists
navBtn(doc, 'Members').click();
await sleep(400);
doc = dom2.window.document;
const winnerCard2 = Array.from(doc.querySelectorAll('.member-card')).find((c) => c.textContent.includes(winnerName));
assert(winnerCard2 && winnerCard2.textContent.includes('Committee Received (Dec 2026)'), 'PERSISTED: winner card shows Committee Received (Dec 2026)');
assert(winnerCard2.textContent.includes('Monthly Installment'), 'member card still shows installment badge');

console.log('\nAll jsdom v2.0.0 checks passed.');
process.exit(0);
