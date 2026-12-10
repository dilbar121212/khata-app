// Hisab Khata v3.0.0 — modern FinTech redesign (Easy Khata-inspired) +
// Dual Profile & Authentication (Google Sign-In via Firebase, or local).
// All data still lives ONLY in localStorage (key silkyline-khata-v1).
// Ledger / cashbook / committee / wheel / receipt logic is unchanged
// (see the preserved components at the end of this file).
import { useEffect, useRef, useState } from 'react';
import {
  APP_NAME, CATEGORIES, CATEGORY_ORDER, CURRENCIES, OTHER_ITEM,
  activeBusiness, applyGoogleUser, bcBalanceSheet, bcCanAddMember, bcCanDeleteMember,
  bcCurrentMonth, bcCycle, bcDuration, bcEligible, bcHasPaidAny, bcHasReceived,
  bcHisaab, bcIsPaid, bcLastDraw, bcMonths, bcMonthWinner, bcNextDrawMonth,
  bcPaidCount, bcPot, bcWinMonth, bcWinners, buildCommittee, buildEntry,
  buildExport, buildReceiptData, cashbookTotals, createBusiness, currencySymbol,
  customerEntries, customerMonthTotals, customerTotals, dashboardTotals,
  deleteBcMember, emptyState, ensureProfiles, fmtDate, fmtMoney, hashPin,
  loadState, monthKey, monthLabel, newId, num, pinMatches, purgeDeleted,
  receiptWhatsAppText, restoreDeleted, saveState, signOutToLocal,
  softDeleteCashbook, softDeleteCustomer, softDeleteEntry, switchBusiness,
  thisMonthKey, todayISO, updateBcMember, updateBusinessInfo, validateCommittee,
  validateEntry, validateImport,
} from './store.js';
import { categoryName, presetItemName, t } from './i18n.js';
import {
  getFirebaseAuth, isFirebaseConfigured, signInWithGoogle, signOutGoogle,
  watchGoogleUser,
} from './firebase.js';

export const APP_URL = 'https://dilbar121212.github.io/khata-app/';
export const APP_VERSION = '3.0.3';

// Fixed support contacts (Ahmed, 2026-12-05): the WhatsApp Helpline
// ALWAYS reaches Silkyline support on this number — never the business
// phone — so customers outside Pakistan can reach support too. The
// business phone field stays for visiting cards / business info only.
export const SUPPORT_WHATSAPP = '923456434988';
export const SUPPORT_EMAIL = 'silkylineai@gmail.com';

// ---- First-open language (Ahmed, 2026-12-10): pick the default language
// from the device's country/timezone when the user has NO saved preference.
// Pakistan (Asia/Karachi) -> Urdu; India/Bangladesh (Kolkata/Dhaka) ->
// Roman Urdu, which is what people there use; everywhere else -> English.
// All three options stay on the toggle either way. A saved settings.lang
// always wins over detection.
function detectDefaultLang() {
  try {
    var tz = (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || '';
    if (/karachi/i.test(tz)) return 'ur';
    if (/kolkata|calcutta|dhaka/i.test(tz)) return 'ro';
    var nav = (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage)) || '';
    if (/^ur/i.test(nav)) return 'ur';
    return 'en';
  } catch (e) { return 'ur'; }
}

// ---- Inline SVG icons (Feather/Lucide style, stroke-based, no dependency) ----
const ICON_PATHS = {
  grid: (<g><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></g>),
  users: (<g><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></g>),
  target: (<g><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></g>),
  calendar: (<g><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></g>),
  clock: (<g><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></g>),
  filePlus: (<g><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="12" y1="18" x2="12" y2="12" /><line x1="9" y1="15" x2="15" y2="15" /></g>),
  book: (<g><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></g>),
  banknote: (<g><rect width="20" height="12" x="2" y="6" rx="2" ry="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></g>),
  layers: (<g><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></g>),
  database: (<g><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></g>),
  settings: (<g><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" /></g>),
  globe: (<g><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></g>),
  trendUp: (<g><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></g>),
  trendDown: (<g><polyline points="23 18 13.5 8.5 8.5 13.5 1 6" /><polyline points="17 18 23 18 23 12" /></g>),
  wallet: (<g><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4Z" /></g>),
  receipt: (<g><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" /><line x1="8" y1="7" x2="16" y2="7" /><line x1="8" y1="11" x2="16" y2="11" /></g>),
  phone: (<g><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></g>),
  mail: (<g><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></g>),
  trophy: (<g><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" /></g>),
  rotate: (<g><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></g>),
  store: (<g><path d="M3 9l1.7-5h14.6L21 9" /><path d="M3 9v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9" /><path d="M3 9h18" /><path d="M9.5 21v-7h5v7" /><path d="M7 12.5h.01M17 12.5h.01" /></g>),
  chevronDown: (<g><polyline points="6 9 12 15 18 9" /></g>),
  chevronLeft: (<g><polyline points="15 18 9 12 15 6" /></g>),
  chevronRight: (<g><polyline points="9 18 15 12 9 6" /></g>),
  x: (<g><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></g>),
  plus: (<g><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></g>),
  user: (<g><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></g>),
  userPlus: (<g><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" /></g>),
  search: (<g><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></g>),
  sliders: (<g><line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" /></g>),
  printer: (<g><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></g>),
  share: (<g><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></g>),
  download: (<g><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></g>),
  card: (<g><rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" /></g>),
  trash: (<g><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></g>),
  undo: (<g><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></g>),
  pencil: (<g><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" /></g>),
  check: (<g><polyline points="20 6 9 17 4 12" /></g>),
  logout: (<g><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></g>),
  camera: (<g><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></g>),
  menu: (<g><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></g>),
  facebook: (<g><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></g>),
  music: (<g><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></g>),
  play: (<g><polygon points="6 3 20 12 6 21 6 3" /></g>),
  googleG: (<g><text x="12" y="17" fontSize="17" fontWeight="800" textAnchor="middle" fill="currentColor" stroke="none">G</text></g>),
  star: (<g><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></g>),
};
function Ico({ kind }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON_PATHS[kind] || null}
    </svg>
  );
}

const ls = typeof window !== 'undefined' ? window.localStorage : null;

function waLink(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

function openWa(text) {
  window.open(waLink(text), '_blank');
}

// Display names with translated fallbacks (never a hardcoded real name).
function bizNameFor(state, lang) {
  const b = activeBusiness(state);
  const n = b && b.name ? b.name : '';
  return n || t(lang, 'defaultBusinessName');
}
function userNameFor(state, lang) {
  const u = state.settings && state.settings.user;
  const n = u && u.userName ? u.userName : '';
  return n || t(lang, 'defaultUserName');
}
function initialsOf(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return 'HK';
}

// ---- Lightweight confetti (canvas, no dependency, offline-safe) ----
function fireConfetti() {
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }
    canvas.width = window.innerWidth || 360;
    canvas.height = window.innerHeight || 640;
    const colors = ['#635BFF', '#10B981', '#F59E0B', '#FFFFFF', '#FBBF24'];
    const parts = [];
    for (let i = 0; i < 120; i++) {
      parts.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.3,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        vy: 2 + Math.random() * 3, vx: -1.5 + Math.random() * 3,
        rot: Math.random() * 360, vr: -3 + Math.random() * 6,
        color: colors[i % colors.length],
      });
    }
    const start = Date.now();
    (function frame() {
      const el = Date.now() - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of parts) {
        p.y += p.vy; p.x += p.vx; p.rot += p.vr;
        if (p.y < canvas.height + 20) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive && el < 4000 && window.requestAnimationFrame) window.requestAnimationFrame(frame);
      else canvas.remove();
    })();
  } catch (e) { /* confetti is cosmetic */ }
}

// ---- Small WebAudio fanfare (oscillator only, no audio files) ----
function playFanfare() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach(function (f, i) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      const t0 = ac.currentTime + i * 0.14;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      o.connect(g);
      g.connect(ac.destination);
      o.start(t0);
      o.stop(t0 + 0.55);
    });
  } catch (e) { /* sound is cosmetic */ }
}

// ---- WhatsApp texts (wa.me/?text= — no number hardcoded) ----
function paymentReceiptText(lang, state, bc, member, month) {
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const paidMonths = (bc.payments || []).filter(function (p) { return p.memberId === member.id; }).length;
  const remainingMonths = Math.max(0, bcDuration(bc) - paidMonths);
  const lines = [];
  lines.push('🧾 ' + t(lang, 'receiptTitle') + ' — ' + bc.name);
  lines.push(t(lang, 'name') + ': ' + member.name);
  lines.push(monthLabel(month, lang));
  lines.push(t(lang, 'amountPaid') + ': ' + fmtMoney(bc.monthlyAmount, cur));
  lines.push(t(lang, 'date') + ': ' + fmtDate(todayISO()));
  lines.push(t(lang, 'remainingBalance') + ': ' + fmtMoney(remainingMonths * num(bc.monthlyAmount), cur) + ' (' + remainingMonths + ' ' + t(lang, 'monthsUnit') + ')');
  lines.push('— ' + bizNameFor(state, lang));
  return lines.join('\n');
}

function winnerReceiptText(lang, state, bc, winner, month) {
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const lines = [];
  lines.push('🎉 ' + t(lang, 'winnerCongrats') + ' — ' + bc.name);
  lines.push(t(lang, 'winnerNameLabel') + ': ' + winner.name);
  lines.push(monthLabel(month, lang));
  lines.push(t(lang, 'amountReceived') + ': ' + fmtMoney(bcPot(bc), cur));
  lines.push(t(lang, 'date') + ': ' + fmtDate(todayISO()));
  lines.push(t(lang, 'remainingBalance') + ': ' + fmtMoney(bcHisaab(bc).remainingBalance, cur));
  lines.push('— ' + bizNameFor(state, lang));
  return lines.join('\n');
}

function installmentReminderText(lang, state, bc, member, month) {
  const cur = (state.settings && state.settings.currency) || 'PKR';
  if (lang === 'ur') {
    return 'Assalam o Alaikum ' + member.name + ', ' + bc.name + ' ki ' + monthLabel(month, lang) + ' ki qist ' + fmtMoney(bc.monthlyAmount, cur) + ' baaqi hai. Meherbani farma kar jald ada kar dein. — ' + bizNameFor(state, lang);
  }
  if (lang === 'ro') {
    return 'Assalam o Alaikum ' + member.name + ', ' + bc.name + ' ki ' + monthLabel(month, lang) + ' ki qist ' + fmtMoney(bc.monthlyAmount, cur) + ' baaqi hai. Meherbani farma kar jald ada kar dein. — ' + bizNameFor(state, lang);
  }
  return 'Assalam o Alaikum ' + member.name + ', your ' + monthLabel(month, lang) + ' installment of ' + fmtMoney(bc.monthlyAmount, cur) + ' for ' + bc.name + ' is pending. Kindly pay soon. — ' + bizNameFor(state, lang);
}

// ---- Avatar picture: compress to max 256x256 JPEG base64 (localStorage-safe) ----
function compressAvatar(file) {
  return new Promise(function (resolve) {
    try {
      if (!file || !window.FileReader || !window.Image) { resolve(null); return; }
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const img = new Image();
          img.onload = function () {
            try {
              const max = 256;
              let w = img.naturalWidth || img.width || 0;
              let h = img.naturalHeight || img.height || 0;
              if (!w || !h) { resolve(null); return; }
              const scale = Math.min(1, max / Math.max(w, h));
              w = Math.max(1, Math.round(w * scale));
              h = Math.max(1, Math.round(h * scale));
              const c = document.createElement('canvas');
              c.width = w; c.height = h;
              const ctx = c.getContext && c.getContext('2d');
              if (!ctx) { resolve(null); return; }
              ctx.drawImage(img, 0, 0, w, h);
              resolve(c.toDataURL('image/jpeg', 0.85));
            } catch (e) { resolve(null); }
          };
          img.onerror = function () { resolve(null); };
          img.src = String(reader.result || '');
        } catch (e) { resolve(null); }
      };
      reader.onerror = function () { resolve(null); };
      reader.readAsDataURL(file);
    } catch (e) { resolve(null); }
  });
}

function downloadBlob(blob, filename) {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    return true;
  } catch (e) { return false; }
}
function PinLock({ lang, onUnlock, onForgot, onLang }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const tr = function (k) { return t(lang, k); };
  return (
    <div className="pin-wrap">
      <div className="pin-card">
        <div className="lang-toggle wide" role="group" aria-label={tr('language')}>
          <button className={lang === 'ur' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('ur'); }} aria-label="Urdu">اردو</button>
          <button className={lang === 'ro' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('ro'); }} aria-label="Roman Urdu">Roman</button>
          <button className={lang === 'en' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('en'); }} aria-label="English">EN</button>
        </div>
        <div className="logo big">H</div>
        <h2>{lang === 'ur' ? tr('appName') : APP_NAME}</h2>
        <p>{tr('enterPinTitle')}</p>
        <input
          className="input pin-input"
          type="password"
          inputMode="numeric"
          maxLength={4}
          value={pin}
          placeholder="••••"
          onChange={function (e) { setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); setErr(''); }}
          onKeyDown={function (e) {
            if (e.key === 'Enter') {
              const m = onUnlock(pin);
              if (m) setErr(m);
            }
          }}
        />
        {err && <div className="err">{err}</div>}
        <button
          className="btn primary full"
          onClick={function () {
            const m = onUnlock(pin);
            if (m) setErr(m);
          }}
        >{tr('unlock')}</button>
        <button className="linkbtn" onClick={onForgot}>{tr('forgotPin')}</button>
      </div>
    </div>
  );
}


