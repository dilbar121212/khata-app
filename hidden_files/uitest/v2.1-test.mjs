// Hisab Khata v2.1.0 — jsdom visual-reskin smoke checks.
// Verifies the reskin without touching logic: header gradient class + glass
// language toggle, 4 stat icon badges, 6 pastel QA tiles with SVG icons,
// SVG bottom-nav icons, emerald dashed BC empty state with primary CTA,
// and the 3-way language toggle (اردو / Roman / EN) flipping dir + labels.
// v2.1.2: header toggle is a 3-segment pill, not a 2-way cycle button.
// Run: npx vite preview --port 8795 (from khata-app/) then
//       node hidden_files/uitest/v2.1-test.mjs
import { JSDOM } from 'jsdom';
import { emptyState, STORAGE_KEY } from '/home/hatch/workspace/khata-app/src/store.js';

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

// ---------- 1. Fresh install, Urdu default ----------
{
  const { dom, errors } = await loadDom(null);
  const doc = dom.window.document;
  assert(doc.getElementById('root') && doc.getElementById('root').children.length > 0, 'app mounts (Urdu default)');
  assert(errors.length === 0, 'no JS errors on load (got: ' + errors.join('; ') + ')');
  assert(doc.documentElement.dir === 'rtl', 'dir=rtl in Urdu mode');
  assert(doc.documentElement.lang === 'ur', 'lang=ur in Urdu mode');

  const toggle = doc.querySelector('.lang-toggle');
  assert(!!toggle, 'header language toggle pill exists');
  const segs = Array.from(toggle.querySelectorAll('.lang-seg'));
  assert(segs.length === 3, 'toggle has 3 segments (got ' + segs.length + ')');
  assert(segs.map((s) => s.textContent.trim()).join('|') === 'اردو|Roman|EN', 'segments read اردو / Roman / EN');
  assert(segs[0].classList.contains('active'), 'اردو segment is active in Urdu mode');
  assert(!doc.querySelector('.biz-name'), 'redundant business-name pill is gone from header');
  assert(doc.querySelector('.topbar .logo') && doc.querySelector('.brand-name'), 'H logo badge + title kept');

  const badges = Array.from(doc.querySelectorAll('.stat-badge'));
  assert(badges.length === 4, '4 stat icon badges (got ' + badges.length + ')');
  assert(badges.every((b) => b.querySelector('svg')), 'every stat badge holds an SVG');
  assert(doc.querySelectorAll('.stat-badge.green').length === 1, 'Udhaar badge is green tint');
  assert(doc.querySelectorAll('.stat-badge.red').length === 1, 'Dena badge is red tint');
  assert(doc.querySelectorAll('.stat-badge.teal').length === 1, 'Cash badge is teal tint');
  assert(doc.querySelectorAll('.stat-badge.amber').length === 1, 'Today badge is amber tint');
  assert(doc.querySelector('.stat-value.red'), 'Dena amount is red');
  assert(doc.querySelector('.stat-value.teal'), 'Cash amount is emerald');

  const qaTiles = Array.from(doc.querySelectorAll('.qa-ico'));
  assert(qaTiles.length === 6, '6 quick-action icon tiles (got ' + qaTiles.length + ')');
  assert(qaTiles.every((t) => t.querySelector('svg')), 'every QA tile holds an SVG (no emoji)');
  ['green', 'blue', 'orange', 'purple', 'cyan', 'slate'].forEach((c) => {
    assert(doc.querySelectorAll('.qa-ico.' + c).length === 1, 'QA tile colour present: ' + c);
  });
  assert(!Array.from(doc.querySelectorAll('.qa-btn')).some((b) => /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(b.textContent)), 'no emoji left in quick actions');

  const navSvgs = Array.from(doc.querySelectorAll('.nav-ico svg'));
  assert(navSvgs.length === 4, '4 bottom-nav SVG icons (got ' + navSvgs.length + ')');
  assert(doc.querySelector('.navbtn.active'), 'an active nav tab is highlighted');

  const emptyBc = doc.querySelector('.empty-bc');
  assert(!!emptyBc, 'BC empty state is the new emerald dashed card');
  const cta = emptyBc && emptyBc.querySelector('.btn.primary');
  assert(!!cta, 'empty state has a primary CTA button (not a text link)');
  assert(cta && cta.textContent.includes('نئی بی سی بنائیں'), 'CTA reads "+ نئی بی سی بنائیں" in Urdu');

  // ---------- 2. Toggle to Roman Urdu ----------
  const segRoman = Array.from(toggle.querySelectorAll('.lang-seg')).find((s) => s.textContent.trim() === 'Roman');
  assert(!!segRoman, 'Roman segment exists');
  segRoman.click();
  await sleep(400);
  assert(doc.documentElement.dir === 'ltr', 'dir flips to ltr in Roman mode');
  assert(doc.documentElement.lang === 'ro', 'lang flips to ro after Roman segment');
  assert(doc.querySelector('.empty-bc .btn.primary').textContent.includes('Nayi BC Banayein'), 'CTA reads "+ Nayi BC Banayein" in Roman mode');
  assert(doc.querySelector('.stat-value'), 'stat values still render in Roman mode');

  // ---------- 3. Toggle to English ----------
  const toggleEn = doc.querySelector('.lang-toggle');
  const segEn = Array.from(toggleEn.querySelectorAll('.lang-seg')).find((s) => s.textContent.trim() === 'EN');
  assert(!!segEn, 'EN segment exists');
  segEn.click();
  await sleep(400);
  assert(doc.documentElement.dir === 'ltr', 'dir stays ltr in English mode');
  assert(doc.documentElement.lang === 'en', 'lang flips to en after EN segment');
  assert(doc.querySelector('.empty-bc .btn.primary').textContent.includes('Create New Committee'), 'CTA reads "+ Create New Committee" in English');
  assert(doc.querySelector('.stat-value'), 'stat values still render in English mode');

  // ---------- 4. Toggle back to Urdu ----------
  const toggleUr = doc.querySelector('.lang-toggle');
  const segUr = Array.from(toggleUr.querySelectorAll('.lang-seg')).find((s) => s.textContent.trim() === 'اردو');
  assert(!!segUr, 'اردو segment exists');
  segUr.click();
  await sleep(400);
  assert(doc.documentElement.dir === 'rtl', 'dir flips back to rtl');
  assert(doc.documentElement.lang === 'ur', 'lang flips back to ur');
  assert(doc.querySelector('.empty-bc .btn.primary').textContent.includes('نئی بی سی بنائیں'), 'CTA back to Urdu');

  // ---------- 5. Empty-state CTA opens the create-BC flow ----------
  doc.querySelector('.empty-bc .btn.primary').click();
  await sleep(400);
  assert(doc.body.textContent.includes('بی سی') || doc.body.textContent.includes('BC'), 'CTA opens the BC create view');
  dom.window.close();
}

// ---------- 6. Seeded committee: dashboard renders, no empty state ----------
{
  const s = emptyState();
  s.settings.lang = 'en';
  const { buildCommittee } = await import('/home/hatch/workspace/khata-app/src/store.js');
  const bc = buildCommittee({ name: 'Test BC', monthlyAmount: '15000', targetMembers: 10, startMonth: '2026-12' });
  bc.members = [{ id: 'm1', name: 'Ali', phone: '', joinedAt: 1 }];
  s.committees = [bc];
  const { dom, errors } = await loadDom(JSON.stringify(s));
  const doc = dom.window.document;
  assert(doc.getElementById('root').children.length > 0, 'app mounts with a committee');
  assert(errors.length === 0, 'no JS errors with seeded committee');
  assert(!doc.querySelector('.empty-bc'), 'no empty state when a BC exists');
  assert(doc.querySelector('.committee-card'), 'committee summary card renders');
  assert(doc.querySelectorAll('.stat-badge').length === 4, 'stat badges render with a committee');
  dom.window.close();
}

if (failures > 0) { console.error(failures + ' check(s) FAILED'); process.exit(1); }
console.log('All v2.1.0 reskin smoke checks passed.');
