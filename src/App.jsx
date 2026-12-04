import { useEffect, useRef, useState } from 'react';
import {
  APP_NAME, CATEGORIES, CATEGORY_ORDER, OTHER_ITEM,
  bcCanAddMember, bcCanDeleteMember, bcCycle, bcDuration, bcEligible,
  bcHasReceived, bcHisaab, bcIsPaid, bcLastDraw, bcMonths, bcMonthWinner,
  bcNextDrawMonth, bcPaidCount, bcPot, bcWinners, buildCommittee,
  deleteBcMember, updateBcMember,
  buildEntry, buildExport, cashbookTotals, customerEntries, customerMonthTotals,
  customerTotals, dashboardTotals, emptyState, fmtDate, fmtPKR, hashPin,
  loadState, monthKey, monthLabel, newId, num, pinMatches,
  saveState, thisMonthKey, todayISO, validateCommittee, validateEntry, validateImport,
} from './store.js';
import { categoryName, t } from './i18n.js';

const ls = typeof window !== 'undefined' ? window.localStorage : null;

function waLink(text) {
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

function openWa(text) {
  window.open(waLink(text), '_blank');
}

export default function App() {
  const [state, setState] = useState(function () { return loadState(ls); });
  const [tab, setTab] = useState('dashboard');
  const [customerId, setCustomerId] = useState(null);
  const [bcId, setBcId] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [toast, setToast] = useState('');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showCard, setShowCard] = useState(false);

  const lang = (state.settings && state.settings.lang) || 'ur';
  const tr = function (key) { return t(lang, key); };

  useEffect(function () {
    document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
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
          <div className="logo">K</div>
          <div>
            <div className="brand-name">{lang === 'ur' ? tr('appName') : APP_NAME}</div>
            <div className="brand-sub">{tr('tagline')}</div>
          </div>
        </div>
        <div className="biz-name">{state.settings.businessName}</div>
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
            onBack={function () { setBcId(null); }}
            onUpdate={function (fn) {
              update(function (s) {
                const b = s.committees.find(function (x) { return x.id === bcSelected.id; });
                if (b) fn(b);
              });
            }}
            onToast={function (msg) { setToast(msg); }}
          />
        ) : tab === 'dashboard' ? (
          <Dashboard
            lang={lang}
            state={state}
            onOpenCustomer={function (id) { setCustomerId(id); setTab('khata'); }}
            onGoTab={function (tb) { setTab(tb); }}
          />
        ) : tab === 'khata' ? (
          <CustomersList
            lang={lang}
            state={state}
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
            onOpen={function (id) { setCustomerId(id); }}
          />
        ) : tab === 'bc' ? (
          <BCView
            lang={lang}
            state={state}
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
            onLang={function (l) { update(function (s) { s.settings.lang = l; }); }}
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
              const filename = 'silkyline-khata-backup-' + todayISO() + '.json';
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
          {['dashboard', 'khata', 'cashbook', 'wasooli', 'bc', 'settings'].map(function (tb) {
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
  if (tb === 'dashboard') return '▦';
  if (tb === 'khata') return '▤';
  if (tb === 'cashbook') return '₨';
  if (tb === 'wasooli') return '◷';
  if (tb === 'bc') return '◉';
  return '⚙';
}

// ---------- PIN LOCK ----------
function PinLock({ lang, onUnlock, onForgot }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const tr = function (k) { return t(lang, k); };
  return (
    <div className="pin-wrap">
      <div className="pin-card">
        <div className="logo big">K</div>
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
function Dashboard({ lang, state, onOpenCustomer, onGoTab }) {
  const tr = function (k) { return t(lang, k); };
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
  return (
    <div>
      <div className="grid2">
        <div className="card stat teal">
          <div className="stat-label">{tr('totalUdhaar')}</div>
          <div className="stat-value">{fmtPKR(d.totalUdhaar)}</div>
          <div className="stat-sub">{tr('totalUdhaarSub')}</div>
        </div>
        <div className="card stat red">
          <div className="stat-label">{tr('totalDena')}</div>
          <div className="stat-value">{fmtPKR(d.totalDena)}</div>
          <div className="stat-sub">{tr('totalDenaSub')}</div>
        </div>
        <div className="card stat green">
          <div className="stat-label">{tr('cashBalance')}</div>
          <div className="stat-value">{fmtPKR(d.cashBalance)}</div>
          <div className="stat-sub">{tr('cashBalanceSub')}</div>
        </div>
        <div className="card stat amber">
          <div className="stat-label">{tr('todayEntries')} ({d.todayCount})</div>
          <div className="stat-value small">{fmtPKR(d.todayUdhaar)} / {fmtPKR(d.todayCash)}</div>
          <div className="stat-sub">{tr('todayUdhaar')} / {tr('todayCash')}</div>
        </div>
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
              <span className="row-amt red">{fmtPKR(x.bal)}</span>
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
                <span className="row-name">{c ? c.name : '—'}{e.type === 'udhaar' && e.item ? ' — ' + e.item : ''}</span>
                <span className="row-sub">{fmtDate(e.date)} · {e.type === 'udhaar' ? tr('udhaarLabel') : tr('cashLabel')}</span>
              </span>
              <span className={e.type === 'udhaar' ? 'row-amt red' : 'row-amt green'}>
                {e.type === 'udhaar' ? '+' : '−'}{fmtPKR(e.amount)}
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
function CustomersList({ lang, state, onOpen, onAdd }) {
  const tr = function (k) { return t(lang, k); };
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
              {tot.balance > 0 ? fmtPKR(tot.balance) : tot.balance < 0 ? fmtPKR(-tot.balance) : tr('settled')}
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
        const qr = e.qty ? ' ' + e.qty + ' x ' + fmtPKR(e.rate) : '';
        lines.push(fmtDate(e.date) + ' | ' + e.item + cat + qr + ' = ' + fmtPKR(e.amount) + ' (' + tr('udhaarLabel') + ')');
      } else {
        lines.push(fmtDate(e.date) + ' | ' + tr('cashReceivedLabel') + ' ' + fmtPKR(e.amount));
      }
    });
    lines.push('------------------------');
    lines.push(tr('totalUdhaar') + ': ' + fmtPKR(tot.udhaar));
    lines.push(tr('totalCash') + ': ' + fmtPKR(tot.cash));
    lines.push(tr('balanceRemaining') + ': ' + fmtPKR(tot.balance));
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
          <div className="mini-stat red"><div>{tr('totalUdhaar')}</div><b>{fmtPKR(tot.udhaar)}</b></div>
          <div className="mini-stat green"><div>{tr('totalCash')}</div><b>{fmtPKR(tot.cash)}</b></div>
          <div className="mini-stat teal"><div>{tr('balanceRemaining')}</div><b>{fmtPKR(tot.balance)}</b></div>
        </div>
        <div className="month-strip">
          <b>{tr('thisMonth')} ({monthLabel(thisMonthKey(now), lang)})</b>
          <span>{tr('monthUdhaar')}: <b className="red">{fmtPKR(tm.udhaar)}</b></span>
          <span>{tr('monthCash')}: <b className="green">{fmtPKR(tm.cash)}</b></span>
          <span>{tr('balanceRemaining')}: <b>{fmtPKR(tot.balance)}</b></span>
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
                  <div className="entry-item">{e.item}
                    {e.category && <span className="cat-chip">{categoryName(lang, e.category)}</span>}
                  </div>
                  {e.qty ? <div className="entry-sub">{e.qty} × {fmtPKR(e.rate)} = {fmtPKR(e.amount)}</div> : null}
                </div>
              ) : (
                <div className="entry-item">{tr('cashReceivedLabel')}</div>
              )}
              {e.note && <div className="entry-sub">{e.note}</div>}
              <div className="entry-bottom">
                <span className={e.type === 'udhaar' ? 'row-amt red' : 'row-amt green'}>
                  {e.type === 'udhaar' ? '+' : '−'}{fmtPKR(e.amount)}
                </span>
                <span className="row-sub">{tr('balanceRemaining')}: {fmtPKR(runBal[e.id] || 0)}</span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

// ---------- ENTRY FORM (item-waala udhaar) ----------
function EntryForm({ lang, onSave, onCancel }) {
  const tr = function (k) { return t(lang, k); };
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
                {presets.map(function (p) { return <option key={p} value={p}>{p}</option>; })}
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
          <div className="total-box">{tr('total')}: <b>{fmtPKR(total)}</b></div>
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
function CashbookView({ lang, state, onAdd, onDelete }) {
  const tr = function (k) { return t(lang, k); };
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
      <div className="grid3">
        <div className="mini-stat green"><div>{tr('cashIn')}</div><b>{fmtPKR(tot.inTotal)}</b></div>
        <div className="mini-stat red"><div>{tr('cashOut')}</div><b>{fmtPKR(tot.outTotal)}</b></div>
        <div className="mini-stat teal"><div>{tr('cashBalance')}</div><b>{fmtPKR(tot.balance)}</b></div>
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
        <div className="mini-stat green"><div>{tr('cashIn')}</div><b>{fmtPKR(tToday.inTotal)}</b></div>
        <div className="mini-stat red"><div>{tr('cashOut')}</div><b>{fmtPKR(tToday.outTotal)}</b></div>
        <div className="mini-stat teal"><div>{tr('cashBalance')}</div><b>{fmtPKR(tToday.balance)}</b></div>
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
                  {e.type === 'in' ? '+' : '−'}{fmtPKR(e.amount)}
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
function WasooliView({ lang, state, onOpen }) {
  const tr = function (k) { return t(lang, k); };
  const pending = state.customers
    .map(function (c) { return { c: c, tot: customerTotals(state.entries, c.id) }; })
    .filter(function (x) { return x.tot.balance > 0; })
    .sort(function (a, b) { return b.tot.balance - a.tot.balance; });
  return (
    <div>
      <div className="card muted">{tr('wasooliSub')}</div>
      {pending.length === 0 ? (
        <div className="card muted">{tr('allSettled')}</div>
      ) : (
        pending.map(function (x) {
          const msg = lang === 'ur'
            ? 'Assalam o Alaikum ' + x.c.name + ', aap ke khate mein ' + fmtPKR(x.tot.balance) + ' baaqi hain. Meherbani farma kar jald ada kar dein. — ' + state.settings.businessName
            : 'Assalam o Alaikum ' + x.c.name + ', your remaining balance is ' + fmtPKR(x.tot.balance) + '. Kindly pay soon. — ' + state.settings.businessName;
          return (
            <div key={x.c.id} className="card entry-row">
              <div className="ledger-title" onClick={function () { onOpen(x.c.id); }}>
                <span className="avatar">{x.c.name.slice(0, 1)}</span>
                <div>
                  <div className="row-name">{x.c.name}</div>
                  <div className="row-sub">{tr('totalUdhaar')}: {fmtPKR(x.tot.udhaar)} · {tr('totalCash')}: {fmtPKR(x.tot.cash)}</div>
                </div>
                <span className="row-amt red">{fmtPKR(x.tot.balance)}</span>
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
function BCView({ lang, state, onOpen, onCreate }) {
  const tr = function (k) { return t(lang, k); };
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [count, setCount] = useState(10);
  const [customCount, setCustomCount] = useState('');
  const [startMonth, setStartMonth] = useState(thisMonthKey());
  const [err, setErr] = useState('');
  const list = state.committees || [];
  return (
    <div>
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
          {tr('durationLabel')}: {customCount ? (num(customCount) || 0) : count} {tr('monthsUnit')} · {tr('pot')}: {fmtPKR((customCount ? num(customCount) : count) * num(amount))}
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
              <span className="avatar">◉</span>
              <span className="row-main">
                <span className="row-name">{b.name}</span>
                <span className="row-sub">
                  {tr('members')}: {b.members.length}{b.targetMembers ? ' / ' + b.targetMembers : ''} · {tr('pot')}: {fmtPKR(bcPot(b))} · {tr('monthsDone')}: {b.draws.length}
                </span>
              </span>
              <span className="row-amt">{fmtPKR(b.monthlyAmount)}<span className="row-sub"> /{lang === 'ur' ? 'ماہ' : 'mo'}</span></span>
            </button>
          );
        })
      )}
    </div>
  );
}

function BCDetail({ lang, bc, onBack, onUpdate, onToast }) {
  const tr = function (k) { return t(lang, k); };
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
          <div className="mini-stat"><div>{tr('members')}</div><b>{bc.members.length}{bc.targetMembers ? ' / ' + bc.targetMembers : ''}</b></div>
          <div className="mini-stat"><div>{tr('monthlyAmount')}</div><b>{fmtPKR(bc.monthlyAmount)}</b></div>
          <div className="mini-stat teal"><div>{tr('pot')}</div><b>{fmtPKR(bcPot(bc))}</b></div>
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
          <div className="mini-stat teal"><div>{tr('perPerson')}</div><b>{fmtPKR(hisaab.pot)}</b></div>
        </div>
        <div className="grid3" style={{ marginTop: 8 }}>
          <div className="mini-stat green"><div>{tr('totalDistributed')}</div><b>{fmtPKR(hisaab.distributed)}</b></div>
          <div className="mini-stat"><div>{tr('remainingDraws')}</div><b>{hisaab.remainingDraws}</b></div>
          <div className="mini-stat amber"><div>{tr('remainingBalance')}</div><b>{fmtPKR(hisaab.remainingBalance)}</b></div>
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
            <div className="muted-text">{tr('drawForMonth')}: <b>{monthLabel(nextMonth, lang)}</b> · {tr('pot')}: <b>{fmtPKR(bcPot(bc))}</b></div>
          )}
          {eligible.length === 0 && <div className="muted-text">{tr('noEligible')}</div>}
        </div>
      )}
      {lastDraw && lastWinner && (
        <div className="card winner-banner">
          {tr('winnerIs')}: <b>{lastWinner.name}</b> 🎉
          <div className="winner-sub">{monthLabel(lastDraw.month, lang)} · {tr('pot')}: {fmtPKR(bcPot(bc))}</div>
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
              <span className="row-amt green">{fmtPKR(bcPot(bc))}</span>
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
          <span>{tr('pot')}: <b>{fmtPKR(bcPot(bc))}</b></span>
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
        const col = i % 2 === 0 ? '#0F766E' : '#14B8A6';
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
          <span className="wheel-hub">BC</span>
        </div>
      </div>
      <div className="muted-text">
        {tr('members')}: {n} / {allCount} · {tr('spinWheel')}
      </div>
      <button className="btn primary full" disabled={spinning || n < 2} onClick={spin}>
        {spinning ? tr('spinning') : '🎡 ' + tr('spin')}
      </button>
    </div>
  );
}

// ---------- SETTINGS ----------
function SettingsView({ lang, state, onLang, onBusiness, onShowPrivacy, onShowCard, onSetPin, onRemovePin, onExport, onImport }) {
  const tr = function (k) { return t(lang, k); };
  const fileRef = useRef(null);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [pinMode, setPinMode] = useState(false);
  const pinOn = !!(state.settings.pinEnabled && state.settings.pinHash);
  return (
    <div>
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>{tr('language')}</div>
        <div className="type-toggle">
          <button className={lang === 'ur' ? 'toggle-btn active-teal' : 'toggle-btn'} onClick={function () { onLang('ur'); }}>{tr('urdu')}</button>
          <button className={lang === 'en' ? 'toggle-btn active-teal' : 'toggle-btn'} onClick={function () { onLang('en'); }}>{tr('english')}</button>
        </div>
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
        <p className="muted-text">Version 1.0.0</p>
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
          <p><b>سلکی لائن کھاتہ — پرائیویسی پالیسی</b></p>
          <p>آخری اپ ڈیٹ: 4 دسمبر 2026</p>
          <p>یہ ایپ آپ کا کوئی ڈیٹا جمع نہیں کرتی۔ آپ کے گاہک، انٹریاں، کیش بک، کمیٹی اور سیٹنگ صرف آپ کے فون میں محفوظ ہوتی ہیں (localStorage)۔ کوئی سرور نہیں، کوئی اکاؤنٹ نہیں، کوئی اشتہار نہیں، کوئی ٹریکنگ نہیں۔</p>
          <p>واٹس ایپ شیئر: جب آپ "واٹس ایپ پر بھیجیں" دباتے ہیں تو صرف آپ کا لکھا ہوا حساب واٹس ایپ کو بھیجا جاتا ہے — آپ خود واٹس ایپ میں رابطہ منتخب کرتے ہیں۔ ایپ آپ کے رابطوں تک رسائی نہیں مانگتی۔</p>
          <p>بیک اپ: بیک اپ فائل صرف آپ کے فون میں بنتی ہے اور آپ خود اسے محفوظ کرتے ہیں۔</p>
          <p>ایپ لاک پن: پن صرف آپ کے فون میں ہیش کی صورت میں محفوظ ہوتا ہے — ہمیں آپ کا پن معلوم نہیں ہوتا۔ پن بھول جانے پر ڈیٹا مٹانا ہی واحد راستہ ہے۔</p>
          <p>رابطہ: silkylineai@gmail.com</p>
        </div>
      ) : (
        <div className="privacy-text">
          <p><b>Silkyline Khata — Privacy Policy</b></p>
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
        <div className="vcard-logo">K</div>
        <div className="vcard-name">{business}</div>
        <div className="vcard-sub">{lang === 'ur' ? tr('appName') : APP_NAME}</div>
        <div className="vcard-line">✉ silkylineai@gmail.com</div>
        <div className="vcard-line">{tr('tagline')}</div>
      </div>
    </div>
  );
}
