import { useEffect, useRef, useState } from 'react';
import {
  APP_NAME, CATEGORIES, CATEGORY_ORDER, OTHER_ITEM,
  bcBalanceSheet, bcCanAddMember, bcCanDeleteMember, bcCurrentMonth, bcCycle,
  bcDuration, bcEligible, bcHasPaidAny, bcHasReceived, bcHisaab, bcIsPaid,
  bcLastDraw, bcMonths, bcMonthWinner, bcNextDrawMonth, bcPaidCount, bcPot,
  bcWinMonth, bcWinners, buildCommittee, buildEntry, buildExport,
  buildReceiptData, cashbookTotals, currencySymbol, customerEntries,
  customerMonthTotals, customerTotals, dashboardTotals, deleteBcMember,
  emptyState, fmtDate, fmtMoney, hashPin, loadState, monthKey, monthLabel,
  newId, num, pinMatches, receiptWhatsAppText, saveState, thisMonthKey,
  todayISO, updateBcMember, validateCommittee, validateEntry, validateImport,
} from './store.js';
import { categoryName, presetItemName, t } from './i18n.js';

// ---- Inline SVG icons (Feather/Lucide style, stroke-based, no dependency) ----
// Every icon is a stroke SVG coloured by currentColor, so the pastel tiles,
// nav pills and buttons theme them with plain CSS. No new npm dependency.
// Sizes come from CSS (.qa-ico svg, .nav-ico svg, .stat-badge svg, .btn svg).
const ICON_PATHS = {
  grid: (
    <g>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </g>
  ),
  users: (
    <g>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </g>
  ),
  target: (
    <g>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </g>
  ),
  calendar: (
    <g>
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </g>
  ),
  clock: (
    <g>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </g>
  ),
  filePlus: (
    <g>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="12" y1="18" x2="12" y2="12" />
      <line x1="9" y1="15" x2="15" y2="15" />
    </g>
  ),
  book: (
    <g>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </g>
  ),
  banknote: (
    <g>
      <rect width="20" height="12" x="2" y="6" rx="2" ry="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </g>
  ),
  layers: (
    <g>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </g>
  ),
  database: (
    <g>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </g>
  ),
  settings: (
    <g>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </g>
  ),
  globe: (
    <g>
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </g>
  ),
  trendUp: (
    <g>
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </g>
  ),
  trendDown: (
    <g>
      <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
      <polyline points="17 18 23 18 23 12" />
    </g>
  ),
  wallet: (
    <g>
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
    </g>
  ),
  receipt: (
    <g>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" />
      <line x1="8" y1="7" x2="16" y2="7" />
      <line x1="8" y1="11" x2="16" y2="11" />
    </g>
  ),
  phone: (
    <g>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </g>
  ),
  mail: (
    <g>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </g>
  ),
  trophy: (
    <g>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </g>
  ),
  rotate: (
    <g>
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </g>
  ),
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

// ---- Lightweight confetti (canvas, no dependency, offline-safe) ----
// Guarded everywhere: jsdom / old WebViews without canvas or AudioContext
// simply skip the celebration instead of breaking the app.
function fireConfetti() {
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return; }
    canvas.width = window.innerWidth || 360;
    canvas.height = window.innerHeight || 640;
    const colors = ['#0D5C46', '#10B981', '#F59E0B', '#FFFFFF', '#FBBF24'];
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

// ---- WhatsApp receipts (text; wa.me/?text= — no number hardcoded) ----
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
  lines.push('— ' + state.settings.businessName);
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
  lines.push('— ' + state.settings.businessName);
  return lines.join('\n');
}

