// One-off check: legal footer renders on the fresh-install welcome screen
// AND on the dashboard, with working Privacy / Terms / Contact links.
import { JSDOM } from 'jsdom';
import { emptyState, STORAGE_KEY } from '/home/hatch/workspace/khata-app/src/store.js';

const URL = 'http://127.0.0.1:8798/index.html';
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

function checkFooter(doc, where) {
  const foot = doc.querySelector('.legal-footer');
  assert(!!foot, where + ': .legal-footer rendered');
  if (!foot) return;
  const links = Array.from(foot.querySelectorAll('a'));
  assert(links.some((a) => a.textContent.includes('Privacy Policy') && a.getAttribute('href') === 'privacy.html'), where + ': Privacy Policy link -> privacy.html');
  assert(links.some((a) => a.textContent.includes('Terms of Service') && a.getAttribute('href') === 'terms.html'), where + ': Terms of Service link -> terms.html');
  assert(links.some((a) => a.textContent.includes('silkylineai@gmail.com') && a.getAttribute('href') === 'mailto:silkylineai@gmail.com'), where + ': Contact mailto silkylineai@gmail.com');
  assert(links.filter((a) => a.getAttribute('target') === '_blank').length >= 2, where + ': legal links open in a new tab');
}

// 1. Fresh install -> welcome screen (what a Softonic reviewer sees first)
const fresh = await loadDom(null);
assert(fresh.errors.length === 0, 'fresh: zero JS errors (' + fresh.errors.join('; ') + ')');
assert(!!fresh.dom.window.document.querySelector('.welcome-card'), 'fresh: welcome screen shown');
checkFooter(fresh.dom.window.document, 'fresh welcome');
fresh.dom.window.close();

// 2. Welcomed user -> dashboard
const s = emptyState();
s.settings.welcomed = true;
const dash = await loadDom(JSON.stringify(s));
assert(dash.errors.length === 0, 'dashboard: zero JS errors (' + dash.errors.join('; ') + ')');
checkFooter(dash.dom.window.document, 'dashboard');

// 3. Privacy view (via Profile -> Privacy Policy button) has Terms link too
const doc = dash.dom.window.document;
const profileTab = Array.from(doc.querySelectorAll('.float-tab')).find((b) => b.textContent.includes('Profile') || b.textContent.includes('پروفائل'));
assert(!!profileTab, 'profile tab found');
if (profileTab) {
  profileTab.click();
  await sleep(400);
  // Privacy button lives inside the App Settings accordion — open it first
  const settingsAcc = Array.from(doc.querySelectorAll('.acc-head')).find((h) => h.textContent.includes('App Settings') || h.textContent.includes('ایپ سیٹنگ'));
  assert(!!settingsAcc, 'profile: App Settings accordion found');
  if (settingsAcc) settingsAcc.click();
  await sleep(300);
  const privBtn = Array.from(doc.querySelectorAll('button')).find((b) => b.textContent.includes('Privacy Policy') || b.textContent.includes('پرائیویسی'));
  assert(!!privBtn, 'profile: Privacy Policy button found');
  if (privBtn) {
    privBtn.click();
    await sleep(400);
    const links = Array.from(doc.querySelectorAll('.privacy-links a'));
    assert(links.some((a) => a.textContent.includes('Terms of Service') && a.getAttribute('href') === 'terms.html'), 'privacy view: Terms of Service link present');
  }
}
dash.dom.window.close();

console.log(failures === 0 ? 'FOOTER CHECK: ALL PASS' : 'FOOTER CHECK: ' + failures + ' FAILURES');
process.exit(failures === 0 ? 0 : 1);
