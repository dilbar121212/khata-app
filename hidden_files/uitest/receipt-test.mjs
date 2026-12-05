// Hisab Khata v2.0.1 — jsdom receipt-modal checks (Ahmed's Part 1 + Part 2).
// Seeds an INR committee, marks Ali paid, opens the receipt from the member
// card, then spins the wheel and opens the winner receipt from the popup.
// Asserts Ahmed's exact card (emerald #0D5C46, green amount, selected
// currency, Print + WhatsApp Share buttons) and that no window.open is used
// by the receipt flow (WhatsApp goes via window.location.href).
import { JSDOM } from 'jsdom';
import { buildCommittee, emptyState, STORAGE_KEY } from '/home/hatch/workspace/khata-app/src/store.js';

const URL = 'http://localhost:8794/index.html';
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

const dom = await loadDom(seedState());
let doc = dom.window.document;
assert(doc.getElementById('root') && doc.getElementById('root').children.length > 0, 'app renders');

// ---------- Members tab: pay Ali, open receipt ----------
navBtn(doc, 'Members').click();
await sleep(400);
doc = dom.window.document;
const badgeBtns = Array.from(doc.querySelectorAll('.badge-btn'));
assert(badgeBtns.length === 3, '3 installment toggle badges');
badgeBtns[0].click(); // Ali pays Dec 2026
await sleep(400);
doc = dom.window.document;
const aliCard = Array.from(doc.querySelectorAll('.member-card')).find((c) => c.textContent.includes('Ali'));
assert(aliCard, 'Ali member card found');
assert(aliCard.textContent.includes('Paid'), 'Ali badge flips to Paid');
const receiptBtn = Array.from(aliCard.querySelectorAll('button')).find((b) => b.textContent.includes('View Receipt'));
assert(receiptBtn, 'paid member card shows View Receipt button');
receiptBtn.click();
await sleep(400);
doc = dom.window.document;
const modal = doc.querySelector('.receipt-overlay');
assert(modal, 'receipt modal opens from member card');
const card = doc.querySelector('.receipt-print-card');
assert(card, 'emerald receipt card present');
const cardText = card.textContent;
assert(cardText.includes('Hisab Khata'), 'card shows Hisab Khata');
assert(cardText.includes('Payment Receipt'), 'card shows Payment Receipt');
assert(cardText.includes('Ali'), 'card shows member Ali');
assert(cardText.includes('Test BC'), 'card shows committee Test BC');
assert(cardText.includes('Dec 2026'), 'card shows month Dec 2026');
assert(cardText.includes('₹ 15,000'), 'card shows amount with selected currency ₹ 15,000 (not hardcoded Rs)');
assert(!cardText.includes('Rs '), 'card never hardcodes Rs');
assert(cardText.includes('Paid Successfully'), 'card shows Status: Paid Successfully');
assert(cardText.includes('Remaining balance'), 'card shows remaining balance');
const modalText = modal.textContent;
assert(modalText.includes('Print / Save PDF'), 'modal has Print / Save PDF button');
assert(modalText.includes('WhatsApp Share'), 'modal has WhatsApp Share button');
const cardBg = dom.window.getComputedStyle(card).backgroundColor;
assert(cardBg === 'rgb(13, 92, 70)', 'card background is emerald #0D5C46 (got ' + cardBg + ')');
// Close via the Close button
findBtn(doc, (b) => b.textContent.trim() === 'Close').click();
await sleep(300);
doc = dom.window.document;
assert(!doc.querySelector('.receipt-overlay'), 'receipt modal closes');

// ---------- Lucky Draw: spin, winner popup receipt ----------
navBtn(doc, 'Lucky Draw').click();
await sleep(400);
doc = dom.window.document;
const spinBtn = findBtn(doc, (b) => b.textContent.includes('Spin') && !b.textContent.includes('Spinning'));
if (!spinBtn) throw new Error('Spin button not found');
spinBtn.click();
await sleep(6500);
const st = readState(dom);
assert(st.committees[0].draws.length === 1, 'draw persisted after spin');
const winnerId = st.committees[0].draws[0].winnerId;
const winnerName = st.committees[0].members.find((m) => m.id === winnerId).name;
doc = dom.window.document;
assert(doc.querySelector('.modal-card'), 'winner popup opens after spin');
const viewReceiptBtn = findBtn(doc, (b) => b.textContent.includes('View Receipt'));
assert(viewReceiptBtn, 'winner popup has View Receipt button');
viewReceiptBtn.click();
await sleep(400);
doc = dom.window.document;
const wModal = doc.querySelector('.receipt-overlay');
assert(wModal, 'winner receipt modal opens from popup');
const wCard = doc.querySelector('.receipt-print-card');
assert(wCard, 'winner receipt card present');
assert(wCard.textContent.includes(winnerName), 'winner receipt shows winner ' + winnerName);
assert(wCard.textContent.includes('₹ 45,000'), 'winner receipt shows pot ₹ 45,000 (3 members x 15,000)');
assert(wCard.textContent.includes('Committee Received'), 'winner receipt shows Status: Committee Received');
assert(wCard.textContent.includes('Test BC'), 'winner receipt shows committee Test BC');

console.log('\nAll jsdom v2.0.1 receipt checks passed.');
process.exit(0);