function CustomerLedger({ lang, state, customer, onBack, onAddEntry, onDeleteEntry, onDeleteCustomer }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const [filter, setFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const tot = customerTotals(state.entries, customer.id);
  const tm = customerMonthTotals(state.entries, customer.id, thisMonthKey());
  const entries = customerEntries(state.entries, customer.id, filter);
  const now = new Date();

  // Running balance per entry (oldest -> newest), over FULL history.
  const allAsc = state.entries
    .filter(function (e) { return e.customerId === customer.id; })
    .slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
  let run = 0;
  const runBal = {};
  allAsc.forEach(function (e) {
    run += e.type === 'udhaar' ? num(e.amount) : -num(e.amount);
    runBal[e.id] = run;
  });

  function statementText() {
    const lines = [];
    lines.push(state.settings.businessName + ' — ' + tr('statementTitle'));
    lines.push(tr('name') + ': ' + customer.name);
    if (customer.phone) lines.push(tr('phone') + ': ' + customer.phone);
    lines.push(tr('date') + ': ' + fmtDate(todayISO()));
    lines.push('------------------------');
    allAsc.forEach(function (e) {
      if (e.type === 'udhaar') {
        const cat = e.category ? ' (' + categoryName(lang, e.category) + ')' : '';
        const qr = e.qty ? ' ' + e.qty + ' x ' + fmt(e.rate) : '';
        lines.push(fmtDate(e.date) + ' | ' + presetItemName(lang, e.item) + cat + qr + ' = ' + fmt(e.amount) + ' (' + tr('udhaarLabel') + ')');
      } else {
        lines.push(fmtDate(e.date) + ' | ' + tr('cashReceivedLabel') + ' ' + fmt(e.amount));
      }
    });
    lines.push('------------------------');
    lines.push(tr('totalUdhaar') + ': ' + fmt(tot.udhaar));
    lines.push(tr('totalCash') + ': ' + fmt(tot.cash));
    lines.push(tr('balanceRemaining') + ': ' + fmt(tot.balance));
    return lines.join('\n');
  }

  return (
    <div>
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="card ledger-head">
        <div className="ledger-title">
          <span className="avatar big">{customer.name.slice(0, 1)}</span>
          <div>
            <div className="row-name big">{customer.name}</div>
            <div className="row-sub">{customer.phone || ''}</div>
          </div>
        </div>
        <div className="grid3">
          <div className="mini-stat red"><div>{tr('totalUdhaar')}</div><b>{fmt(tot.udhaar)}</b></div>
          <div className="mini-stat green"><div>{tr('totalCash')}</div><b>{fmt(tot.cash)}</b></div>
          <div className="mini-stat teal"><div>{tr('balanceRemaining')}</div><b>{fmt(tot.balance)}</b></div>
        </div>
        <div className="month-strip">
          <b>{tr('thisMonth')} ({monthLabel(thisMonthKey(now), lang)})</b>
          <span>{tr('monthUdhaar')}: <b className="red">{fmt(tm.udhaar)}</b></span>
          <span>{tr('monthCash')}: <b className="green">{fmt(tm.cash)}</b></span>
          <span>{tr('balanceRemaining')}: <b>{fmt(tot.balance)}</b></span>
        </div>
        <div className="row-actions">
          <button className="btn primary" onClick={function () { openWa(statementText()); }}>
            {tr('shareViaWhatsApp')}
          </button>
          <button className="btn danger-ghost" onClick={onDeleteCustomer}>{tr('confirmDelete')}</button>
        </div>
      </div>

      <button className="btn primary full" onClick={function () { setShowForm(!showForm); }}>
        {showForm ? tr('cancel') : '+ ' + tr('addEntry')}
      </button>
      {showForm && (
        <EntryForm
          lang={lang}
          cur={cur}
          onSave={function (draft) { onAddEntry(draft); setShowForm(false); }}
          onCancel={function () { setShowForm(false); }}
        />
      )}

      <div className="filter-row">
        {['all', 'this', 'last'].map(function (f) {
          return (
            <button key={f} className={filter === f ? 'chip active' : 'chip'}
              onClick={function () { setFilter(f); }}>
              {f === 'all' ? tr('filterAll') : f === 'this' ? tr('filterThisMonth') : tr('filterLastMonth')}
            </button>
          );
        })}
      </div>

      {entries.length === 0 ? (
        <div className="card muted">{filter === 'all' ? tr('noEntriesYet') : tr('noEntriesFilter')}</div>
      ) : (
        entries.map(function (e) {
          return (
            <div key={e.id} className="card entry-row">
              <div className="entry-top">
                <span className={'badge ' + (e.type === 'udhaar' ? 'red' : 'green')}>
                  {e.type === 'udhaar' ? tr('udhaarLabel') : tr('cashLabel')}
                </span>
                <span className="entry-date">{fmtDate(e.date)}</span>
                <span className="entry-month">{monthLabel(monthKey(e.date), lang)}</span>
                <button className="del" onClick={function () { onDeleteEntry(e.id); }}>✕</button>
              </div>
              {e.type === 'udhaar' ? (
                <div>
                  <div className="entry-item">{presetItemName(lang, e.item)}
                    {e.category && <span className="cat-chip">{categoryName(lang, e.category)}</span>}
                  </div>
                  {e.qty ? <div className="entry-sub">{e.qty} × {fmt(e.rate)} = {fmt(e.amount)}</div> : null}
                </div>
              ) : (
                <div className="entry-item">{tr('cashReceivedLabel')}</div>
              )}
              {e.note && <div className="entry-sub">{e.note}</div>}
              <div className="entry-bottom">
                <span className={e.type === 'udhaar' ? 'row-amt red' : 'row-amt green'}>
                  {e.type === 'udhaar' ? '+' : '−'}{fmt(e.amount)}
                </span>
                <span className="row-sub">{tr('balanceRemaining')}: {fmt(runBal[e.id] || 0)}</span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

// ---------- ENTRY FORM (item-waala udhaar) ----------

function EntryForm({ lang, cur, onSave, onCancel }) {
  const tr = function (k) { return t(lang, k); };
  const fmt = function (n) { return fmtMoney(n, cur || 'PKR'); };
  const [type, setType] = useState('udhaar');
  const [category, setCategory] = useState('electronics');
  const [itemSel, setItemSel] = useState('');
  const [itemCustom, setItemCustom] = useState('');
  const [qty, setQty] = useState('1');
  const [rate, setRate] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const presets = category === 'general' ? [] : CATEGORIES[category];
  // Resolved item name: preset pick, or typed name when "Other" / General.
  function resolvedItem() {
    if (category === 'general') return itemCustom;
    if (itemSel === OTHER_ITEM) return itemCustom;
    return itemSel;
  }
  const total = type === 'udhaar' ? Math.round(num(qty) * num(rate)) : 0;

  return (
    <div className="card form-card">
      <div className="type-toggle">
        <button className={type === 'udhaar' ? 'toggle-btn active-red' : 'toggle-btn'} onClick={function () { setType('udhaar'); }}>{tr('udhaarDiya')}</button>
        <button className={type === 'cash' ? 'toggle-btn active-green' : 'toggle-btn'} onClick={function () { setType('cash'); }}>{tr('cashMila')}</button>
      </div>

      {type === 'udhaar' && (
        <div>
          <label className="lbl">{tr('category')}</label>
          <div className="cat-row">
            {CATEGORY_ORDER.map(function (c) {
              return (
                <button key={c} className={category === c ? 'chip active' : 'chip'}
                  onClick={function () { setCategory(c); setItemSel(''); setItemCustom(''); }}>
                  {categoryName(lang, c)}
                </button>
              );
            })}
          </div>

          {category === 'general' ? (
            <div>
              <label className="lbl">{tr('itemName')}</label>
              <input className="input" value={itemCustom} placeholder={tr('itemPlaceholder')}
                onChange={function (e) { setItemCustom(e.target.value); }} />
            </div>
          ) : (
            <div>
              <label className="lbl">{tr('itemName')}</label>
              <select className="input" value={itemSel}
                onChange={function (e) { setItemSel(e.target.value); setItemCustom(''); }}>
                <option value="">{tr('selectItem')}</option>
                {presets.map(function (p) { return <option key={p} value={p}>{presetItemName(lang, p)}</option>; })}
                <option value={OTHER_ITEM}>{tr('other')}</option>
              </select>
              {itemSel === OTHER_ITEM && (
                <input className="input" value={itemCustom} placeholder={tr('otherItemName')}
                  onChange={function (e) { setItemCustom(e.target.value); }} />
              )}
            </div>
          )}

          <div className="grid2">
            <div>
              <label className="lbl">{tr('quantity')}</label>
              <input className="input" type="number" min="0" inputMode="decimal" value={qty}
                onChange={function (e) { setQty(e.target.value); }} />
            </div>
            <div>
              <label className="lbl">{tr('rate')}</label>
              <input className="input" type="number" min="0" inputMode="decimal" value={rate} placeholder="0"
                onChange={function (e) { setRate(e.target.value); }} />
            </div>
          </div>
          <div className="total-box">{tr('total')}: <b>{fmt(total)}</b></div>
        </div>
      )}

      {type === 'cash' && (
        <div>
          <label className="lbl">{tr('amount')}</label>
          <input className="input" type="number" min="0" inputMode="decimal" value={amount} placeholder="0"
            onChange={function (e) { setAmount(e.target.value); }} />
        </div>
      )}

      <label className="lbl">{tr('date')}</label>
      <input className="input" type="date" value={date} onChange={function (e) { setDate(e.target.value); }} />
      <label className="lbl">{tr('note')}</label>
      <input className="input" value={note} placeholder={tr('notePlaceholder')}
        onChange={function (e) { setNote(e.target.value); }} />
      {err && <div className="err">{err}</div>}
      <div className="row-actions">
        <button className="btn primary" onClick={function () {
          const draft = {
            type: type,
            category: type === 'udhaar' ? category : null,
            item: type === 'udhaar' ? resolvedItem() : '',
            qty: qty, rate: rate, amount: amount, date: date, note: note,
          };
          const e = validateEntry(draft);
          if (e) { setErr(tr(e)); return; }
          onSave(draft);
        }}>{tr('save')}</button>
        <button className="btn ghost" onClick={onCancel}>{tr('cancel')}</button>
      </div>
    </div>
  );
}

// ---------- CASHBOOK ----------

function CashbookView({ lang, state, onAdd, onDelete, onBack }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const [type, setType] = useState('in');
  const [cat, setCat] = useState('sale');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const tot = cashbookTotals(state.cashbook);
  const today = state.cashbook.filter(function (e) { return e.date === todayISO(); });
  const tToday = cashbookTotals(today);
  const list = state.cashbook.slice().sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
  function catName(c) {
    if (c === 'sale') return tr('catSale');
    if (c === 'wasooli') return tr('catWasooli');
    if (c === 'expense') return tr('catExpense');
    return tr('catOther');
  }
  return (
    <div>
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="grid3">
        <div className="mini-stat green"><div>{tr('cashIn')}</div><b>{fmt(tot.inTotal)}</b></div>
        <div className="mini-stat red"><div>{tr('cashOut')}</div><b>{fmt(tot.outTotal)}</b></div>
        <div className="mini-stat teal"><div>{tr('cashBalance')}</div><b>{fmt(tot.balance)}</b></div>
      </div>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('addCashEntry')}</div>
        <div className="type-toggle">
          <button className={type === 'in' ? 'toggle-btn active-green' : 'toggle-btn'} onClick={function () { setType('in'); }}>{tr('cashIn')}</button>
          <button className={type === 'out' ? 'toggle-btn active-red' : 'toggle-btn'} onClick={function () { setType('out'); }}>{tr('cashOut')}</button>
        </div>
        <label className="lbl">{tr('cashCategory')}</label>
        <select className="input" value={cat} onChange={function (e) { setCat(e.target.value); }}>
          <option value="sale">{tr('catSale')}</option>
          <option value="wasooli">{tr('catWasooli')}</option>
          <option value="expense">{tr('catExpense')}</option>
          <option value="other">{tr('catOther')}</option>
        </select>
        <label className="lbl">{tr('amount')}</label>
        <input className="input" type="number" min="0" inputMode="decimal" value={amount} placeholder="0"
          onChange={function (e) { setAmount(e.target.value); }} />
        <label className="lbl">{tr('date')}</label>
        <input className="input" type="date" value={date} onChange={function (e) { setDate(e.target.value); }} />
        <label className="lbl">{tr('note')}</label>
        <input className="input" value={note} placeholder={tr('notePlaceholder')}
          onChange={function (e) { setNote(e.target.value); }} />
        {err && <div className="err">{err}</div>}
        <button className="btn primary full" onClick={function () {
          if (!(num(amount) > 0)) { setErr(tr('errAmountRequired')); return; }
          if (!date) { setErr(tr('errDateRequired')); return; }
          onAdd({ id: newId(), date: date, type: type, category: cat, amount: Math.round(num(amount)), note: note.trim(), createdAt: Date.now() });
          setAmount(''); setNote(''); setErr('');
        }}>{tr('save')}</button>
      </div>
      <div className="section-title">{tr('dailyTotals')} — {fmtDate(todayISO())}</div>
      <div className="grid3">
        <div className="mini-stat green"><div>{tr('cashIn')}</div><b>{fmt(tToday.inTotal)}</b></div>
        <div className="mini-stat red"><div>{tr('cashOut')}</div><b>{fmt(tToday.outTotal)}</b></div>
        <div className="mini-stat teal"><div>{tr('cashBalance')}</div><b>{fmt(tToday.balance)}</b></div>
      </div>
      {list.length === 0 ? (
        <div className="card muted">{tr('noCashEntries')}</div>
      ) : (
        list.map(function (e) {
          return (
            <div key={e.id} className="card entry-row">
              <div className="entry-top">
                <span className={'badge ' + (e.type === 'in' ? 'green' : 'red')}>
                  {e.type === 'in' ? tr('cashIn') : tr('cashOut')}
                </span>
                <span className="entry-date">{fmtDate(e.date)}</span>
                <button className="del" onClick={function () { onDelete(e.id); }}>✕</button>
              </div>
              <div className="entry-item">{catName(e.category)}{e.note ? ' — ' + e.note : ''}</div>
              <div className="entry-bottom">
                <span className={e.type === 'in' ? 'row-amt green' : 'row-amt red'}>
                  {e.type === 'in' ? '+' : '−'}{fmt(e.amount)}
                </span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

// ---------- WASOOLI ----------

function WasooliView({ lang, state, onOpen, onBack }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const pending = state.customers
    .map(function (c) { return { c: c, tot: customerTotals(state.entries, c.id) }; })
    .filter(function (x) { return x.tot.balance > 0; })
    .sort(function (a, b) { return b.tot.balance - a.tot.balance; });
  return (
    <div>
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="card muted">{tr('wasooliSub')}</div>
      {pending.length === 0 ? (
        <div className="card muted">{tr('allSettled')}</div>
      ) : (
        pending.map(function (x) {
          const msg = lang === 'ur'
            ? 'Assalam o Alaikum ' + x.c.name + ', aap ke khate mein ' + fmt(x.tot.balance) + ' baaqi hain. Meherbani farma kar jald ada kar dein. — ' + state.settings.businessName
            : lang === 'ro'
              ? 'Assalam o Alaikum ' + x.c.name + ', aap ke khate mein ' + fmt(x.tot.balance) + ' baaqi hain. Meherbani farma kar jald ada kar dein. — ' + state.settings.businessName
              : 'Assalam o Alaikum ' + x.c.name + ', your remaining balance is ' + fmt(x.tot.balance) + '. Kindly pay soon. — ' + state.settings.businessName;
          return (
            <div key={x.c.id} className="card entry-row">
              <div className="ledger-title" onClick={function () { onOpen(x.c.id); }}>
                <span className="avatar">{x.c.name.slice(0, 1)}</span>
                <div>
                  <div className="row-name">{x.c.name}</div>
                  <div className="row-sub">{tr('totalUdhaar')}: {fmt(x.tot.udhaar)} · {tr('totalCash')}: {fmt(x.tot.cash)}</div>
                </div>
                <span className="row-amt red">{fmt(x.tot.balance)}</span>
              </div>
              <button className="btn primary full" onClick={function () { openWa(msg); }}>
                {tr('remind')} — {tr('shareViaWhatsApp')}
              </button>
            </div>
          );
        })
      )}
    </div>
  );
}

// ---------- BC / COMMITTEE ----------

function BCView({ lang, state, onOpen, onCreate, onBack }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [count, setCount] = useState(10);
  const [customCount, setCustomCount] = useState('');
  const [startMonth, setStartMonth] = useState(thisMonthKey());
  const [err, setErr] = useState('');
  const list = state.committees || [];
  return (
    <div>
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="card muted">{tr('bcSub')}</div>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('newBc')}</div>
        <label className="lbl">{tr('bcName')}</label>
        <input className="input" value={name} placeholder={tr('bcNamePlaceholder')}
          onChange={function (e) { setName(e.target.value); }} />
        <label className="lbl">{tr('monthlyAmount')}</label>
        <input className="input" type="number" min="0" inputMode="decimal" value={amount} placeholder="0"
          onChange={function (e) { setAmount(e.target.value); }} />
        <label className="lbl">{tr('membersCount')}</label>
        <div className="cat-row">
          {[10, 20, 30].map(function (n) {
            return (
              <button key={n} className={count === n && !customCount ? 'chip active' : 'chip'}
                onClick={function () { setCount(n); setCustomCount(''); }}>{n}</button>
            );
          })}
          <input className="input" style={{ maxWidth: 110 }} type="number" min="2" inputMode="numeric"
            value={customCount} placeholder="Custom"
            onChange={function (e) { setCustomCount(e.target.value); }} />
        </div>
        <label className="lbl">{tr('startMonth')}</label>
        <input className="input" type="month" value={startMonth}
          onChange={function (e) { setStartMonth(e.target.value); }} />
        <div className="muted-text">
          {tr('durationLabel')}: {customCount ? (num(customCount) || 0) : count} {tr('monthsUnit')} · {tr('pot')}: {fmt((customCount ? num(customCount) : count) * num(amount))}
        </div>
        {err && <div className="err">{err}</div>}
        <button className="btn primary full" onClick={function () {
          const draft = {
            name: name,
            monthlyAmount: amount,
            targetMembers: customCount ? customCount : count,
            startMonth: startMonth,
          };
          const e = validateCommittee(draft);
          if (e) { setErr(tr(e)); return; }
          onCreate(draft);
          setName(''); setAmount(''); setCount(10); setCustomCount(''); setErr('');
        }}>{tr('createBc')}</button>
      </div>
      {list.length === 0 ? (
        <div className="card muted">{tr('noBc')}</div>
      ) : (
        list.map(function (b) {
          return (
            <button key={b.id} className="rowcard" onClick={function () { onOpen(b.id); }}>
              <span className="avatar bc-avatar-ico"><Ico kind="target" /></span>
              <span className="row-main">
                <span className="row-name">{b.name}</span>
                <span className="row-sub">
                  {tr('members')}: {b.members.length} / {bcDuration(b)} · {tr('pot')}: {fmt(bcPot(b))} · {tr('monthsDone')}: {b.draws.length}
                </span>
              </span>
              <span className="row-amt">{fmt(b.monthlyAmount)}<span className="row-sub"> /{lang === 'ur' ? 'ماہ' : lang === 'ro' ? 'mahina' : 'mo'}</span></span>
            </button>
          );
        })
      )}
    </div>
  );
}

function BCDetail({ lang, bc, cur, business, onBack, onUpdate, onToast }) {
  const tr = function (k) { return t(lang, k); };
  const fmt = function (n) { return fmtMoney(n, cur || 'PKR'); };
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [memberErr, setMemberErr] = useState('');
  const [recMonth, setRecMonth] = useState(null);
  const nextMonth = bcNextDrawMonth(bc);
  const eligible = bcEligible(bc);
  const duration = bcDuration(bc);
  const months = bcMonths(bc);
  const winners = bcWinners(bc);
  const cycle = bcCycle(bc);
  const shownMonth = recMonth || (months.length ? months[months.length - 1] : bc.startMonth);
  const shownWinner = bcMonthWinner(bc, shownMonth);
  // Winner banner + history are derived from PERSISTED draws, never from
  // local state — so they are still there after closing/reopening the app.
  const lastDraw = bcLastDraw(bc);
  const lastWinner = lastDraw ? bcMonthWinner(bc, lastDraw.month) : null;
  const hisaab = bcHisaab(bc);
  const full = !bcCanAddMember(bc);

  function recordDraw(w) {
    if (!nextMonth) return;
    onUpdate(function (b) {
      b.draws.push({ month: nextMonth, winnerId: w.id, cycle: bcCycle(b), drawnAt: Date.now() });
    });
    setRecMonth(nextMonth);
    onToast(tr('drawSaved'));
  }

  return (
    <div>
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="card ledger-head">
        <div className="row-name big">{bc.name}</div>
        <div className="row-sub">
          {monthLabel(bc.startMonth, lang)} · {tr('durationLabel')}: {duration} {tr('monthsUnit')}
          {cycle > 0 ? ' · ' + tr('cycleComplete') : ''}
        </div>
        <div className="grid3">
          <div className="mini-stat"><div>{tr('members')}</div><b>{bc.members.length} / {bcDuration(bc)}</b></div>
          <div className="mini-stat"><div>{tr('monthlyAmount')}</div><b>{fmt(bc.monthlyAmount)}</b></div>
          <div className="mini-stat teal"><div>{tr('pot')}</div><b>{fmt(bcPot(bc))}</b></div>
        </div>
        <div className="grid3">
          <div className="mini-stat"><div>{tr('monthsDone')}</div><b>{bc.draws.length}</b></div>
          <div className="mini-stat green"><div>{tr('receivedBc')}</div><b>{winners.length}</b></div>
          <div className="mini-stat"><div>{tr('drawForMonth')}</div><b>{nextMonth ? monthLabel(nextMonth, lang) : '—'}</b></div>
        </div>
      </div>

      <div className="section-title">{tr('bcHisaab')}</div>
      <div className="card">
        <div className="grid3">
          <div className="mini-stat"><div>{tr('members')}</div><b>{hisaab.members}</b></div>
          <div className="mini-stat green"><div>{tr('winnersSoFar')}</div><b>{hisaab.winners}</b></div>
          <div className="mini-stat teal"><div>{tr('perPerson')}</div><b>{fmt(hisaab.pot)}</b></div>
        </div>
        <div className="grid3" style={{ marginTop: 8 }}>
          <div className="mini-stat green"><div>{tr('totalDistributed')}</div><b>{fmt(hisaab.distributed)}</b></div>
          <div className="mini-stat"><div>{tr('remainingDraws')}</div><b>{hisaab.remainingDraws}</b></div>
          <div className="mini-stat amber"><div>{tr('remainingBalance')}</div><b>{fmt(hisaab.remainingBalance)}</b></div>
        </div>
      </div>

      <div className="section-title">{tr('spinWheel')}</div>
      {bc.members.length < 2 ? (
        <div className="card muted">{tr('needMembers')}</div>
      ) : (
        <div className="card wheel-card" style={{ textAlign: 'center' }}>
          <Wheel
            lang={lang}
            members={eligible}
            allCount={bc.members.length}
            onResult={recordDraw}
          />
          {nextMonth && (
            <div className="muted-text">{tr('drawForMonth')}: <b>{monthLabel(nextMonth, lang)}</b> · {tr('pot')}: <b>{fmt(bcPot(bc))}</b></div>
          )}
          {eligible.length === 0 && <div className="muted-text">{tr('noEligible')}</div>}
        </div>
      )}
      {lastDraw && lastWinner && (
        <div className="card winner-banner">
          {tr('winnerIs')}: <b>{lastWinner.name}</b> <span className="inline-ico" style={{ marginInlineEnd: 0, marginInlineStart: 4 }}><Ico kind="trophy" /></span>
          <div className="winner-sub">{monthLabel(lastDraw.month, lang)} · {tr('pot')}: {fmt(bcPot(bc))}</div>
          <div style={{ marginTop: 10 }}>
            <button className="btn ghost small" onClick={function () {
              openWa(winnerReceiptText(lang, { settings: { currency: cur, businessName: business } }, bc, lastWinner, lastDraw.month));
            }}>{tr('shareWinner')}</button>
          </div>
        </div>
      )}

      <div className="section-title">{tr('drawHistory')}</div>
      {bc.draws.length === 0 ? (
        <div className="card muted">{tr('noDraws')}</div>
      ) : (
        bc.draws.slice().reverse().map(function (dr) {
          const w = bcMonthWinner(bc, dr.month);
          return (
            <div key={dr.month + '-' + dr.winnerId} className="rowcard">
              <span className="avatar">{w ? w.name.slice(0, 1) : '?'}</span>
              <span className="row-main">
                <span className="row-name">{w ? w.name : '?'}</span>
                <span className="row-sub">{monthLabel(dr.month, lang)}</span>
              </span>
              <span className="row-amt green">{fmt(bcPot(bc))}</span>
            </div>
          );
        })
      )}

      <div className="section-title">{tr('members')}</div>
      {memberErr && <div className="err">{memberErr}</div>}
      {full ? (
        <div className="card muted">{tr('bcFull')}</div>
      ) : (
        <div className="card">
          <input className="input" value={memberName} placeholder={tr('memberName')}
            onChange={function (e) { setMemberName(e.target.value); }} />
          <input className="input" value={memberPhone} placeholder={tr('phoneOptional')} inputMode="tel"
            onChange={function (e) { setMemberPhone(e.target.value); }} />
          <button className="btn primary full" onClick={function () {
            if (!memberName.trim()) return;
            if (!bcCanAddMember(bc)) { setMemberErr(tr('bcFull')); return; }
            onUpdate(function (b) {
              b.members.push({ id: newId(), name: memberName.trim(), phone: memberPhone.trim(), joinedAt: Date.now() });
            });
            setMemberName(''); setMemberPhone('');
            onToast(tr('memberAdded'));
          }}>{tr('addMember')}</button>
        </div>
      )}
      {bc.members.length === 0 ? (
        <div className="card muted">{tr('noMembers')}</div>
      ) : (
        bc.members.map(function (m) {
          const got = bcHasReceived(bc, m.id);
          if (editId === m.id) {
            return (
              <div key={m.id} className="card">
                <input className="input" value={editName} placeholder={tr('memberName')}
                  onChange={function (e) { setEditName(e.target.value); }} />
                <input className="input" value={editPhone} placeholder={tr('phoneOptional')} inputMode="tel"
                  onChange={function (e) { setEditPhone(e.target.value); }} />
                <div className="row-actions">
                  <button className="btn primary" onClick={function () {
                    if (!editName.trim()) { setMemberErr(tr('nameRequired')); return; }
                    onUpdate(function (b) { updateBcMember(b, m.id, { name: editName, phone: editPhone }); });
                    setEditId(null); setMemberErr('');
                    onToast(tr('memberUpdated'));
                  }}>{tr('save')}</button>
                  <button className="btn ghost" onClick={function () { setEditId(null); setMemberErr(''); }}>{tr('cancel')}</button>
                </div>
              </div>
            );
          }
          return (
            <div key={m.id} className="rowcard">
              <span className="avatar">{m.name.slice(0, 1)}</span>
              <span className="row-main">
                <span className="row-name">{m.name}</span>
                <span className="row-sub">{m.phone || ''}</span>
              </span>
              <span className={'status-chip ' + (got ? 'ok' : 'wait')}>
                {got ? '✓ ' + tr('receivedBc') : tr('notYet')}
              </span>
              <span className="member-actions">
                <button className="btn ghost small" onClick={function () {
                  setEditId(m.id); setEditName(m.name); setEditPhone(m.phone || ''); setMemberErr('');
                }}>{tr('edit')}</button>
                <button className="btn danger-ghost small" onClick={function () {
                  if (!bcCanDeleteMember(bc, m.id)) { setMemberErr(tr('deleteBlocked')); return; }
                  if (window.confirm(tr('deleteMember') + '\n' + tr('deleteMemberWarn'))) {
                    onUpdate(function (b) { deleteBcMember(b, m.id); });
                    setMemberErr('');
                    onToast(tr('memberDeleted'));
                  }
                }}>{tr('delete')}</button>
              </span>
            </div>
          );
        })
      )}

      <div className="section-title">{tr('monthlyRecord')}</div>
      <div className="filter-row">
        {months.map(function (m) {
          return (
            <button key={m} className={shownMonth === m ? 'chip active' : 'chip'}
              onClick={function () { setRecMonth(m); }}>
              {monthLabel(m, lang)}
            </button>
          );
        })}
      </div>
      <div className="card">
        <div className="month-strip">
          <b>{monthLabel(shownMonth, lang)}</b>
          <span>{tr('winner')}: <b>{shownWinner ? shownWinner.name : '—'}</b></span>
          <span>{tr('pot')}: <b>{fmt(bcPot(bc))}</b></span>
          <span>{tr('paidCount')}: <b>{bcPaidCount(bc, shownMonth)} / {bc.members.length}</b></span>
        </div>
        <div className="section-title" style={{ marginTop: 12 }}>{tr('paymentsFor')} — {monthLabel(shownMonth, lang)}</div>
        {bc.members.map(function (m) {
          const paid = bcIsPaid(bc, shownMonth, m.id);
          return (
            <div key={m.id} className="rowcard">
              <span className="row-main"><span className="row-name">{m.name}</span></span>
              <button className={paid ? 'btn primary' : 'btn ghost'} onClick={function () {
                onUpdate(function (b) {
                  if (paid) {
                    b.payments = b.payments.filter(function (p) { return !(p.month === shownMonth && p.memberId === m.id); });
                  } else {
                    b.payments.push({ month: shownMonth, memberId: m.id, paidAt: Date.now() });
                  }
                });
              }}>
                {paid ? '✓ ' + tr('paid') : tr('unpaid')}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- COMMITTEE PICKER (shared by Members / Draw / History) ----------

function CommitteePicker({ lang, state, bc, onPickBc, onGoBc }) {
  const tr = function (k) { return t(lang, k); };
  const list = state.committees || [];
  if (list.length === 0) return null;
  return (
    <div>
      <div className="section-title">{tr('selectCommittee')}</div>
      <div className="filter-row">
        {list.map(function (b) {
          return (
            <button key={b.id} className={bc && bc.id === b.id ? 'chip active' : 'chip'}
              onClick={function () { onPickBc(b.id); }}>
              {b.name}
            </button>
          );
        })}
        <button className="chip" onClick={onGoBc}>+ {tr('manageBc')}</button>
      </div>
    </div>
  );
}

function NoCommittee({ lang, onGoBc }) {
  const tr = function (k) { return t(lang, k); };
  return (
    <div className="card muted">
      {tr('noCommittee')}{' '}
      <button className="linkbtn" style={{ marginTop: 0 }} onClick={onGoBc}>{tr('newBc')}</button>
    </div>
  );
}

// ---------- MEMBERS TAB ----------

function MembersTab({ lang, state, bc, onPickBc, onUpdate, onGoBc, onToast }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [memberErr, setMemberErr] = useState('');
  const [receiptFor, setReceiptFor] = useState(null);
  if (!bc) {
    return (
      <div>
        <div className="card muted">{tr('membersTabSub')}</div>
        <NoCommittee lang={lang} onGoBc={onGoBc} />
      </div>
    );
  }
  const curMonth = bcCurrentMonth(bc);
  function togglePayment(m) {
    const paid = bcIsPaid(bc, curMonth, m.id);
    onUpdate(function (b) {
      if (paid) {
        b.payments = b.payments.filter(function (p) { return !(p.month === curMonth && p.memberId === m.id); });
      } else {
        b.payments.push({ month: curMonth, memberId: m.id, paidAt: Date.now() });
      }
    });
    if (!paid) onToast(tr('paid'));
  }
  return (
    <div>
      <div className="card muted">{tr('membersTabSub')}</div>
      <CommitteePicker lang={lang} state={state} bc={bc} onPickBc={onPickBc} onGoBc={onGoBc} />
      <div className="section-title">{bc.name} — {tr('members')}: {bc.members.length} / {bcDuration(bc)}</div>
      {memberErr && <div className="err">{memberErr}</div>}
      {bc.members.length === 0 ? (
        <div className="card muted">{tr('noMembers')}</div>
      ) : (
        bc.members.map(function (m) {
          const paid = bcIsPaid(bc, curMonth, m.id);
          const wonMonth = bcWinMonth(bc, m.id);
          if (editId === m.id) {
            return (
              <div key={m.id} className="card">
                <input className="input" value={editName} placeholder={tr('memberName')}
                  onChange={function (e) { setEditName(e.target.value); }} />
                <input className="input" value={editPhone} placeholder={tr('phoneOptional')} inputMode="tel"
                  onChange={function (e) { setEditPhone(e.target.value); }} />
                <div className="row-actions">
                  <button className="btn primary" onClick={function () {
                    if (!editName.trim()) { setMemberErr(tr('nameRequired')); return; }
                    onUpdate(function (b) { updateBcMember(b, m.id, { name: editName, phone: editPhone }); });
                    setEditId(null); setMemberErr('');
                    onToast(tr('memberUpdated'));
                  }}>{tr('save')}</button>
                  <button className="btn ghost" onClick={function () { setEditId(null); setMemberErr(''); }}>{tr('cancel')}</button>
                </div>
              </div>
            );
          }
          return (
            <div key={m.id} className="card member-card">
              <div className="member-top">
                <span className="avatar">{m.name.slice(0, 1)}</span>
                <div className="member-id">
                  <div className="row-name">{m.name}</div>
                  <div className="row-sub">{m.phone || ''}</div>
                </div>
              </div>
              <div className="badge-row">
                <button className={'badge-btn ' + (paid ? 'paid' : 'unpaid')} onClick={function () { togglePayment(m); }}>
                  {tr('installment')} · {monthLabel(curMonth, lang)}: {paid ? '✓ ' + tr('paid') : tr('unpaid')}
                </button>
                <span className={'status-chip ' + (wonMonth ? 'ok' : 'wait')}>
                  {tr('bcStatus')}: {wonMonth ? tr('bcReceived') + ' (' + monthLabel(wonMonth, lang) + ')' : tr('bcPending')}
                </span>
              </div>
              <div className="row-actions">
                {m.phone ? <a className="btn ghost small" href={'tel:' + m.phone}><Ico kind="phone" /> {tr('call')}</a> : null}
                <button className="btn primary small" onClick={function () { openWa(installmentReminderText(lang, state, bc, m, curMonth)); }}>
                  {tr('remind')}
                </button>
                {paid ? (
                  <button className="btn ghost small" onClick={function () { openWa(paymentReceiptText(lang, state, bc, m, curMonth)); }}>
                    {tr('shareReceipt')}
                  </button>
                ) : null}
                {paid ? (
                  <button className="btn ghost small" onClick={function () { setReceiptFor(m); }}>
                    <Ico kind="receipt" /> {tr('viewReceipt')}
                  </button>
                ) : null}
                <button className="btn ghost small" onClick={function () {
                  setEditId(m.id); setEditName(m.name); setEditPhone(m.phone || ''); setMemberErr('');
                }}>{tr('edit')}</button>
                <button className="btn danger-ghost small" onClick={function () {
                  if (!bcCanDeleteMember(bc, m.id)) { setMemberErr(tr('deleteBlocked')); return; }
                  if (window.confirm(tr('deleteMember') + '\n' + tr('deleteMemberWarn'))) {
                    onUpdate(function (b) { deleteBcMember(b, m.id); });
                    setMemberErr('');
                    onToast(tr('memberDeleted'));
                  }
                }}>{tr('delete')}</button>
              </div>
            </div>
          );
        })
      )}
      {receiptFor && (
        <ReceiptModal lang={lang} state={state} bc={bc} member={receiptFor} month={curMonth} kind="payment" onClose={function () { setReceiptFor(null); }} />
      )}
    </div>
  );
}

// ---------- WINNER POPUP (confetti + fanfare + WhatsApp winner card) ----------

function WinnerPopup({ lang, state, bc, winner, month, onClose }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const [showReceipt, setShowReceipt] = useState(false);
  useEffect(function () { fireConfetti(); playFanfare(); }, []);
  if (showReceipt) {
    return (
      <ReceiptModal lang={lang} state={state} bc={bc} member={winner} month={month} kind="winner" onClose={function () { setShowReceipt(false); }} />
    );
  }
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={function (e) { e.stopPropagation(); }}>
        <div className="winner-emoji"><Ico kind="trophy" /></div>
        <h2 className="modal-title">{tr('winnerCongrats')}</h2>
        <div className="winner-name">{winner.name}</div>
        <div className="muted-text">{bc.name} · {monthLabel(month, lang)}</div>
        <div className="winner-amount">{fmt(bcPot(bc))}</div>
        <div className="muted-text">{tr('amountReceived')}</div>
        <button className="btn primary full" onClick={function () { openWa(winnerReceiptText(lang, state, bc, winner, month)); }}>
          {tr('shareWinner')}
        </button>
        <button className="btn ghost full" onClick={function () { setShowReceipt(true); }}>
          <Ico kind="receipt" /> {tr('viewReceipt')}
        </button>
        <button className="btn ghost full" onClick={onClose}>{tr('close')}</button>
      </div>
    </div>
  );
}

// ---------- PRINTABLE RECEIPT MODAL ----------
// Ahmed's exact receipt design (Part 1 HTML): emerald #0D5C46 card on a
// #F4F7F6 modal, 300px, 16px radius, green amount on white, Print +
// WhatsApp Share + Close buttons. In-app modal (React state) — the Android
// WebView wrapper has no popup windows, so window.open is never used here.
// Print calls window.print() (works on the live website in a browser;
// harmless no-op in the wrapper). WhatsApp uses window.location.href to
// wa.me (the wrapper intercepts it and opens WhatsApp) with Ahmed's exact
// message format from Part 2.

function ReceiptModal({ lang, state, bc, member, month, kind, onClose }) {
  const tr = function (k) { return t(lang, k); };
  const receipt = buildReceiptData(state, bc, member, month, kind);
  const isWinner = receipt.kind === 'winner';
  function shareWhatsApp() {
    const text = encodeURIComponent(receiptWhatsAppText(receipt));
    window.location.href = 'https://wa.me/?text=' + text;
  }
  return (
    <div className="receipt-overlay" onClick={onClose} style={{ display: 'flex', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', zIndex: 1000, justifyContent: 'center', alignItems: 'center', padding: 20, boxSizing: 'border-box' }}>
      <div style={{ background: '#F4F7F6', padding: 20, borderRadius: 16, width: 300, maxWidth: '100%', textAlign: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.2)', boxSizing: 'border-box' }} onClick={function (e) { e.stopPropagation(); }}>
        <div className="receipt-print-card" style={{ background: '#0D5C46', color: 'white', padding: 20, borderRadius: 12, marginBottom: 15 }}>
          <h3 style={{ margin: '0 0 10px 0' }}>Hisab Khata</h3>
          <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>{isWinner ? tr('bcReceived') : tr('receiptPayment')}</p>
          <hr style={{ border: '0.5px solid rgba(255,255,255,0.3)', margin: '15px 0' }} />
          <p style={{ margin: '5px 0' }}><strong>{tr('memberName')}: {receipt.memberName}</strong></p>
          <p style={{ margin: '5px 0', fontSize: 12 }}>{tr('committeeName')}: {receipt.committeeName}</p>
          <p style={{ margin: '5px 0', fontSize: 12 }}>{tr('receiptMonth')}: {monthLabel(receipt.month, lang)}</p>
          <p style={{ margin: '5px 0', fontSize: 12 }}>{tr('date')}: {fmtDate(receipt.date)}</p>
          <div style={{ fontSize: 28, fontWeight: 'bold', color: '#10B981', margin: '15px 0', background: 'white', padding: 10, borderRadius: 8 }}>{receipt.amountText}</div>
          <p style={{ margin: 0, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>{tr('receiptStatus')}: {isWinner ? tr('bcReceived') : tr('paidSuccessfully')}</p>
          <p style={{ margin: '8px 0 0 0', fontSize: 12 }}>{tr('remainingBalance')}: {receipt.remainingBalanceText}</p>
        </div>
        <div className="receipt-actions">
          <button type="button" onClick={function () { window.print(); }} style={{ width: '100%', padding: 10, background: '#10B981', color: 'white', border: 'none', borderRadius: 8, fontWeight: 'bold', marginBottom: 10, cursor: 'pointer' }}>{tr('printSavePdf')}</button>
          <button type="button" onClick={shareWhatsApp} style={{ width: '100%', padding: 10, background: '#25D366', color: 'white', border: 'none', borderRadius: 8, fontWeight: 'bold', marginBottom: 10, cursor: 'pointer' }}>{tr('whatsappShare')}</button>
          <button type="button" onClick={onClose} style={{ width: '100%', padding: 8, background: 'none', color: '#666', border: 'none', cursor: 'pointer' }}>{tr('close')}</button>
        </div>
      </div>
    </div>
  );
}

// ---------- LUCKY DRAW TAB ----------

function DrawTab({ lang, state, bc, onPickBc, onUpdate, onGoBc, onToast }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const [popup, setPopup] = useState(null);
  if (!bc) {
    return (
      <div>
        <div className="card muted">{tr('drawTabSub')}</div>
        <NoCommittee lang={lang} onGoBc={onGoBc} />
      </div>
    );
  }
  const nextMonth = bcNextDrawMonth(bc);
  const eligible = bcEligible(bc);
  // Persistent winner: derived from bc.draws, never from local state.
  const lastDraw = bcLastDraw(bc);
  const lastWinner = lastDraw ? bcMonthWinner(bc, lastDraw.month) : null;
  function recordDraw(w) {
    if (!nextMonth) return;
    onUpdate(function (b) {
      b.draws.push({ month: nextMonth, winnerId: w.id, cycle: bcCycle(b), drawnAt: Date.now() });
    });
    setPopup({ winner: w, month: nextMonth });
    onToast(tr('drawSaved'));
  }
  return (
    <div>
      <div className="card muted">{tr('drawTabSub')}</div>
      <CommitteePicker lang={lang} state={state} bc={bc} onPickBc={onPickBc} onGoBc={onGoBc} />
      <div className="card ledger-head">
        <div className="row-name big">{bc.name}</div>
        <div className="row-sub">
          {monthLabel(bc.startMonth, lang)} · {tr('durationLabel')}: {bcDuration(bc)} {tr('monthsUnit')}
        </div>
        <div className="grid3">
          <div className="mini-stat"><div>{tr('members')}</div><b>{bc.members.length} / {bcDuration(bc)}</b></div>
          <div className="mini-stat teal"><div>{tr('pot')}</div><b>{fmt(bcPot(bc))}</b></div>
          <div className="mini-stat green"><div>{tr('receivedBc')}</div><b>{bcWinners(bc).length}</b></div>
        </div>
      </div>
      {lastDraw && lastWinner && (
        <div className="card winner-banner">
          {tr('winnerIs')}: <b>{lastWinner.name}</b> <span className="inline-ico" style={{ marginInlineEnd: 0, marginInlineStart: 4 }}><Ico kind="trophy" /></span>
          <div className="winner-sub">{monthLabel(lastDraw.month, lang)} · {tr('pot')}: {fmt(bcPot(bc))}</div>
          <div style={{ marginTop: 10 }}>
            <button className="btn ghost small" onClick={function () {
              openWa(winnerReceiptText(lang, state, bc, lastWinner, lastDraw.month));
            }}>{tr('shareWinner')}</button>
          </div>
        </div>
      )}
      <div className="section-title">{tr('spinWheel')}</div>
      {bc.members.length < 2 ? (
        <div className="card muted">{tr('needMembers')}</div>
      ) : (
        <div className="card wheel-card" style={{ textAlign: 'center' }}>
          <Wheel
            lang={lang}
            members={eligible}
            allCount={bc.members.length}
            onResult={recordDraw}
          />
          {nextMonth && (
            <div className="muted-text">{tr('drawForMonth')}: <b>{monthLabel(nextMonth, lang)}</b> · {tr('pot')}: <b>{fmt(bcPot(bc))}</b></div>
          )}
          {eligible.length === 0 && <div className="muted-text">{tr('noEligible')}</div>}
        </div>
      )}
      {popup && (
        <WinnerPopup
          lang={lang}
          state={state}
          bc={bc}
          winner={popup.winner}
          month={popup.month}
          onClose={function () { setPopup(null); }}
        />
      )}
    </div>
  );
}

// ---------- HISTORY TAB ----------

function HistoryTab({ lang, state, bc, onPickBc, onGoBc }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  if (!bc) {
    return (
      <div>
        <div className="card muted">{tr('historyTabSub')}</div>
        <NoCommittee lang={lang} onGoBc={onGoBc} />
      </div>
    );
  }
  const sheet = bcBalanceSheet(bc);
  const hisaab = bcHisaab(bc);
  const months = bcMonths(bc);
  return (
    <div>
      <div className="card muted">{tr('historyTabSub')}</div>
      <CommitteePicker lang={lang} state={state} bc={bc} onPickBc={onPickBc} onGoBc={onGoBc} />
      <div className="section-title">{bc.name} — {tr('balanceSheet')}</div>
      <div className="card">
        <div className="grid3">
          <div className="mini-stat green"><div>{tr('totalCollected')}</div><b>{fmt(sheet.collected)}</b></div>
          <div className="mini-stat"><div>{tr('totalDistributed')}</div><b>{fmt(sheet.distributed)}</b></div>
          <div className="mini-stat teal"><div>{tr('cashInHand')}</div><b>{fmt(sheet.balance)}</b></div>
        </div>
        <div className="row-sub" style={{ marginTop: 8 }}>
          {tr('monthsDone')}: {bc.draws.length} · {tr('remainingDraws')}: {hisaab.remainingDraws} · {tr('remainingBalance')}: {fmt(hisaab.remainingBalance)}
        </div>
      </div>
      <div className="section-title">{tr('monthlyRecord')}</div>
      {months.map(function (m) {
        const w = bcMonthWinner(bc, m);
        const paid = bcPaidCount(bc, m);
        return (
          <div key={m} className="rowcard">
            <span className="avatar">{w ? w.name.slice(0, 1) : '–'}</span>
            <span className="row-main">
              <span className="row-name">{monthLabel(m, lang)}</span>
              <span className="row-sub">
                {tr('winner')}: {w ? w.name : '—'} · {tr('pot')}: {fmt(bcPot(bc))} · {tr('paidCount')}: {paid} / {bc.members.length}
              </span>
            </span>
            <span className="row-amt green">{fmt(paid * num(bc.monthlyAmount))}</span>
          </div>
        );
      })}
    </div>
  );
}

// Visual spin wheel. Only ELIGIBLE members (no BC yet in this cycle) are on
// the wheel, so the draw is fair by construction. Picks with crypto-random
// when available, spins 5 full turns and lands the winner at the top.

function Wheel({ lang, members, allCount, onResult }) {
  const tr = function (k) { return t(lang, k); };
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const timerRef = useRef(null);
  const n = members.length;
  const seg = n > 0 ? 360 / n : 360;

  useEffect(function () {
    return function () { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  function randomIndex() {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  function spin() {
    if (spinning || n < 2) return;
    const idx = randomIndex();
    const winner = members[idx];
    const center = idx * seg + seg / 2;
    const current = ((rotation % 360) + 360) % 360;
    const delta = ((360 - center - current) % 360 + 360) % 360;
    const target = rotation + 5 * 360 + delta;
    setSpinning(true);
    setRotation(target);
    timerRef.current = setTimeout(function () {
      setSpinning(false);
      onResult(winner);
    }, 4200);
  }

  const gradient = n > 0
    ? 'conic-gradient(' + members.map(function (m, i) {
        const a0 = i * seg;
        const a1 = (i + 1) * seg;
        const col = i % 2 === 0 ? '#0D5C46' : '#10B981';
        return col + ' ' + a0 + 'deg ' + a1 + 'deg';
      }).join(', ') + ')'
    : '#0F766E';

  return (
    <div>
      <div className="wheel-wrap">
        <div className="wheel-pointer">▼</div>
        <div
          className="wheel"
          style={{
            background: gradient,
            transform: 'rotate(' + rotation + 'deg)',
            transition: spinning ? 'transform 4s cubic-bezier(0.15, 0.9, 0.1, 1)' : 'none',
          }}
        >
          {members.map(function (m, i) {
            const a = i * seg + seg / 2;
            const label = m.name.length > 8 ? m.name.slice(0, 7) + '…' : m.name;
            return (
              <span
                key={m.id}
                className="wheel-label"
                style={{
                  transform: 'rotate(' + a + 'deg) translateY(-108px)',
                  fontSize: n > 12 ? 10 : 12,
                }}
              >{label}</span>
            );
          })}
          <span className="wheel-hub">{lang === 'en' ? 'Draw' : 'BC'}</span>
        </div>
      </div>
      <div className="muted-text">
        {tr('members')}: {n} / {allCount} · {tr('spinWheel')}
      </div>
      <button className="btn primary full" disabled={spinning || n < 2} onClick={spin}>
        {spinning ? tr('spinning') : (<span><Ico kind="rotate" /> {tr('spin')}</span>)}
      </button>
    </div>
  );
}



// ---------- LEGAL TAB BAR (Softonic requirement, 2026-12-08) ----------
// A proper professional tab bar — clearly visible on the landing page:
// Privacy Policy, Terms of Service and support contact. Links open in a
// new tab so a store reviewer can reach the public pages directly.
// On the welcome (landing) screen the bar is pinned to the bottom of the
// viewport (fixed) so it is visible on the first screen without scrolling.
function LegalFooter({ fixed }) {
  return (
    <footer className={'legal-footer' + (fixed ? ' legal-footer-fixed' : '')}>
      <div className="legal-footer-title">Legal &amp; Support</div>
      <div className="legal-footer-links">
        <a className="legal-tab" href="privacy.html" target="_blank" rel="noreferrer">Privacy Policy</a>
        <a className="legal-tab" href="terms.html" target="_blank" rel="noreferrer">Terms of Service</a>
        <a className="legal-tab" href={'mailto:' + SUPPORT_EMAIL}>Contact: {SUPPORT_EMAIL}</a>
      </div>
      <div className="legal-footer-note">Hisab Khata by Silkyline Studio</div>
    </footer>
  );
}

function PrivacyView({ lang, onClose }) {
  const tr = function (k) { return t(lang, k); };
  return (
    <div className="card">
      <button className="btn ghost" onClick={onClose}>← {tr('back')}</button>
      <h2>{tr('privacyPolicy')}</h2>
      {lang === 'ur' ? (
        <div className="privacy-text">
          <p><b>حساب کھاتہ — پرائیویسی پالیسی</b></p>
          <p>آخری اپ ڈیٹ: 4 دسمبر 2026</p>
          <p>یہ ایپ آپ کا کوئی ڈیٹا جمع نہیں کرتی۔ آپ کے گاہک، انٹریاں، کیش بک، کمیٹی اور سیٹنگ صرف آپ کے فون میں محفوظ ہوتی ہیں (localStorage)۔ کوئی سرور نہیں، کوئی اکاؤنٹ نہیں، کوئی اشتہار نہیں، کوئی ٹریکنگ نہیں۔</p>
          <p>واٹس ایپ شیئر: جب آپ "واٹس ایپ پر بھیجیں" دباتے ہیں تو صرف آپ کا لکھا ہوا حساب واٹس ایپ کو بھیجا جاتا ہے — آپ خود واٹس ایپ میں رابطہ منتخب کرتے ہیں۔ ایپ آپ کے رابطوں تک رسائی نہیں مانگتی۔</p>
          <p>بیک اپ: بیک اپ فائل صرف آپ کے فون میں بنتی ہے اور آپ خود اسے محفوظ کرتے ہیں۔</p>
          <p>ایپ لاک پن: پن صرف آپ کے فون میں ہیش کی صورت میں محفوظ ہوتا ہے — ہمیں آپ کا پن معلوم نہیں ہوتا۔ پن بھول جانے پر ڈیٹا مٹانا ہی واحد راستہ ہے۔</p>
          <p>رابطہ: silkylineai@gmail.com</p>
        </div>
      ) : (
        <div className="privacy-text">
          <p><b>Hisab Khata — Privacy Policy</b></p>
          <p>Last updated: December 4, 2026</p>
          <p>This app collects no data. Your customers, entries, cashbook, committee data and settings are stored only on your phone (localStorage). No server, no account, no ads, no tracking.</p>
          <p>WhatsApp share: when you tap "Share on WhatsApp", only the text you wrote is passed to WhatsApp — you choose the contact in WhatsApp yourself. The app never asks for access to your contacts.</p>
          <p>Backup: the backup file is created only on your phone and you save it yourself.</p>
          <p>App lock PIN: the PIN is stored on your phone only, as a hash — we never know your PIN. If you forget it, erasing the data is the only way back in.</p>
          <p>Contact: silkylineai@gmail.com</p>
        </div>
      )}
      <div className="legal-footer-links privacy-links">
        <a href="terms.html" target="_blank" rel="noreferrer">Terms of Service</a>
        <span className="legal-sep">·</span>
        <a href="privacy.html" target="_blank" rel="noreferrer">Privacy Policy</a>
        <span className="legal-sep">·</span>
        <a href={'mailto:' + SUPPORT_EMAIL}>Contact: {SUPPORT_EMAIL}</a>
      </div>
    </div>
  );
}

// ---------- VISITING CARD ----------
// ---------- PART C (v3.0.0): new screens + App shell ----------
// Welcome, Dashboard, Profile, Visiting Cards, Hub drawer, App.

// ---------- FIRST-LAUNCH WELCOME ----------
function WelcomeView({ lang, signingIn, onGoogle, onLocal, onLang, onSetPin }) {
  const tr = function (k) { return t(lang, k); };
  const [name, setName] = useState('');
  const [shop, setShop] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [pinDone, setPinDone] = useState(false);
  return (
    <div className="welcome-wrap">
      <div className="welcome-card">
        <div className="lang-toggle wide" role="group" aria-label={tr('language')}>
          <button className={lang === 'ur' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('ur'); }} aria-label="Urdu">اردو</button>
          <button className={lang === 'ro' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('ro'); }} aria-label="Roman Urdu">Roman</button>
          <button className={lang === 'en' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('en'); }} aria-label="English">EN</button>
        </div>
        <div className="logo big">H</div>
        <h2>{lang === 'ur' ? tr('appName') : APP_NAME}</h2>
        <p className="welcome-title">{tr('welcomeTitle')}</p>
        <p className="muted-text">{tr('welcomeSub')}</p>
        <button className="btn google-btn" onClick={onGoogle} disabled={signingIn}>
          <span className="inline-ico"><Ico kind="googleG" /></span>
          {signingIn ? tr('signingIn') : tr('continueGoogle')}
          <span className="rec-badge">{tr('recommended')}</span>
        </button>
        <div className="or-divider"><span>{tr('orDivider')}</span></div>
        <div className="form-card">
          <div className="section-title">{tr('createLocalProfile')}</div>
          <p className="muted-text small-text">{tr('localProfileSub')}</p>
          <label className="lbl">{tr('yourName')}</label>
          <input className="input" value={name} placeholder={tr('yourNamePlaceholder')}
            onChange={function (e) { setName(e.target.value); }} />
          <label className="lbl">{tr('shopName')}</label>
          <input className="input" value={shop} placeholder={tr('shopNamePlaceholder')}
            onChange={function (e) { setShop(e.target.value); }} />
          <button className="btn primary full" onClick={function () { onLocal(name, shop); }}>
            {tr('startNow')}
          </button>
          <button className="btn ghost full" onClick={function () { onLocal('', ''); }}>
            {tr('skipStart')}
          </button>
        </div>
        <button className="btn ghost full" onClick={function () { setPinOpen(!pinOpen); setPinErr(''); }}>
          🔒 {pinDone ? tr('changePin') : tr('setPin')}
        </button>
        {pinOpen && (
          <div className="form-card">
            <div className="section-title">{tr('appLock')}</div>
            <p className="muted-text small-text">{tr('appLockSub')}</p>
            <label className="lbl">{tr('enterPin')}</label>
            <input className="input" type="password" inputMode="numeric" maxLength={4} value={pin1}
              placeholder={tr('setPinPlaceholder')}
              onChange={function (e) { setPin1(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); setPinErr(''); }} />
            <label className="lbl">{tr('confirmPin')}</label>
            <input className="input" type="password" inputMode="numeric" maxLength={4} value={pin2}
              placeholder={tr('setPinPlaceholder')}
              onChange={function (e) { setPin2(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); setPinErr(''); }} />
            {pinErr && <div className="err">{pinErr}</div>}
            <div className="row-actions">
              <button className="btn primary" onClick={function () {
                if (pin1.length !== 4 || pin2.length !== 4) { setPinErr(tr('pinLength')); return; }
                if (pin1 !== pin2) { setPinErr(tr('pinMismatch')); return; }
                onSetPin(pin1);
                setPin1(''); setPin2(''); setPinOpen(false); setPinDone(true);
              }}>
                {tr('setPin')}
              </button>
              <button className="btn ghost" onClick={function () { setPinOpen(false); setPin1(''); setPin2(''); setPinErr(''); }}>
                {tr('cancel')}
              </button>
            </div>
          </div>
        )}
        <p className="muted-text small-text">{tr('offlineMode')}</p>
      </div>
    </div>
  );
}

// ---------- NEW DASHBOARD (Khata tab) ----------
function Dashboard({ lang, state, bc, onOpenCustomer, onGoTab }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const totals = dashboardTotals(state);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('date');
  const [sortOpen, setSortOpen] = useState(false);

  const rows = (state.customers || []).map(function (c) {
    const bal = customerTotals(state.entries, c.id).balance;
    let last = 0;
    for (const e of state.entries || []) {
      if (e.customerId !== c.id) continue;
      const d = e.date ? Date.parse(e.date) : 0;
      if (d > last) last = d;
    }
    return { customer: c, balance: bal, last: last };
  });
  const q = query.trim().toLowerCase();
  let shown = rows.filter(function (r) {
    if (q && r.customer.name.toLowerCase().indexOf(q) < 0
      && (r.customer.phone || '').indexOf(q) < 0) return false;
    if (filter === 'lene') return r.balance > 0;
    if (filter === 'dene') return r.balance < 0;
    return true;
  });
  shown = shown.slice().sort(function (a, b) {
    if (sort === 'name') return a.customer.name.localeCompare(b.customer.name);
    if (sort === 'balance') return b.balance - a.balance;
    return b.last - a.last;
  });

  function balText(r) {
    if (r.balance > 0) return { text: '- ' + fmtMoney(r.balance, cur), cls: 'neg' };
    if (r.balance < 0) return { text: '+ ' + fmtMoney(-r.balance, cur), cls: 'pos' };
    return { text: tr('settled'), cls: 'zero' };
  }

  return (
    <div className="dash">
      <div className="sum-grid">
        <div className="sum-card rose">
          <div className="sum-badge red"><Ico kind="trendDown" /></div>
          <div className="sum-amt red-text">{fmtMoney(totals.totalUdhaar, cur)}</div>
          <div className="sum-label">{tr('leneHain')}</div>
          <div className="sum-sub">{tr('totalUdhaarSub')}</div>
        </div>
        <div className="sum-card mint">
          <div className="sum-badge green"><Ico kind="trendUp" /></div>
          <div className="sum-amt green-text">{fmtMoney(totals.totalDena, cur)}</div>
          <div className="sum-label">{tr('deneHain')}</div>
          <div className="sum-sub">{tr('totalDenaSub')}</div>
        </div>
      </div>

      <div className="bc-strip" onClick={function () { onGoTab('bc'); }}>
        {bc ? (
          <>
            <span className="bc-strip-ico"><Ico kind="layers" /></span>
            <span className="bc-strip-main">
              <span className="bc-strip-name">{bc.name}</span>
              <span className="bc-strip-sub">
                {tr('activeBc')} · {fmtMoney(bcPot(bc), cur)} · {bc.members.length}/{bcDuration(bc)} {tr('members')}
              </span>
            </span>
            <span className="bc-strip-arrow"><Ico kind="chevronRight" /></span>
          </>
        ) : (
          <>
            <span className="bc-strip-ico"><Ico kind="plus" /></span>
            <span className="bc-strip-main">
              <span className="bc-strip-name">{tr('newBc')}</span>
              <span className="bc-strip-sub">{tr('bcSub')}</span>
            </span>
            <span className="bc-strip-arrow"><Ico kind="chevronRight" /></span>
          </>
        )}
      </div>

      <div className="cust-head">
        <div className="section-title">{tr('yourCustomers')} · {rows.length}</div>
      </div>
      <div className="search-row">
        <div className="search-box">
          <span className="inline-ico"><Ico kind="search" /></span>
          <input value={query} placeholder={tr('searchCustomer')}
            onChange={function (e) { setQuery(e.target.value); }} />
        </div>
        <button className="icon-btn" title={tr('exportPdf')}
          onClick={function () {
            document.body.classList.add('printing-list');
            window.print();
            setTimeout(function () { document.body.classList.remove('printing-list'); }, 800);
          }}>
          <Ico kind="printer" />
        </button>
        <button className="icon-btn" title={tr('sortBy')}
          onClick={function () { setSortOpen(!sortOpen); }}>
          <Ico kind="sliders" />
        </button>
      </div>
      {sortOpen && (
        <div className="sort-menu">
          {['name', 'date', 'balance'].map(function (s) {
            return (
              <button key={s} className={sort === s ? 'sort-item active' : 'sort-item'}
                onClick={function () { setSort(s); setSortOpen(false); }}>
                {tr('sort' + s.charAt(0).toUpperCase() + s.slice(1))}
              </button>
            );
          })}
        </div>
      )}
      <div className="filter-pills">
        <button className={filter === 'all' ? 'pill active' : 'pill'}
          onClick={function () { setFilter('all'); }}>{tr('filterAll')}</button>
        <button className={filter === 'lene' ? 'pill active' : 'pill'}
          onClick={function () { setFilter('lene'); }}>{tr('filterLene')}</button>
        <button className={filter === 'dene' ? 'pill active' : 'pill'}
          onClick={function () { setFilter('dene'); }}>{tr('filterDene')}</button>
      </div>

      {shown.length === 0 ? (
        <div className="card muted">{rows.length === 0 ? tr('noCustomers') : tr('noMatch')}</div>
      ) : (
        shown.map(function (r) {
          const b = balText(r);
          return (
            <div key={r.customer.id} className="cust-row"
              onClick={function () { onOpenCustomer(r.customer.id); }}>
              <span className="avatar sq">{initialsOf(r.customer.name)}</span>
              <span className="cust-main">
                <span className="row-name">{r.customer.name}</span>
                <span className="row-sub">
                  {r.last ? tr('lastTransacted') + ': ' + fmtDate(new Date(r.last).toISOString().slice(0, 10)) : tr('noEntriesYet')}
                </span>
              </span>
              <span className={'cust-bal ' + b.cls}>{b.text}</span>
            </div>
          );
        })
      )}
    </div>
  );
}

// ---------- ADD CUSTOMER MODAL ----------
function AddCustomerModal({ lang, onSave, onClose }) {
  const tr = function (k) { return t(lang, k); };
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={function (e) { e.stopPropagation(); }}>
        <div className="modal-title">{tr('addCustomer')}</div>
        {err && <div className="err">{err}</div>}
        <label className="lbl">{tr('name')}</label>
        <input className="input" value={name} placeholder={tr('namePlaceholder')}
          onChange={function (e) { setName(e.target.value); }} />
        <label className="lbl">{tr('phone')}</label>
        <input className="input" value={phone} placeholder={tr('phoneOptional')} inputMode="tel"
          onChange={function (e) { setPhone(e.target.value); }} />
        <div className="row-actions">
          <button className="btn primary" onClick={function () {
            if (!name.trim()) { setErr(tr('nameRequired')); return; }
            onSave(name.trim(), phone.trim());
          }}>{tr('save')}</button>
          <button className="btn ghost" onClick={onClose}>{tr('cancel')}</button>
        </div>
      </div>
    </div>
  );
}

// ---------- NEW BUSINESS MODAL ----------
function NewBusinessModal({ lang, onSave, onClose }) {
  const tr = function (k) { return t(lang, k); };
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={function (e) { e.stopPropagation(); }}>
        <div className="modal-title">{tr('newBusinessTitle')}</div>
        {err && <div className="err">{err}</div>}
        <label className="lbl">{tr('businessName')}</label>
        <input className="input" value={name} placeholder={tr('businessNamePlaceholder')}
          onChange={function (e) { setName(e.target.value); }} />
        <div className="row-actions">
          <button className="btn primary" onClick={function () {
            if (!name.trim()) { setErr(tr('nameRequired')); return; }
            onSave(name.trim());
          }}>{tr('save')}</button>
          <button className="btn ghost" onClick={onClose}>{tr('cancel')}</button>
        </div>
      </div>
    </div>
  );
}

// ---------- EDIT PROFILE MODAL (user + business, one form) ----------
function EditProfileModal({ lang, state, onSave, onClose }) {
  const tr = function (k) { return t(lang, k); };
  const u = (state.settings && state.settings.user) || {};
  const b = activeBusiness(state) || {};
  const [userName, setUserName] = useState(u.userName || '');
  const [name, setName] = useState(b.name || '');
  const [owner, setOwner] = useState(b.owner || '');
  const [phone, setPhone] = useState(b.phone || '');
  const [address, setAddress] = useState(b.address || '');
  const [type, setType] = useState(b.type || 'typeGeneralStore');
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={function (e) { e.stopPropagation(); }}>
        <div className="modal-title">{tr('editProfile')}</div>
        <label className="lbl">{tr('yourName')}</label>
        <input className="input" value={userName} placeholder={tr('yourNamePlaceholder')}
          onChange={function (e) { setUserName(e.target.value); }} />
        <label className="lbl">{tr('businessName')}</label>
        <input className="input" value={name} placeholder={tr('businessNamePlaceholder')}
          onChange={function (e) { setName(e.target.value); }} />
        <label className="lbl">{tr('ownerName')}</label>
        <input className="input" value={owner} placeholder={tr('ownerNamePlaceholder')}
          onChange={function (e) { setOwner(e.target.value); }} />
        <label className="lbl">{tr('phone')}</label>
        <input className="input" value={phone} placeholder={tr('phoneOptional')} inputMode="tel"
          onChange={function (e) { setPhone(e.target.value); }} />
        <label className="lbl">{tr('businessAddress')}</label>
        <input className="input" value={address} placeholder={tr('addressPlaceholder')}
          onChange={function (e) { setAddress(e.target.value); }} />
        <label className="lbl">{tr('businessType')}</label>
        <select className="input" value={type} onChange={function (e) { setType(e.target.value); }}>
          {['typeGeneralStore', 'typeKiranaShop', 'typeMobile', 'typeClothing', 'typePharmacy', 'typeOther'].map(function (k) {
            return <option key={k} value={k}>{tr(k)}</option>;
          })}
        </select>
        <div className="row-actions">
          <button className="btn primary" onClick={function () {
            onSave({ userName: userName, name: name, owner: owner, phone: phone, address: address, type: type });
          }}>{tr('save')}</button>
          <button className="btn ghost" onClick={onClose}>{tr('cancel')}</button>
        </div>
      </div>
    </div>
  );
}

// ---------- PROFILE & SETTINGS ----------
function ProfileView({ lang, state, onLang, onCurrency, onSetPin, onRemovePin,
  onExport, onImport, onClearData, onShowPrivacy, onShowCard, onGoTab,
  onConnectGoogle, onSignOut, onAvatar, onSaveProfile, onRestoreDeleted,
  onPurgeDeleted, onToast }) {
  const tr = function (k) { return t(lang, k); };
  const u = (state.settings && state.settings.user) || {};
  const b = activeBusiness(state) || {};
  const isGoogle = u.authMode === 'google';
  const [openAcc, setOpenAcc] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinErr, setPinErr] = useState('');
  const fileRef = useRef(null);
  const avatarRef = useRef(null);
  const pinOn = !!(state.settings && state.settings.pinEnabled && state.settings.pinHash);
  const photo = isGoogle && u.googlePhotoUrl ? u.googlePhotoUrl : (u.avatarBase64 || '');

  function toggleAcc(k) { setOpenAcc(openAcc === k ? '' : k); }

  function doImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try { onImport(JSON.parse(String(reader.result || ''))); }
      catch (e) { onToast(tr('importFailed')); }
    };
    reader.readAsText(file);
  }

  // WhatsApp Helpline: always the fixed Silkyline support number
  // (SUPPORT_WHATSAPP) — never the business phone, no prompt.
  function helpline() {
    window.open('https://wa.me/' + SUPPORT_WHATSAPP + '?text=' + encodeURIComponent(tr('helplineMsg') || 'Assalam o Alaikum'), '_blank');
  }

  const deleted = (state.deletedItems || []);

  return (
    <div className="profile">
      {showEdit && (
        <EditProfileModal lang={lang} state={state}
          onClose={function () { setShowEdit(false); }}
          onSave={function (patch) { onSaveProfile(patch); setShowEdit(false); }} />
      )}
      <input ref={avatarRef} type="file" accept="image/*" style={{ display: 'none' }}
        onChange={function (e) {
          const f = e.target.files && e.target.files[0];
          if (f) onAvatar(f);
          e.target.value = '';
        }} />

      <div className="profile-card">
        <div className="profile-top">
          <div className="profile-avatar-wrap">
            {photo ? (
              <img className="profile-avatar" src={photo} alt="" />
            ) : (
              <span className="profile-avatar initials">{initialsOf(userNameFor(state, lang))}</span>
            )}
            <button className="avatar-cam" title={tr('changePhoto')}
              onClick={function () { if (avatarRef.current) avatarRef.current.click(); }}>
              <Ico kind="camera" />
            </button>
          </div>
          <div className="profile-id">
            <div className="profile-name">{userNameFor(state, lang)}</div>
            <div className="profile-biz">{bizNameFor(state, lang)}</div>
            {b.phone ? <div className="profile-phone">{b.phone}</div> : null}
            {isGoogle && u.googleEmail ? <div className="profile-phone">{u.googleEmail}</div> : null}
          </div>
        </div>
        <div className="profile-badges">
          <span className={isGoogle ? 'status-chip ok' : 'status-chip wait'}>
            {isGoogle ? tr('googleConnected') : tr('localProfile')}
          </span>
        </div>
        <div className="row-actions">
          <button className="btn primary small" onClick={function () { setShowEdit(true); }}>
            <Ico kind="pencil" /> {tr('editProfile')}
          </button>
          {isGoogle ? (
            <button className="btn ghost small" onClick={onSignOut}>
              <Ico kind="logout" /> {tr('signOut')}
            </button>
          ) : (
            <button className="btn ghost small" onClick={onConnectGoogle}>
              <span className="inline-ico"><Ico kind="googleG" /></span> {tr('connectGmail')}
            </button>
          )}
        </div>
      </div>

      <div className="section-title">{tr('shortcuts')}</div>
      <div className="shortcut-row">
        <button className="shortcut orange" onClick={onShowCard}>
          <span className="shortcut-ico"><Ico kind="card" /></span>
          <span>{tr('visitingCards')}</span>
        </button>
        <button className="shortcut blue" onClick={function () { onGoTab('wasooli'); }}>
          <span className="shortcut-ico"><Ico kind="calendar" /></span>
          <span>{tr('navWasooli')}</span>
        </button>
        <button className="shortcut teal" onClick={function () { onGoTab('cashbook'); }}>
          <span className="shortcut-ico"><Ico kind="banknote" /></span>
          <span>{tr('navCashbook')}</span>
        </button>
      </div>

      <div className="section-title">{tr('khataSettings')}</div>
      <div className="accordion">
        <button className="acc-head" onClick={function () { toggleAcc('business'); }}>
          <span><Ico kind="store" /> {tr('businessInfo')}</span>
          <Ico kind="chevronDown" />
        </button>
        {openAcc === 'business' && (
          <div className="acc-body">
            <BusinessInfoForm lang={lang} state={state} onSave={onSaveProfile} onToast={onToast} />
          </div>
        )}

        <button className="acc-head" onClick={function () { toggleAcc('settings'); }}>
          <span><Ico kind="settings" /> {tr('appSettings')}</span>
          <Ico kind="chevronDown" />
        </button>
        {openAcc === 'settings' && (
          <div className="acc-body">
            <label className="lbl">{tr('language')}</label>
            <div className="lang-toggle wide" role="group">
              <button className={lang === 'ur' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('ur'); }}>اردو</button>
              <button className={lang === 'ro' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('ro'); }}>Roman</button>
              <button className={lang === 'en' ? 'lang-seg active' : 'lang-seg'} onClick={function () { onLang('en'); }}>EN</button>
            </div>
            <label className="lbl">{tr('currency')}</label>
            <div className="pill-row">
              {Object.keys(CURRENCIES).map(function (c) {
                const curNow = (state.settings && state.settings.currency) || 'PKR';
                return (
                  <button key={c} className={curNow === c ? 'pill active' : 'pill'}
                    onClick={function () { onCurrency(c); }}>{CURRENCIES[c].label}</button>
                );
              })}
            </div>
            <label className="lbl">{tr('appLock')}</label>
            {pinOn ? (
              <button className="btn ghost full" onClick={onRemovePin}>{tr('removePin')}</button>
            ) : (
              <div className="pin-set-row">
                <input className="input pin-input" value={pinInput} inputMode="numeric" maxLength="4"
                  placeholder={tr('setPinPlaceholder')}
                  onChange={function (e) { setPinInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); }} />
                <button className="btn primary" onClick={function () {
                  if (pinInput.length !== 4) { setPinErr(tr('pinLength')); return; }
                  setPinErr(''); onSetPin(pinInput); setPinInput('');
                }}>{tr('setPin')}</button>
              </div>
            )}
            {pinErr && <div className="err">{pinErr}</div>}
            <button className="btn ghost full" onClick={function () { onShowPrivacy(); }}>
              {tr('privacyPolicy')}
            </button>
            <button className="btn danger-ghost full" onClick={function () {
              if (window.confirm(tr('clearDataConfirm'))) onClearData();
            }}>{tr('clearData')}</button>
          </div>
        )}

        <button className="acc-head" onClick={function () { toggleAcc('deleted'); }}>
          <span><Ico kind="trash" /> {tr('deletedItems')} {deleted.length ? '(' + deleted.length + ')' : ''}</span>
          <Ico kind="chevronDown" />
        </button>
        {openAcc === 'deleted' && (
          <div className="acc-body">
            <p className="muted-text small-text">{tr('deletedItemsSub')}</p>
            {deleted.length === 0 ? (
              <div className="card muted">{tr('noDeletedItems')}</div>
            ) : deleted.map(function (d) {
              const label = d.kind === 'customer'
                ? (d.data && d.data.customer ? d.data.customer.name : tr('customers'))
                : d.kind === 'cashbook'
                  ? (tr('navCashbook') + ' · ' + fmtMoney(d.data && d.data.amount ? d.data.amount : 0, (state.settings && state.settings.currency) || 'PKR'))
                  : (d.data && d.data.item ? d.data.item : tr('entryType'));
              return (
                <div key={d.id} className="deleted-row">
                  <span className="deleted-label">{label}</span>
                  <span className="deleted-actions">
                    <button className="btn ghost small" onClick={function () { onRestoreDeleted(d.id); }}>
                      <Ico kind="undo" /> {tr('restore')}
                    </button>
                    <button className="btn danger-ghost small" onClick={function () {
                      if (window.confirm(tr('confirmDeleteForever'))) onPurgeDeleted(d.id);
                    }}>{tr('deleteForever')}</button>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <button className="acc-head" onClick={function () { toggleAcc('backup'); }}>
          <span><Ico kind="database" /> {tr('backupRestore')}</span>
          <Ico kind="chevronDown" />
        </button>
        {openAcc === 'backup' && (
          <div className="acc-body">
            <p className="muted-text small-text">{tr('exportDesc')}</p>
            <button className="btn primary full" onClick={onExport}>{tr('exportData')}</button>
            <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }}
              onChange={function (e) {
                const f = e.target.files && e.target.files[0];
                if (f) doImportFile(f);
                e.target.value = '';
              }} />
            <button className="btn ghost full" onClick={function () { if (fileRef.current) fileRef.current.click(); }}>
              {tr('importData')}
            </button>
          </div>
        )}

        <button className="acc-head" onClick={function () {
          const text = tr('shareAppText') + ' ' + APP_URL;
          if (navigator.share) {
            navigator.share({ title: APP_NAME, text: text, url: APP_URL }).catch(function () { /* dismissed */ });
          } else {
            openWa(text);
          }
        }}>
          <span><Ico kind="share" /> {tr('shareApp')}</span>
          <Ico kind="chevronRight" />
        </button>
        <button className="acc-head" onClick={function () { window.open(APP_URL, '_blank'); }}>
          <span><Ico kind="star" /> {tr('rateApp')}</span>
          <Ico kind="chevronRight" />
        </button>
      </div>

      <button className="helpline-btn" onClick={helpline}>
        <span className="wa-ico">✆</span> {tr('whatsappHelpline')}
      </button>
      <a className="support-email-btn" href={'mailto:' + SUPPORT_EMAIL}>
        <span className="mail-ico">✉</span> {tr('emailSupport')}: {SUPPORT_EMAIL}
      </a>

      <div className="section-title">{tr('followUs')}</div>
      <div className="social-row">
        <a className="social-btn" href="https://www.facebook.com/102611535127510" target="_blank" rel="noreferrer" aria-label="Facebook">
          <Ico kind="facebook" />
        </a>
        <a className="social-btn" href="https://www.tiktok.com/@silkylineai" target="_blank" rel="noreferrer" aria-label="TikTok">
          <Ico kind="music" />
        </a>
        <a className="social-btn" href="https://www.youtube.com/@silkylineai" target="_blank" rel="noreferrer" aria-label="YouTube">
          <Ico kind="play" />
        </a>
      </div>
      <p className="version-foot">{tr('versionLabel')} {APP_VERSION}</p>
    </div>
  );
}

// ---------- BUSINESS INFO FORM (inside Profile accordion) ----------
function BusinessInfoForm({ lang, state, onSave, onToast }) {
  const tr = function (k) { return t(lang, k); };
  const b = activeBusiness(state) || {};
  const [name, setName] = useState(b.name || '');
  const [owner, setOwner] = useState(b.owner || '');
  const [phone, setPhone] = useState(b.phone || '');
  const [address, setAddress] = useState(b.address || '');
  const [type, setType] = useState(b.type || 'typeGeneralStore');
  return (
    <div>
      <label className="lbl">{tr('businessName')}</label>
      <input className="input" value={name} placeholder={tr('businessNamePlaceholder')}
        onChange={function (e) { setName(e.target.value); }} />
      <label className="lbl">{tr('ownerName')}</label>
      <input className="input" value={owner} placeholder={tr('ownerNamePlaceholder')}
        onChange={function (e) { setOwner(e.target.value); }} />
      <label className="lbl">{tr('phone')}</label>
      <input className="input" value={phone} placeholder={tr('phoneOptional')} inputMode="tel"
        onChange={function (e) { setPhone(e.target.value); }} />
      <label className="lbl">{tr('businessAddress')}</label>
      <input className="input" value={address} placeholder={tr('addressPlaceholder')}
        onChange={function (e) { setAddress(e.target.value); }} />
      <label className="lbl">{tr('businessType')}</label>
      <select className="input" value={type} onChange={function (e) { setType(e.target.value); }}>
        {['typeGeneralStore', 'typeKiranaShop', 'typeMobile', 'typeClothing', 'typePharmacy', 'typeOther'].map(function (k) {
          return <option key={k} value={k}>{tr(k)}</option>;
        })}
      </select>
      <button className="btn primary full" onClick={function () {
        onSave({ name: name, owner: owner, phone: phone, address: address, type: type });
        onToast(tr('profileSaved'));
      }}>{tr('save')}</button>
    </div>
  );
}

// ---------- HUB DRAWER ----------
function HubDrawer({ lang, open, onClose, onGo }) {
  const tr = function (k) { return t(lang, k); };
  if (!open) return null;
  const tools = [
    { tab: 'dashboard', icon: 'filePlus', label: tr('navKhata') },
    { tab: 'cashbook', icon: 'book', label: tr('navCashbook') },
    { tab: 'bc', icon: 'layers', label: tr('navBc') },
    { tab: 'draw', icon: 'target', label: tr('navDraw') },
    { tab: 'wasooli', icon: 'banknote', label: tr('navWasooli') },
    { tab: 'backup', icon: 'database', label: tr('backupRestore') },
    { tab: 'history', icon: 'calendar', label: tr('navHistory') },
    { tab: 'members', icon: 'users', label: tr('navMembers') },
  ];
  return (
    <div className="hub-overlay" onClick={onClose}>
      <div className="hub-sheet" onClick={function (e) { e.stopPropagation(); }}>
        <div className="hub-title">{tr('hubTitle')}</div>
        <div className="hub-grid">
          {tools.map(function (tool) {
            return (
              <button key={tool.tab} className="hub-card" onClick={function () { onGo(tool.tab); }}>
                <span className="hub-ico"><Ico kind={tool.icon} /></span>
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>
        <button className="btn ghost full" onClick={onClose}>{tr('close')}</button>
      </div>
    </div>
  );
}

// ---------- PRINT-ONLY CUSTOMER LIST (PDF export) ----------
function PrintSheet({ lang, state }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const totals = dashboardTotals(state);
  return (
    <div className="print-sheet">
      <h2>{bizNameFor(state, lang)} — {tr('printTitle')}</h2>
      <p>{fmtDate(todayISO())} · {tr('totalCustomers')}: {(state.customers || []).length}</p>
      <table>
        <thead>
          <tr><th>{tr('name')}</th><th>{tr('phone')}</th><th>{tr('balance')}</th></tr>
        </thead>
        <tbody>
          {(state.customers || []).map(function (c) {
            const bal = customerTotals(state.entries, c.id).balance;
            return (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.phone || ''}</td>
                <td>{fmtMoney(bal, cur)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>{tr('leneHain')}: {fmtMoney(totals.totalUdhaar, cur)} · {tr('deneHain')}: {fmtMoney(totals.totalDena, cur)}</p>
    </div>
  );
}

// ---------- VISITING CARDS GENERATOR ----------
const CARD_THEMES = [
  { id: 'blue', labelKey: 'themeBlue', from: '#2563EB', to: '#1E40AF', accent: '#BFDBFE' },
  { id: 'emerald', labelKey: 'themeEmerald', from: '#059669', to: '#065F46', accent: '#A7F3D0' },
  { id: 'slate', labelKey: 'themeSlate', from: '#1C1C1E', to: '#334155', accent: '#CBD5E1' },
  { id: 'purple', labelKey: 'themePurple', from: '#635BFF', to: '#6D28D9', accent: '#DDD6FE' },
];

// Draw the visiting card manually on canvas (no html2canvas dependency).
// Returns a Promise<Blob> (PNG, 1050x600).
function drawVisitingCardPNG(theme, data) {
  return new Promise(function (resolve) {
    try {
      const W = 1050, H = 600;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      if (!ctx) { resolve(null); return; }
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, theme.from);
      grad.addColorStop(1, theme.to);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // Soft decorative circles.
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(920, 90, 180, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(90, 520, 140, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      // Shop illustration (simple vector storefront, right side).
      const sx = 700, sy = 150;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(sx, sy + 90, 260, 190);
      ctx.fillStyle = theme.to;
      ctx.fillRect(sx, sy + 90, 260, 14);
      // Awning stripes.
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : theme.accent;
        ctx.fillRect(sx + i * 52, sy + 40, 52, 52);
        ctx.beginPath(); ctx.arc(sx + i * 52 + 26, sy + 92, 26, 0, Math.PI); ctx.fill();
      }
      ctx.fillStyle = theme.from;
      ctx.fillRect(sx + 100, sy + 190, 60, 90);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(sx + 20, sy + 150, 60, 60);
      ctx.fillRect(sx + 180, sy + 150, 60, 60);
      // Texts (left side).
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.font = 'bold 54px system-ui, sans-serif';
      wrapText(ctx, data.name || '', 60, 130, 600, 62);
      ctx.font = '600 30px system-ui, sans-serif';
      ctx.fillStyle = theme.accent;
      ctx.fillText(data.typeLabel || '', 60, 210);
      ctx.font = '34px system-ui, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      if (data.owner) ctx.fillText(data.owner, 60, 300);
      if (data.phone) ctx.fillText(data.phone, 60, 350);
      if (data.address) {
        ctx.font = '28px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        wrapText(ctx, data.address, 60, 400, 600, 34);
      }
      // Watermark.
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.textAlign = 'right';
      ctx.fillText('Hisab Khata', W - 40, H - 30);
      ctx.textAlign = 'left';
      if (c.toBlob) {
        c.toBlob(function (blob) { resolve(blob); }, 'image/png');
      } else {
        resolve(null);
      }
    } catch (e) { resolve(null); }
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function VisitingCardsView({ lang, state, onBack, onSaveBusiness, onToast }) {
  const tr = function (k) { return t(lang, k); };
  const b = activeBusiness(state) || {};
  const [themeIdx, setThemeIdx] = useState(0);
  const [name, setName] = useState(b.name || '');
  const [owner, setOwner] = useState(b.owner || '');
  const [phone, setPhone] = useState(b.phone || '');
  const [address, setAddress] = useState(b.address || '');
  const [type, setType] = useState(b.type || 'typeGeneralStore');
  const theme = CARD_THEMES[themeIdx];
  const typeLabel = tr(type) || '';

  function cardData() {
    return { name: name, owner: owner, phone: phone, address: address, typeLabel: typeLabel };
  }

  function saveEdits() {
    onSaveBusiness({ name: name, owner: owner, phone: phone, address: address, type: type });
  }

  function onDownload() {
    saveEdits();
    drawVisitingCardPNG(theme, cardData()).then(function (blob) {
      if (!blob) { onToast(tr('cardDownloaded')); return; }
      downloadBlob(blob, 'hisab-khata-visiting-card.png');
      onToast(tr('cardDownloaded'));
    });
  }

  function onShare() {
    saveEdits();
    drawVisitingCardPNG(theme, cardData()).then(function (blob) {
      if (blob && navigator.share) {
        try {
          const file = new File([blob], 'hisab-khata-visiting-card.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: APP_NAME }).then(
              function () { onToast(tr('cardShared')); },
              function () { /* dismissed */ });
            return;
          }
        } catch (e) { /* fall through to wa.me */ }
      }
      const text = (name || '') + ' — ' + typeLabel
        + (owner ? '\n' + owner : '') + (phone ? '\n' + phone : '')
        + (address ? '\n' + address : '') + '\n' + APP_URL;
      openWa(text);
      onToast(tr('cardShared'));
    });
  }

  const previewStyle = {
    background: 'linear-gradient(135deg, ' + theme.from + ', ' + theme.to + ')',
  };

  return (
    <div className="vcard3">
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="section-title">{tr('visitingCards')}</div>
      <div className="vcard-preview" style={previewStyle}>
        <div className="vcard-preview-shop">
          <svg viewBox="0 0 120 90" width="86" height="64" aria-hidden="true">
            <rect x="6" y="34" width="108" height="52" fill="rgba(255,255,255,0.92)" />
            <rect x="6" y="34" width="108" height="6" fill={theme.to} />
            <rect x="6" y="14" width="22" height="20" fill="#FFFFFF" />
            <rect x="28" y="14" width="22" height="20" fill={theme.accent} />
            <rect x="50" y="14" width="22" height="20" fill="#FFFFFF" />
            <rect x="72" y="14" width="22" height="20" fill={theme.accent} />
            <rect x="94" y="14" width="22" height="20" fill="#FFFFFF" />
            <rect x="50" y="56" width="20" height="30" fill={theme.from} />
            <rect x="14" y="48" width="20" height="18" fill="rgba(255,255,255,0.85)" />
            <rect x="86" y="48" width="20" height="18" fill="rgba(255,255,255,0.85)" />
          </svg>
        </div>
        <div className="vcard-preview-text">
          <div className="vcard-preview-name">{name || tr('defaultBusinessName')}</div>
          <div className="vcard-preview-type">{typeLabel}</div>
          {owner ? <div className="vcard-preview-line">{owner}</div> : null}
          {phone ? <div className="vcard-preview-line">{phone}</div> : null}
          {address ? <div className="vcard-preview-line small">{address}</div> : null}
        </div>
        <div className="vcard-watermark">Hisab Khata</div>
      </div>
      <div className="theme-swipe">
        <button className="theme-arrow" onClick={function () { setThemeIdx((themeIdx + CARD_THEMES.length - 1) % CARD_THEMES.length); }}>
          <Ico kind="chevronLeft" />
        </button>
        <div className="theme-dots">
          {CARD_THEMES.map(function (th, i) {
            return (
              <button key={th.id} className={i === themeIdx ? 'theme-dot active' : 'theme-dot'}
                style={{ background: th.from }}
                onClick={function () { setThemeIdx(i); }}
                aria-label={tr(th.labelKey)} />
            );
          })}
        </div>
        <button className="theme-arrow" onClick={function () { setThemeIdx((themeIdx + 1) % CARD_THEMES.length); }}>
          <Ico kind="chevronRight" />
        </button>
      </div>
      <div className="theme-name">{tr('cardThemes')}: {tr(theme.labelKey)}</div>

      <div className="form-card">
        <div className="section-title">{tr('cardFormTitle')}</div>
        <label className="lbl">{tr('businessName')}</label>
        <input className="input" value={name} placeholder={tr('businessNamePlaceholder')}
          onChange={function (e) { setName(e.target.value); }} />
        <label className="lbl">{tr('ownerName')}</label>
        <input className="input" value={owner} placeholder={tr('ownerNamePlaceholder')}
          onChange={function (e) { setOwner(e.target.value); }} />
        <label className="lbl">{tr('phone')}</label>
        <input className="input" value={phone} placeholder={tr('phoneOptional')} inputMode="tel"
          onChange={function (e) { setPhone(e.target.value); }} />
        <label className="lbl">{tr('businessAddress')}</label>
        <input className="input" value={address} placeholder={tr('addressPlaceholder')}
          onChange={function (e) { setAddress(e.target.value); }} />
        <label className="lbl">{tr('businessType')}</label>
        <select className="input" value={type} onChange={function (e) { setType(e.target.value); }}>
          {['typeGeneralStore', 'typeKiranaShop', 'typeMobile', 'typeClothing', 'typePharmacy', 'typeOther'].map(function (k) {
            return <option key={k} value={k}>{tr(k)}</option>;
          })}
        </select>
      </div>

      <div className="vcard-actions">
        <button className="btn primary pill-btn" onClick={onDownload}>
          <Ico kind="download" /> {tr('cardDownload')}
        </button>
        <button className="btn ghost pill-btn" onClick={onShare}>
          <Ico kind="share" /> {tr('cardShare')}
        </button>
      </div>
    </div>
  );
}

// ---------- APP SHELL ----------
export default function App() {
  const [state, setState] = useState(function () { return loadState(ls); });
  const [tab, setTab] = useState('dashboard');
  const [customerId, setCustomerId] = useState(null);
  const [bcId, setBcId] = useState(null);
  const [bcTabId, setBcTabId] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [toast, setToast] = useState('');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [showNewBusiness, setShowNewBusiness] = useState(false);
  const [bizMenuOpen, setBizMenuOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [pendingGoogle, setPendingGoogle] = useState(null);

  const lang = (state.settings && state.settings.lang) || detectDefaultLang();
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const tr = function (key) { return t(lang, key); };
  const welcomed = !!(state.settings && state.settings.welcomed);

  // Refs for the Google-auth callback (reads latest state/lang without
  // re-subscribing the effect). Declared AFTER lang (TDZ otherwise).
  const googleSeen = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(function () {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(function () {
    if (ls) saveState(ls, state);
  }, [state]);

  useEffect(function () {
    if (!toast) return;
    const id = setTimeout(function () { setToast(''); }, 2600);
    return function () { clearTimeout(id); };
  }, [toast]);

  // Google auth: resolve redirect + subscribe to auth-state changes.
  // Runs once on mount; failures never touch local data.
  useEffect(function () {
    let unsub = function () {};
    try {
      unsub = watchGoogleUser(function (g) {
        if (!g) {
          // Signed out elsewhere (or session expired) after a Google
          // session was seen this launch: drop back to local mode.
          // The initial null (no session yet) is ignored.
          if (googleSeen.current) {
            googleSeen.current = false;
            setState(function (prev) {
              const next = JSON.parse(JSON.stringify(prev));
              signOutToLocal(next);
              return next;
            });
            setToast(t(langRef.current, 'googleSignedOut'));
          }
          return;
        }
        googleSeen.current = true;
        const curUser = (stateRef.current.settings && stateRef.current.settings.user) || {};
        if (curUser.authMode === 'google' && curUser.googleUid === g.uid) {
          // Already linked: keep photo/email fresh, no prompt.
          setState(function (prev) {
            const next = JSON.parse(JSON.stringify(prev));
            applyGoogleUser(next, g, false);
            return next;
          });
        } else if (curUser.authMode !== 'google') {
          // First link: ask whether to adopt the Google name or keep local.
          setPendingGoogle(g);
        }
      });
    } catch (e) { /* Firebase unavailable: local mode continues */ }
    return function () { try { unsub(); } catch (e) { /* ignore */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update(fn) {
    setState(function (prev) {
      const next = JSON.parse(JSON.stringify(prev));
      fn(next);
      return next;
    });
  }

  function setLang(l) {
    update(function (s) { s.settings.lang = l; });
  }

  // App lock from the first screen (Ahmed, 2026-12-10): let the user set
  // their own 4-digit PIN before creating a profile. Same behaviour as
  // Profile's Set PIN: hash + enable, and stay unlocked this session.
  function setPin(pin) {
    update(function (s) { s.settings.pinHash = hashPin(pin); s.settings.pinEnabled = true; });
    setUnlocked(true);
    setToast(tr('pinSet'));
  }

  const committees = state.committees || [];
  const bcTab = committees.find(function (b) { return b.id === bcTabId; }) || committees[0] || null;

  function updateCommittee(id, fn) {
    update(function (s) {
      const b = (s.committees || []).find(function (x) { return x.id === id; });
      if (b) fn(b);
    });
  }

  function goTab(tb) {
    setHubOpen(false);
    setCustomerId(null);
    setBcId(null);
    setShowPrivacy(false);
    setShowCard(false);
    setTab(tb === 'backup' ? 'profile' : tb);
  }

  // ---- Welcome / local profile ----
  function finishLocal(name, shop) {
    update(function (s) {
      s.settings.welcomed = true;
      if (name && name.trim()) s.settings.user.userName = name.trim();
      if (shop && shop.trim()) updateBusinessInfo(s, { name: shop.trim() });
    });
  }

  // ---- Google connect / sign-out ----
  function connectGoogle() {
    if (!isFirebaseConfigured()) { setToast(tr('firebaseNotSet')); return; }
    setSigningIn(true);
    signInWithGoogle().then(function () {
      setSigningIn(false);
      // Popup flow: the signed-in user arrives via the resolved promise
      // AND via watchGoogleUser (onAuthStateChanged).
    }).catch(function () {
      setSigningIn(false);
      setToast(tr('googleFailed'));
    });
  }

  function adoptGoogle(adoptName) {
    const g = pendingGoogle;
    setPendingGoogle(null);
    if (!g) return;
    update(function (s) {
      applyGoogleUser(s, g, adoptName);
      s.settings.welcomed = true;
    });
    setToast(tr('googleSignedIn'));
  }

  function doSignOut() {
    signOutGoogle().catch(function () { /* session already gone */ }).finally(function () {
      update(function (s) { signOutToLocal(s); });
      setToast(tr('googleSignedOut'));
    });
  }

  function onAvatar(file) {
    compressAvatar(file).then(function (b64) {
      if (!b64) return;
      update(function (s) { s.settings.user.avatarBase64 = b64; });
      setToast(tr('photoUpdated'));
    });
  }

  function saveProfile(patch) {
    update(function (s) {
      if (patch.userName !== undefined) s.settings.user.userName = String(patch.userName || '').trim();
      updateBusinessInfo(s, patch);
    });
    setToast(tr('profileSaved'));
  }

  function refreshData() {
    if (ls) setState(loadState(ls));
    setToast(tr('refreshed'));
  }

  const pinOn = !!(state.settings && state.settings.pinEnabled && state.settings.pinHash);

  if (!welcomed) {
    return (
      <div className="app" style={{ paddingBottom: 132 }}>
        <WelcomeView lang={lang} signingIn={signingIn} onGoogle={connectGoogle} onLocal={finishLocal} onLang={setLang} onSetPin={setPin} />
        <LegalFooter fixed />
        {pendingGoogle && (
          <GoogleAdoptModal lang={lang} g={pendingGoogle} onPick={adoptGoogle} />
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  if (pinOn && !unlocked) {
    return (
      <PinLock
        lang={lang}
        onLang={setLang}
        onUnlock={function (pin) {
          if (pinMatches(pin, state.settings.pinHash)) { setUnlocked(true); return ''; }
          return tr('pinWrong');
        }}
        onForgot={function () {
          if (window.confirm(tr('forgotPinConfirm'))) {
            if (ls) ls.removeItem('silkyline-khata-v1');
            setState(emptyState());
            setUnlocked(false);
            setToast(tr('dataWiped'));
          }
        }}
      />
    );
  }

  const selected = state.customers.find(function (c) { return c.id === customerId; }) || null;
  const bcSelected = (state.committees || []).find(function (b) { return b.id === bcId; }) || null;
  const inDetail = !!(selected || bcSelected || showPrivacy || showCard);
  const businesses = (state.settings && state.settings.businesses) || [];
  const activeBiz = activeBusiness(state);

  return (
    <div className="app">
      <header className="topbar-v3">
        <div className="biz-switcher">
          <button className="biz-btn" onClick={function () { setBizMenuOpen(!bizMenuOpen); }}>
            <span className="inline-ico"><Ico kind="store" /></span>
            <span className="biz-name">{bizNameFor(state, lang)}</span>
            <span className="inline-ico"><Ico kind="chevronDown" /></span>
          </button>
          {bizMenuOpen && (
            <div className="biz-menu">
              <div className="biz-menu-title">{tr('switchBusiness')}</div>
              {businesses.map(function (b) {
                return (
                  <button key={b.id} className={activeBiz && b.id === activeBiz.id ? 'biz-item active' : 'biz-item'}
                    onClick={function () {
                      update(function (s) { switchBusiness(s, b.id); });
                      setBizMenuOpen(false);
                      setCustomerId(null);
                      setBcId(null);
                      setBcTabId(null);
                    }}>
                    {b.id === activeBiz.id ? '✓ ' : ''}{b.name || tr('defaultBusinessName')}
                  </button>
                );
              })}
              <button className="biz-item add" onClick={function () {
                setBizMenuOpen(false);
                setShowNewBusiness(true);
              }}>
                <Ico kind="plus" /> {tr('addBusiness')}
              </button>
            </div>
          )}
        </div>
        <div className="topbar-right">
          <div className="lang-toggle" role="group" aria-label={tr('language')}>
            <button className={lang === 'ur' ? 'lang-seg active' : 'lang-seg'} onClick={function () { setLang('ur'); }} aria-label="Urdu">اردو</button>
            <button className={lang === 'ro' ? 'lang-seg active' : 'lang-seg'} onClick={function () { setLang('ro'); }} aria-label="Roman Urdu">Roman</button>
            <button className={lang === 'en' ? 'lang-seg active' : 'lang-seg'} onClick={function () { setLang('en'); }} aria-label="English">EN</button>
          </div>
          <button className="icon-btn dark" title={tr('refresh')} onClick={refreshData}>
            <Ico kind="rotate" />
          </button>
        </div>
      </header>

      <main className="main">
        {showPrivacy ? (
          <PrivacyView lang={lang} onClose={function () { setShowPrivacy(false); }} />
        ) : showCard ? (
          <VisitingCardsView
            lang={lang}
            state={state}
            onBack={function () { setShowCard(false); }}
            onSaveBusiness={function (patch) { saveProfile(patch); }}
            onToast={function (msg) { setToast(msg); }}
          />
        ) : selected ? (
          <CustomerLedger
            lang={lang}
            state={state}
            customer={selected}
            onBack={function () { setCustomerId(null); }}
            onAddEntry={function (draft) {
              update(function (s) { s.entries.push(buildEntry(draft, selected.id)); });
              setToast(tr('entrySaved'));
            }}
            onDeleteEntry={function (entryId) {
              if (window.confirm(tr('deleteEntry'))) {
                update(function (s) { softDeleteEntry(s, entryId); });
                setToast(tr('entryDeleted'));
              }
            }}
            onDeleteCustomer={function () {
              if (window.confirm(tr('deleteCustomer') + '\n' + tr('deleteCustomerWarn'))) {
                update(function (s) { softDeleteCustomer(s, selected.id); });
                setCustomerId(null);
                setToast(tr('customerDeleted'));
              }
            }}
          />
        ) : bcSelected ? (
          <BCDetail
            lang={lang}
            bc={bcSelected}
            cur={cur}
            business={state.settings.businessName}
            onBack={function () { setBcId(null); }}
            onUpdate={function (fn) { updateCommittee(bcSelected.id, fn); }}
            onToast={function (msg) { setToast(msg); }}
          />
        ) : tab === 'members' ? (
          <MembersTab
            lang={lang}
            state={state}
            bc={bcTab}
            onPickBc={function (id) { setBcTabId(id); }}
            onUpdate={function (fn) { if (bcTab) updateCommittee(bcTab.id, fn); }}
            onGoBc={function () { setTab('bc'); }}
            onToast={function (msg) { setToast(msg); }}
          />
        ) : tab === 'draw' ? (
          <DrawTab
            lang={lang}
            state={state}
            bc={bcTab}
            onPickBc={function (id) { setBcTabId(id); }}
            onUpdate={function (fn) { if (bcTab) updateCommittee(bcTab.id, fn); }}
            onGoBc={function () { setTab('bc'); }}
            onToast={function (msg) { setToast(msg); }}
          />
        ) : tab === 'history' ? (
          <HistoryTab
            lang={lang}
            state={state}
            bc={bcTab}
            onPickBc={function (id) { setBcTabId(id); }}
            onGoBc={function () { setTab('bc'); }}
          />
        ) : tab === 'cashbook' ? (
          <CashbookView
            lang={lang}
            state={state}
            onBack={function () { setTab('dashboard'); }}
            onAdd={function (rec) {
              update(function (s) { s.cashbook.push(rec); });
              setToast(tr('cashSaved'));
            }}
            onDelete={function (id) {
              if (window.confirm(tr('deleteEntry'))) {
                update(function (s) { softDeleteCashbook(s, id); });
                setToast(tr('cashDeleted'));
              }
            }}
          />
        ) : tab === 'wasooli' ? (
          <WasooliView
            lang={lang}
            state={state}
            onBack={function () { setTab('dashboard'); }}
            onOpen={function (id) { setCustomerId(id); }}
          />
        ) : tab === 'bc' ? (
          <BCView
            lang={lang}
            state={state}
            onBack={function () { setTab('dashboard'); }}
            onOpen={function (id) { setBcId(id); }}
            onCreate={function (draft) {
              update(function (s) { s.committees.push(buildCommittee(draft)); });
              setToast(tr('bcCreated'));
            }}
          />
        ) : tab === 'profile' ? (
          <ProfileView
            lang={lang}
            state={state}
            onLang={setLang}
            onCurrency={function (c) { update(function (s) { s.settings.currency = c; }); }}
            onSetPin={function (pin) {
              update(function (s) { s.settings.pinHash = hashPin(pin); s.settings.pinEnabled = true; });
              setUnlocked(true);
              setToast(tr('pinSet'));
            }}
            onRemovePin={function () {
              update(function (s) { s.settings.pinHash = null; s.settings.pinEnabled = false; });
              setToast(tr('pinRemoved'));
            }}
            onExport={function () {
              const json = JSON.stringify(buildExport(state), null, 2);
              const filename = 'hisab-khata-backup-' + todayISO() + '.json';
              if (typeof window !== 'undefined' && window.KhataBridge && window.KhataBridge.saveBackup) {
                window.KhataBridge.saveBackup(json, filename);
                setToast(tr('exportDone'));
                return;
              }
              const blob = new Blob([json], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = filename;
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
              setToast(tr('exportDone'));
            }}
            onImport={function (obj) {
              const err = validateImport(obj);
              if (err) { setToast(tr(err)); return; }
              if (!window.confirm(tr('importConfirm'))) return;
              const s = emptyState();
              s.customers = obj.customers;
              s.entries = obj.entries;
              s.cashbook = obj.cashbook;
              s.committees = Array.isArray(obj.committees) ? obj.committees : [];
              if (obj.settings && typeof obj.settings === 'object') {
                s.settings = Object.assign({}, s.settings, obj.settings);
              }
              ensureProfiles(s);
              const hasData = s.customers.length > 0 || s.entries.length > 0
                || s.cashbook.length > 0 || s.committees.length > 0;
              if (hasData) s.settings.welcomed = true;
              setState(s);
              setCustomerId(null);
              setTab('dashboard');
              setToast(tr('importDone'));
            }}
            onClearData={function () {
              if (ls) ls.removeItem('silkyline-khata-v1');
              setState(emptyState());
              setUnlocked(false);
              setCustomerId(null);
              setTab('dashboard');
              setToast(tr('dataWiped'));
            }}
            onShowPrivacy={function () { setShowPrivacy(true); }}
            onShowCard={function () { setShowCard(true); }}
            onGoTab={goTab}
            onConnectGoogle={connectGoogle}
            onSignOut={doSignOut}
            onAvatar={onAvatar}
            onSaveProfile={saveProfile}
            onRestoreDeleted={function (id) {
              update(function (s) { restoreDeleted(s, id); });
              setToast(tr('restored'));
            }}
            onPurgeDeleted={function (id) {
              update(function (s) { purgeDeleted(s, id); });
              setToast(tr('deletedForever'));
            }}
            onToast={function (msg) { setToast(msg); }}
          />
        ) : (
          <Dashboard
            lang={lang}
            state={state}
            bc={bcTab}
            onOpenCustomer={function (id) { setCustomerId(id); }}
            onGoTab={goTab}
          />
        )}
        <LegalFooter />
      </main>

      {!inDetail && tab === 'dashboard' && (
        <button className="sticky-add" onClick={function () { setShowAddCustomer(true); }}>
          <Ico kind="userPlus" /> {tr('addCustomer')}
        </button>
      )}

      {!inDetail && (
        <nav className="floatnav">
          <button className={hubOpen ? 'hub-fab open' : 'hub-fab'}
            onClick={function () { setHubOpen(!hubOpen); }} aria-label={tr('hub')}>
            <Ico kind={hubOpen ? 'x' : 'menu'} />
            <span>{hubOpen ? tr('close') : tr('hub')}</span>
          </button>
          <div className="float-pill">
            <button className={tab === 'dashboard' ? 'float-tab active' : 'float-tab'}
              onClick={function () { goTab('dashboard'); }}>
              <Ico kind="filePlus" /> {tr('navKhata')}
            </button>
            <button className={tab === 'profile' ? 'float-tab active' : 'float-tab'}
              onClick={function () { goTab('profile'); }}>
              <Ico kind="user" /> {tr('navProfile')}
            </button>
          </div>
        </nav>
      )}

      <HubDrawer lang={lang} open={hubOpen}
        onClose={function () { setHubOpen(false); }} onGo={goTab} />

      {showAddCustomer && (
        <AddCustomerModal lang={lang}
          onClose={function () { setShowAddCustomer(false); }}
          onSave={function (name, phone) {
            update(function (s) {
              s.customers.push({ id: newId(), name: name, phone: phone || '', createdAt: Date.now() });
            });
            setShowAddCustomer(false);
            setToast(tr('customerAdded'));
          }} />
      )}

      {showNewBusiness && (
        <NewBusinessModal lang={lang}
          onClose={function () { setShowNewBusiness(false); }}
          onSave={function (name) {
            update(function (s) { createBusiness(s, { name: name }); });
            setShowNewBusiness(false);
            setCustomerId(null);
            setBcId(null);
            setBcTabId(null);
            setToast(tr('profileSaved'));
          }} />
      )}

      {pendingGoogle && (
        <GoogleAdoptModal lang={lang} g={pendingGoogle} onPick={adoptGoogle} />
      )}

      <PrintSheet lang={lang} state={state} />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

// ---------- GOOGLE LINK PROMPT (adopt Google name or keep local) ----------
function GoogleAdoptModal({ lang, g, onPick }) {
  const tr = function (k) { return t(lang, k); };
  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-title">{tr('googleSignedIn')}</div>
        <p className="muted-text">{tr('googleNamePrompt')}</p>
        <div className="card muted">
          <div className="row-name">{g.displayName || ''}</div>
          <div className="row-sub">{g.email || ''}</div>
        </div>
        <div className="row-actions">
          <button className="btn primary" onClick={function () { onPick(true); }}>
            {tr('useGoogleName')}
          </button>
          <button className="btn ghost" onClick={function () { onPick(false); }}>
            {tr('keepMyName')}
          </button>
        </div>
      </div>
    </div>
  );
}