function installmentReminderText(lang, state, bc, member, month) {
  const cur = (state.settings && state.settings.currency) || 'PKR';
  if (lang === 'ur') {
    return 'Assalam o Alaikum ' + member.name + ', ' + bc.name + ' ki ' + monthLabel(month, lang) + ' ki qist ' + fmtMoney(bc.monthlyAmount, cur) + ' baaqi hai. Meherbani farma kar jald ada kar dein. — ' + state.settings.businessName;
  }
  if (lang === 'ro') {
    return 'Assalam o Alaikum ' + member.name + ', ' + bc.name + ' ki ' + monthLabel(month, lang) + ' ki qist ' + fmtMoney(bc.monthlyAmount, cur) + ' baaqi hai. Meherbani farma kar jald ada kar dein. — ' + state.settings.businessName;
  }
  return 'Assalam o Alaikum ' + member.name + ', your ' + monthLabel(month, lang) + ' installment of ' + fmtMoney(bc.monthlyAmount, cur) + ' for ' + bc.name + ' is pending. Kindly pay soon. — ' + state.settings.businessName;
}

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

  const lang = (state.settings && state.settings.lang) || 'ur';
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const tr = function (key) { return t(lang, key); };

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

  function update(fn) {
    setState(function (prev) {
      const next = JSON.parse(JSON.stringify(prev));
      fn(next);
      return next;
    });
  }

  // Language switch — same behaviour as the Settings language buttons;
  // the header pill and Settings both call this one handler.
  function setLang(l) {
    update(function (s) { s.settings.lang = l; });
  }

  // Committee picked for the Members / Lucky Draw / History tabs
  // (first committee by default; picker chips switch it).
  const committees = state.committees || [];
  const bcTab = committees.find(function (b) { return b.id === bcTabId; }) || committees[0] || null;

  function updateCommittee(id, fn) {
    update(function (s) {
      const b = (s.committees || []).find(function (x) { return x.id === id; });
      if (b) fn(b);
    });
  }

  const pinOn = !!(state.settings && state.settings.pinEnabled && state.settings.pinHash);

  if (pinOn && !unlocked) {
    return (
      <PinLock
        lang={lang}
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

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="logo">H</div>
          <div>
            <div className="brand-name">{lang === 'ur' ? tr('appName') : APP_NAME}</div>
            <div className="brand-sub">{tr('tagline')}</div>
          </div>
        </div>
        <div className="lang-toggle" role="group" aria-label={tr('language')}>
          <button className={lang === 'ur' ? 'lang-seg active' : 'lang-seg'} onClick={function () { setLang('ur'); }} aria-label="Urdu">اردو</button>
          <button className={lang === 'ro' ? 'lang-seg active' : 'lang-seg'} onClick={function () { setLang('ro'); }} aria-label="Roman Urdu">Roman</button>
          <button className={lang === 'en' ? 'lang-seg active' : 'lang-seg'} onClick={function () { setLang('en'); }} aria-label="English">EN</button>
        </div>
      </header>

      <main className="main">
        {showPrivacy ? (
          <PrivacyView lang={lang} onClose={function () { setShowPrivacy(false); }} />
        ) : showCard ? (
          <VisitingCard lang={lang} business={state.settings.businessName} onClose={function () { setShowCard(false); }} />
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
                update(function (s) { s.entries = s.entries.filter(function (e) { return e.id !== entryId; }); });
                setToast(tr('entryDeleted'));
              }
            }}
            onDeleteCustomer={function () {
              if (window.confirm(tr('deleteCustomer') + '\n' + tr('deleteCustomerWarn'))) {
                update(function (s) {
                  s.customers = s.customers.filter(function (c) { return c.id !== selected.id; });
                  s.entries = s.entries.filter(function (e) { return e.customerId !== selected.id; });
                });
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
        ) : tab === 'dashboard' ? (
          <Dashboard
            lang={lang}
            state={state}
            bc={bcTab}
            onOpenCustomer={function (id) { setCustomerId(id); setTab('khata'); }}
            onGoTab={function (tb) { setTab(tb); }}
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
        ) : tab === 'khata' ? (
          <CustomersList
            lang={lang}
            state={state}
            onBack={function () { setTab('dashboard'); }}
            onOpen={function (id) { setCustomerId(id); }}
            onAdd={function (name, phone) {
              update(function (s) {
                s.customers.push({ id: newId(), name: name, phone: phone || '', createdAt: Date.now() });
              });
              setToast(tr('customerAdded'));
            }}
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
                update(function (s) { s.cashbook = s.cashbook.filter(function (e) { return e.id !== id; }); });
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
        ) : (
          <SettingsView
            lang={lang}
            state={state}
            onBack={function () { setTab('dashboard'); }}
            onLang={setLang}
            onCurrency={function (c) { update(function (s) { s.settings.currency = c; }); }}
            onBusiness={function (v) { update(function (s) { s.settings.businessName = v; }); }}
            onShowPrivacy={function () { setShowPrivacy(true); }}
            onShowCard={function () { setShowCard(true); }}
            onSetPin={function (pin) {
              update(function (s) { s.settings.pinHash = hashPin(pin); s.settings.pinEnabled = true; });
              // Keep this session unlocked: the lock only applies from the
              // NEXT app launch. Without this the app would lock the user
              // out the instant they set the PIN.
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
              // In the Android wrapper the bridge saves via the system file
              // picker (no storage permission needed). In a plain browser,
              // fall back to a normal blob download.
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
              setState(s);
              setCustomerId(null);
              setTab('dashboard');
              setToast(tr('importDone'));
            }}
          />
        )}
      </main>

      {!selected && !bcSelected && !showPrivacy && !showCard && (
        <nav className="bottomnav">
          {['dashboard', 'members', 'draw', 'history'].map(function (tb) {
            return (
              <button key={tb} className={tab === tb ? 'navbtn active' : 'navbtn'} onClick={function () { setTab(tb); }}>
                <span className="nav-ico">{navIcon(tb)}</span>
                <span>{tr('nav' + tb.charAt(0).toUpperCase() + tb.slice(1))}</span>
              </button>
            );
          })}
        </nav>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function navIcon(tb) {
  if (tb === 'dashboard') return <Ico kind="grid" />;
  if (tb === 'members') return <Ico kind="users" />;
  if (tb === 'draw') return <Ico kind="target" />;
  if (tb === 'history') return <Ico kind="calendar" />;
  if (tb === 'khata') return <Ico kind="filePlus" />;
  if (tb === 'cashbook') return <Ico kind="book" />;
  if (tb === 'wasooli') return <Ico kind="banknote" />;
  if (tb === 'bc') return <Ico kind="layers" />;
  return <Ico kind="settings" />;
}

// ---------- PIN LOCK ----------
function PinLock({ lang, onUnlock, onForgot }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const tr = function (k) { return t(lang, k); };
  return (
    <div className="pin-wrap">
      <div className="pin-card">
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

// ---------- DASHBOARD ----------
function Dashboard({ lang, state, bc, onOpenCustomer, onGoTab }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const d = dashboardTotals(state);
  const pending = state.customers
    .map(function (c) { return { c: c, bal: customerTotals(state.entries, c.id).balance }; })
    .filter(function (x) { return x.bal > 0; })
    .sort(function (a, b) { return b.bal - a.bal; })
    .slice(0, 3);
  const recent = state.entries.slice().sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  }).slice(0, 5);
  const custById = {};
  state.customers.forEach(function (c) { custById[c.id] = c; });
  // Active committee collection progress (current BC month).
  const curMonth = bc ? bcCurrentMonth(bc) : null;
  const paidCount = bc && curMonth ? bcPaidCount(bc, curMonth) : 0;
  const totalMembers = bc ? bc.members.length : 0;
  const pct = totalMembers > 0 ? Math.round((paidCount / totalMembers) * 100) : 0;
  return (
    <div>
      <div className="grid2">
        <div className="card stat">
          <div className="stat-top">
            <div className="stat-label">{tr('totalUdhaar')}</div>
            <span className="stat-badge green"><Ico kind="trendUp" /></span>
          </div>
          <div className="stat-value">{fmt(d.totalUdhaar)}</div>
          <div className="stat-sub">{tr('totalUdhaarSub')}</div>
        </div>
        <div className="card stat">
          <div className="stat-top">
            <div className="stat-label">{tr('totalDena')}</div>
            <span className="stat-badge red"><Ico kind="trendDown" /></span>
          </div>
          <div className="stat-value red">{fmt(d.totalDena)}</div>
          <div className="stat-sub">{tr('totalDenaSub')}</div>
        </div>
        <div className="card stat">
          <div className="stat-top">
            <div className="stat-label">{tr('cashBalance')}</div>
            <span className="stat-badge teal"><Ico kind="wallet" /></span>
          </div>
          <div className="stat-value teal">{fmt(d.cashBalance)}</div>
          <div className="stat-sub">{tr('cashBalanceSub')}</div>
        </div>
        <div className="card stat">
          <div className="stat-top">
            <div className="stat-label">{tr('todayEntries')} ({d.todayCount})</div>
            <span className="stat-badge amber"><Ico kind="clock" /></span>
          </div>
          <div className="stat-value small">{fmt(d.todayUdhaar)} / {fmt(d.todayCash)}</div>
          <div className="stat-sub">{tr('todayUdhaar')} / {tr('todayCash')}</div>
        </div>
      </div>

      <div className="section-title">{tr('committeeSummary')}</div>
      {bc ? (
        <div className="card committee-card" onClick={function () { onGoTab('draw'); }}>
          <div className="row-name big">{bc.name}</div>
          <div className="row-sub">
            {tr('members')}: {bc.members.length} / {bcDuration(bc)} · {tr('pot')}: {fmt(bcPot(bc))} · {tr('receivedBc')}: {bcWinners(bc).length}
          </div>
          <div className="progress-label">
            {tr('collectionProgress')} — {monthLabel(curMonth, lang)}: {paidCount} / {totalMembers}
          </div>
          <div className="progress-track"><div className="progress-fill" style={{ width: pct + '%' }} /></div>
          <div className="row-sub">{pct}% {tr('collectedThisMonth')}: {fmt(paidCount * num(bc.monthlyAmount))}</div>
        </div>
      ) : (
        <div className="card empty-bc">
          <div className="empty-bc-text">{tr('noCommittee')}</div>
          <button className="btn primary" onClick={function () { onGoTab('bc'); }}>+ {tr('newBc')}</button>
        </div>
      )}

      <div className="section-title">{tr('quickActions')}</div>
      <div className="qa-grid">
        <button className="qa-btn" onClick={function () { onGoTab('khata'); }}><span className="qa-ico green"><Ico kind="filePlus" /></span>{tr('qaNewEntry')}</button>
        <button className="qa-btn" onClick={function () { onGoTab('cashbook'); }}><span className="qa-ico blue"><Ico kind="book" /></span>{tr('qaCashbook')}</button>
        <button className="qa-btn" onClick={function () { onGoTab('wasooli'); }}><span className="qa-ico orange"><Ico kind="banknote" /></span>{tr('qaWasooli')}</button>
        <button className="qa-btn" onClick={function () { onGoTab('bc'); }}><span className="qa-ico purple"><Ico kind="layers" /></span>{tr('qaCommittees')}</button>
        <button className="qa-btn" onClick={function () { onGoTab('settings'); }}><span className="qa-ico cyan"><Ico kind="database" /></span>{tr('qaBackup')}</button>
        <button className="qa-btn" onClick={function () { onGoTab('settings'); }}><span className="qa-ico slate"><Ico kind="settings" /></span>{tr('qaSettings')}</button>
      </div>

      <div className="section-title">{tr('topPending')}</div>
      {pending.length === 0 ? (
        <div className="card muted">{tr('allSettled')}</div>
      ) : (
        pending.map(function (x) {
          return (
            <button key={x.c.id} className="rowcard" onClick={function () { onOpenCustomer(x.c.id); }}>
              <span className="avatar">{x.c.name.slice(0, 1)}</span>
              <span className="row-main">
                <span className="row-name">{x.c.name}</span>
                <span className="row-sub">{tr('owesYou')}</span>
              </span>
              <span className="row-amt red">{fmt(x.bal)}</span>
            </button>
          );
        })
      )}

      <div className="section-title">{tr('recentEntries')}</div>
      {recent.length === 0 ? (
        <div className="card muted">{tr('noEntriesYet')}</div>
      ) : (
        recent.map(function (e) {
          const c = custById[e.customerId];
          return (
            <div key={e.id} className="rowcard" onClick={c ? function () { onOpenCustomer(c.id); } : undefined}>
              <span className="row-main">
                <span className="row-name">{c ? c.name : '—'}{e.type === 'udhaar' && e.item ? ' — ' + presetItemName(lang, e.item) : ''}</span>
                <span className="row-sub">{fmtDate(e.date)} · {e.type === 'udhaar' ? tr('udhaarLabel') : tr('cashLabel')}</span>
              </span>
              <span className={e.type === 'udhaar' ? 'row-amt red' : 'row-amt green'}>
                {e.type === 'udhaar' ? '+' : '−'}{fmt(e.amount)}
              </span>
            </div>
          );
        })
      )}
      <button className="btn ghost full" onClick={function () { onGoTab('wasooli'); }}>{tr('viewAll')} — {tr('navWasooli')}</button>
    </div>
  );
}

// ---------- CUSTOMERS ----------
function CustomersList({ lang, state, onOpen, onAdd, onBack }) {
  const tr = function (k) { return t(lang, k); };
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const fmt = function (n) { return fmtMoney(n, cur); };
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const list = state.customers.filter(function (c) {
    if (!q.trim()) return true;
    const s = q.trim().toLowerCase();
    return c.name.toLowerCase().indexOf(s) !== -1 || (c.phone || '').indexOf(s) !== -1;
  });
  return (
    <div>
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('addCustomer')}</div>
        <input className="input" value={name} placeholder={tr('namePlaceholder')}
          onChange={function (e) { setName(e.target.value); }} />
        <input className="input" value={phone} placeholder={tr('phoneOptional')} inputMode="tel"
          onChange={function (e) { setPhone(e.target.value); }} />
        {err && <div className="err">{err}</div>}
        <button className="btn primary full" onClick={function () {
          if (!name.trim()) { setErr(tr('nameRequired')); return; }
          onAdd(name.trim(), phone.trim());
          setName(''); setPhone(''); setErr('');
        }}>{tr('addCustomer')}</button>
      </div>
      <input className="input search" value={q} placeholder={tr('searchCustomers')}
        onChange={function (e) { setQ(e.target.value); }} />
      {list.length === 0 && (
        <div className="card muted">{q ? tr('noMatch') : tr('noCustomers')}</div>
      )}
      {list.map(function (c) {
        const tot = customerTotals(state.entries, c.id);
        return (
          <button key={c.id} className="rowcard" onClick={function () { onOpen(c.id); }}>
            <span className="avatar">{c.name.slice(0, 1)}</span>
            <span className="row-main">
              <span className="row-name">{c.name}</span>
              <span className="row-sub">{c.phone || ''}</span>
            </span>
            <span className={'row-amt ' + (tot.balance > 0 ? 'red' : tot.balance < 0 ? 'amber' : 'green')}>
              {tot.balance > 0 ? fmt(tot.balance) : tot.balance < 0 ? fmt(-tot.balance) : tr('settled')}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ---------- CUSTOMER LEDGER ----------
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

// ---------- SETTINGS ----------
function SettingsView({ lang, state, onLang, onCurrency, onBusiness, onShowPrivacy, onShowCard, onSetPin, onRemovePin, onExport, onImport, onBack }) {
  const tr = function (k) { return t(lang, k); };
  const fileRef = useRef(null);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [pinMode, setPinMode] = useState(false);
  const pinOn = !!(state.settings.pinEnabled && state.settings.pinHash);
  return (
    <div>
      <button className="btn ghost" onClick={onBack}>← {tr('back')}</button>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('language')}</div>
        <div className="type-toggle">
          <button className={lang === 'ur' ? 'toggle-btn active-teal' : 'toggle-btn'} onClick={function () { onLang('ur'); }}>{tr('urdu')}</button>
          <button className={lang === 'ro' ? 'toggle-btn active-teal' : 'toggle-btn'} onClick={function () { onLang('ro'); }}>{tr('roman')}</button>
          <button className={lang === 'en' ? 'toggle-btn active-teal' : 'toggle-btn'} onClick={function () { onLang('en'); }}>{tr('english')}</button>
        </div>
        <label className="lbl">{tr('currency')}</label>
        <div className="cat-row">
          {['PKR', 'INR', 'BDT'].map(function (c) {
            return (
              <button key={c} className={((state.settings.currency || 'PKR') === c) ? 'chip active' : 'chip'}
                onClick={function () { onCurrency(c); }}>{currencySymbol(c)} {c}</button>
            );
          })}
        </div>
        <p className="muted-text">{tr('currencySub')}</p>
        <label className="lbl">{tr('businessName')}</label>
        <input className="input" value={state.settings.businessName}
          onChange={function (e) { onBusiness(e.target.value); }} placeholder={tr('businessNamePlaceholder')} />
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('visitingCard')}</div>
        <p className="muted-text">{tr('visitingCardSub')}</p>
        <button className="btn primary full" onClick={onShowCard}>{tr('visitingCard')}</button>
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('appLock')}</div>
        <p className="muted-text">{tr('appLockSub')}</p>
        {!pinMode && (
          <div className="row-actions">
            <button className="btn primary" onClick={function () { setPinMode(true); setPin1(''); setPin2(''); setPinErr(''); }}>
              {pinOn ? tr('changePin') : tr('setPin')}
            </button>
            {pinOn && <button className="btn danger-ghost" onClick={onRemovePin}>{tr('disablePin')}</button>}
          </div>
        )}
        {pinMode && (
          <div>
            <label className="lbl">{tr('enterPin')}</label>
            <input className="input" type="password" inputMode="numeric" maxLength={4} value={pin1}
              onChange={function (e) { setPin1(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); }} />
            <label className="lbl">{tr('confirmPin')}</label>
            <input className="input" type="password" inputMode="numeric" maxLength={4} value={pin2}
              onChange={function (e) { setPin2(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); }} />
            {pinErr && <div className="err">{pinErr}</div>}
            <div className="row-actions">
              <button className="btn primary" onClick={function () {
                if (pin1.length !== 4 || pin2.length !== 4) { setPinErr(tr('enterPin')); return; }
                if (pin1 !== pin2) { setPinErr(tr('pinMismatch')); return; }
                onSetPin(pin1);
                setPinMode(false);
              }}>{tr('save')}</button>
              <button className="btn ghost" onClick={function () { setPinMode(false); }}>{tr('cancel')}</button>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('backup')}</div>
        <p className="muted-text">{tr('backupSub')}</p>
        <div className="grid3">
          <div className="mini-stat"><div>{tr('customersCount')}</div><b>{state.customers.length}</b></div>
          <div className="mini-stat"><div>{tr('entriesCount')}</div><b>{state.entries.length}</b></div>
          <div className="mini-stat"><div>{tr('cashbookCount')}</div><b>{state.cashbook.length}</b></div>
        </div>
        <p className="muted-text">{tr('bcTitle')}: {state.committees.length}</p>
        <button className="btn primary full" onClick={onExport}>{tr('exportData')}</button>
        <p className="muted-text">{tr('exportDesc')}</p>
        <button className="btn ghost full" onClick={function () { if (fileRef.current) fileRef.current.click(); }}>{tr('importData')}</button>
        <p className="muted-text">{tr('importDesc')}</p>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }}
          onChange={function (e) {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = function () {
              try {
                const obj = JSON.parse(String(r.result || ''));
                onImport(obj);
              } catch (err) { /* invalid JSON: ignored, validateImport path handles objects */ }
            };
            r.readAsText(f);
            e.target.value = '';
          }} />
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('privacyPolicy')}</div>
        <button className="btn ghost full" onClick={onShowPrivacy}>{tr('privacyPolicy')}</button>
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('about')}</div>
        <p className="muted-text">{tr('aboutText')}</p>
        <p className="muted-text">{tr('contactEmail')}: silkylineai@gmail.com</p>
        <p className="muted-text">Version 2.0.0</p>
      </div>
    </div>
  );
}

// ---------- PRIVACY (in-app) ----------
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
    </div>
  );
}

// ---------- VISITING CARD ----------
function VisitingCard({ lang, business, onClose }) {
  const tr = function (k) { return t(lang, k); };
  return (
    <div className="card">
      <button className="btn ghost" onClick={onClose}>← {tr('back')}</button>
      <div className="vcard">
        <div className="vcard-logo">H</div>
        <div className="vcard-name">{business}</div>
        <div className="vcard-sub">{lang === 'ur' ? tr('appName') : APP_NAME}</div>
        <div className="vcard-line"><span className="inline-ico"><Ico kind="mail" /></span>silkylineai@gmail.com</div>
        <div className="vcard-line">{tr('tagline')}</div>
      </div>
    </div>
  );
}
