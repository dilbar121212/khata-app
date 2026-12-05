// Hisab Khata — pure data layer (no React, no network).
// All data lives ONLY in the device's localStorage. No server, no account,
// no tracking, no analytics. This file is unit-tested in Node (see tests).

export const STORAGE_KEY = 'silkyline-khata-v1';
export const APP_NAME = 'Hisab Khata';
export const CONTACT_EMAIL = 'silkylineai@gmail.com';

// ---- Currency ----
// User picks one in Settings (default PKR). Same localStorage key and data
// shape as v1 — only the display symbol changes.
export const CURRENCIES = {
  PKR: { symbol: 'Rs', label: 'PKR — Rs' },
  INR: { symbol: '₹', label: 'INR — ₹' },
  BDT: { symbol: '৳', label: 'BDT — ৳' },
};

export function currencySymbol(code) {
  const c = CURRENCIES[code];
  return c ? c.symbol : 'Rs';
}

export function fmtMoney(n, code) {
  const v = Math.round(Number(n) || 0);
  return currencySymbol(code) + ' ' + v.toLocaleString('en-US');
}

// ---- Categories (item-waala udhaar) ----
// electronics: preset device list + "Other" (user types own name)
// kirana: preset grocery list + "Other"
// general: user types any product name (free text, no preset list)
export const CATEGORIES = {
  electronics: ['Mobile', 'Laptop', 'TV', 'Fridge', 'Fan', 'Washing Machine'],
  kirana: ['Chawal', 'Cheeni', 'Aata', 'Ghee', 'Daal', 'Chai Patti'],
  general: [],
};
export const CATEGORY_ORDER = ['electronics', 'kirana', 'general'];
export const OTHER_ITEM = 'Other';

// ---- Helpers ----
export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function todayISO(now) {
  const d = now || new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

// '2026-12-04' -> '2026-12'
export function monthKey(isoDate) {
  return String(isoDate || '').slice(0, 7);
}

export function monthKeyOf(d) {
  const y = d.getFullYear();
  return y + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function thisMonthKey(now) {
  return monthKeyOf(now || new Date());
}

export function lastMonthKey(now) {
  const d = now || new Date();
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return monthKeyOf(prev);
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_UR = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];

// '2026-12' -> 'Dec 2026' / 'دسمبر 2026'
export function monthLabel(key, lang) {
  if (!key || key.length < 7) return key || '';
  const y = key.slice(0, 4);
  const m = parseInt(key.slice(5, 7), 10);
  if (!m || m < 1 || m > 12) return key;
  if (lang === 'ur') return MONTHS_UR[m - 1] + ' ' + y;
  return MONTHS_EN[m - 1] + ' ' + y;
}

// '2026-12-04' -> '04 Dec 2026' (same in both languages; Latin digits are
// what Pakistani shopkeepers read on bills)
export function fmtDate(iso) {
  if (!iso || iso.length < 10) return iso || '';
  const y = iso.slice(0, 4);
  const m = parseInt(iso.slice(5, 7), 10);
  const d = iso.slice(8, 10);
  if (!m || m < 1 || m > 12) return iso;
  return d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
}

export function fmtPKR(n, code) {
  return fmtMoney(n, code);
}

export function num(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

// ---- State shape ----
// {
//   version: 1,
//   customers: [{ id, name, phone, createdAt }],   // ACTIVE business only
//   entries: [...],                                // (working copy — see below)
//   cashbook: [...],
//   committees: [...],
//   deletedItems: [{ id, kind: 'entry'|'customer'|'cashbook',
//                    data: <record or {customer, entries}>, deletedAt }],
//   settings: {
//     lang: 'ur'|'en'|'ro', businessName, pinHash, pinEnabled, currency,
//     welcomed: boolean,            // first-launch welcome choice done?
//     user: {                       // the PERSON (auth identity)
//       authMode: 'local'|'google', userName, googleEmail, googlePhotoUrl,
//       googleUid, avatarBase64     // local picture, canvas-compressed ≤256px
//     },
//     businesses: [                 // business profiles (multi-business)
//       { id, name, owner, phone, address, type,
//         data: { customers, entries, cashbook, committees, deletedItems } }
//     ],
//     activeBusinessId
//   }
// }
// MULTI-BUSINESS: the top-level customers/entries/cashbook/committees arrays
// are always the ACTIVE business's working copy, so every existing helper
// (dashboardTotals, customerTotals, bc* ...) works unchanged. On every
// save, syncBusinessSnapshot() copies the working copy into the active
// profile's data partition; switching profiles snapshots the old one and
// loads the new one's data into the top level. Existing v2.1.2 data migrates
// losslessly into the default profile on first load (see ensureProfiles).
// USER vs BUSINESS: the user object is the person (Google/local auth);
// a business profile is the shop. The header shows the active business
// name; the Profile card shows the user name + active business info.
// Business Info editing updates the ACTIVE business profile AND
// settings.businessName (kept in sync for receipts/statements/back-compat).
// Udhaar entry: amount = qty * rate (auto-calculated on save).
// Cash entry: amount = cash received; category/item empty.
// Customer balance = sum(udhaar) - sum(cash). Negative balance = he owes them.
// BC: duration = members.length months; one draw per month; each member wins
// at most once per cycle (a cycle = one full round of `duration` months).
// Payments are per month per member. Shape is sync-ready for a future v2
// (ids + timestamps on every record) but v1 has NO server code at all.
export function emptyState() {
  return {
    version: 1,
    customers: [],
    entries: [],
    cashbook: [],
    committees: [],
    deletedItems: [],
    settings: {
      lang: 'ur', businessName: APP_NAME, pinHash: null, pinEnabled: false, currency: 'PKR',
      welcomed: false,
      user: { authMode: 'local', userName: '', googleEmail: '', googlePhotoUrl: '', googleUid: '', googleName: '', avatarBase64: '' },
      businesses: null,
      activeBusinessId: null,
    },
  };
}

// ---- Business profiles (multi-business) ----
export function newBusinessProfile(name) {
  return {
    id: newId(),
    name: String(name || '').trim(),
    owner: '',
    phone: '',
    address: '',
    type: '',
    data: { customers: [], entries: [], cashbook: [], committees: [], deletedItems: [] },
  };
}

function cloneJson(v) {
  return JSON.parse(JSON.stringify(v === undefined ? null : v));
}

// Snapshot of the top-level working copy (active business's data).
export function businessDataSnapshot(state) {
  return {
    customers: cloneJson(state.customers || []),
    entries: cloneJson(state.entries || []),
    cashbook: cloneJson(state.cashbook || []),
    committees: cloneJson(state.committees || []),
    deletedItems: cloneJson(state.deletedItems || []),
  };
}

function loadBusinessData(state, data) {
  state.customers = cloneJson((data && data.customers) || []);
  state.entries = cloneJson((data && data.entries) || []);
  state.cashbook = cloneJson((data && data.cashbook) || []);
  state.committees = cloneJson((data && data.committees) || []);
  state.deletedItems = cloneJson((data && data.deletedItems) || []);
}

// The active business profile object, or null.
export function activeBusiness(state) {
  const list = (state.settings && state.settings.businesses) || [];
  if (!list.length) return null;
  const id = state.settings.activeBusinessId;
  return list.find(function (b) { return b.id === id; }) || list[0];
}

// Migration: create the businesses list on first v3 load. Legacy v2.1.2
// data (top-level arrays + settings.businessName) becomes the default
// profile — zero loss. If businesses already exist, only validate.
export function ensureProfiles(state) {
  if (!state.settings) state.settings = emptyState().settings;
  if (!state.settings.user || typeof state.settings.user !== 'object') {
    state.settings.user = emptyState().settings.user;
  } else {
    state.settings.user = Object.assign({}, emptyState().settings.user, state.settings.user);
  }
  const list = state.settings.businesses;
  if (!Array.isArray(list) || !list.length) {
    const prof = newBusinessProfile(state.settings.businessName && state.settings.businessName !== APP_NAME ? state.settings.businessName : '');
    prof.id = 'default';
    prof.data = businessDataSnapshot(state);
    state.settings.businesses = [prof];
    state.settings.activeBusinessId = 'default';
  } else {
    for (const b of list) {
      if (!b.data || typeof b.data !== 'object') b.data = { customers: [], entries: [], cashbook: [], committees: [], deletedItems: [] };
      if (!Array.isArray(b.data.deletedItems)) b.data.deletedItems = [];
    }
    if (!activeBusiness(state)) state.settings.activeBusinessId = list[0].id;
  }
  return state;
}

// Write the top-level working copy into the active profile's partition and
// keep settings.businessName in sync with the active business name.
export function syncBusinessSnapshot(state) {
  ensureProfiles(state);
  const b = activeBusiness(state);
  if (b) {
    b.data = businessDataSnapshot(state);
    state.settings.businessName = b.name || '';
  }
  return state;
}

// Switch the active business: snapshot the old profile, load the new one.
// Returns false when the id is unknown or already active.
export function switchBusiness(state, id) {
  ensureProfiles(state);
  const list = state.settings.businesses;
  const target = list.find(function (b) { return b.id === id; });
  if (!target || target.id === state.settings.activeBusinessId) return false;
  syncBusinessSnapshot(state);
  state.settings.activeBusinessId = target.id;
  loadBusinessData(state, target.data);
  state.settings.businessName = target.name || '';
  return true;
}

// Create a new EMPTY business profile and switch to it. Returns the profile.
export function createBusiness(state, info) {
  ensureProfiles(state);
  syncBusinessSnapshot(state);
  const prof = newBusinessProfile(info && info.name);
  if (info) {
    prof.owner = String(info.owner || '').trim();
    prof.phone = String(info.phone || '').trim();
    prof.address = String(info.address || '').trim();
    prof.type = String(info.type || '').trim();
  }
  state.settings.businesses.push(prof);
  state.settings.activeBusinessId = prof.id;
  loadBusinessData(state, prof.data);
  state.settings.businessName = prof.name || '';
  return prof;
}

// Edit the ACTIVE business's info (Karobar ki maloomat / Edit Profile).
// settings.businessName stays in sync (receipts + statements use it).
export function updateBusinessInfo(state, patch) {
  ensureProfiles(state);
  const b = activeBusiness(state);
  if (!b) return false;
  if (patch) {
    if (patch.name !== undefined) b.name = String(patch.name).trim();
    if (patch.owner !== undefined) b.owner = String(patch.owner).trim();
    if (patch.phone !== undefined) b.phone = String(patch.phone).trim();
    if (patch.address !== undefined) b.address = String(patch.address).trim();
    if (patch.type !== undefined) b.type = String(patch.type).trim();
  }
  state.settings.businessName = b.name || '';
  return true;
}

// ---- Google / local auth profile (pure helpers; Firebase lives in firebase.js) ----
// Apply a signed-in Google user to the local profile. Linking NEVER wipes
// ledger data. By default the existing local name/business are kept; pass
// adoptName=true only when the user explicitly chooses the Google name.
export function applyGoogleUser(state, g, adoptName) {
  if (!state.settings.user) state.settings.user = emptyState().settings.user;
  const u = state.settings.user;
  u.authMode = 'google';
  u.googleUid = String((g && g.uid) || '');
  u.googleEmail = String((g && g.email) || '');
  u.googlePhotoUrl = String((g && g.photoURL) || '');
  u.googleName = String((g && g.displayName) || '');
  if (adoptName && g && g.displayName) u.userName = String(g.displayName).trim();
  return state;
}

// Sign out: ends the Google session only. Ledger data + local name/business
// stay exactly as they are.
export function signOutToLocal(state) {
  if (!state.settings.user) state.settings.user = emptyState().settings.user;
  const u = state.settings.user;
  u.authMode = 'local';
  u.googleUid = '';
  u.googleEmail = '';
  u.googlePhotoUrl = '';
  u.googleName = '';
  return state;
}

// ---- Soft-delete (recycle bin) ----
// Deletes move records into state.deletedItems instead of erasing them.
// A deleted customer carries its entries so a restore brings both back.
// BC members are NOT soft-deleted (their payments are part of BC integrity
// and the safety lock already guards them — see bcCanDeleteMember).
export function softDeleteEntry(state, entryId) {
  const i = (state.entries || []).findIndex(function (e) { return e.id === entryId; });
  if (i < 0) return false;
  const entry = state.entries[i];
  state.entries.splice(i, 1);
  state.deletedItems.push({ id: newId(), kind: 'entry', data: entry, deletedAt: Date.now() });
  return true;
}

export function softDeleteCustomer(state, customerId) {
  const i = (state.customers || []).findIndex(function (c) { return c.id === customerId; });
  if (i < 0) return false;
  const customer = state.customers[i];
  const entries = (state.entries || []).filter(function (e) { return e.customerId === customerId; });
  state.customers.splice(i, 1);
  state.entries = (state.entries || []).filter(function (e) { return e.customerId !== customerId; });
  state.deletedItems.push({ id: newId(), kind: 'customer', data: { customer: customer, entries: entries }, deletedAt: Date.now() });
  return true;
}

export function softDeleteCashbook(state, id) {
  const i = (state.cashbook || []).findIndex(function (e) { return e.id === id; });
  if (i < 0) return false;
  const rec = state.cashbook[i];
  state.cashbook.splice(i, 1);
  state.deletedItems.push({ id: newId(), kind: 'cashbook', data: rec, deletedAt: Date.now() });
  return true;
}

// Restore a soft-deleted record. Returns false when the id is unknown or
// the record it points at already exists (e.g. restored twice).
export function restoreDeleted(state, deletedId) {
  const i = (state.deletedItems || []).findIndex(function (d) { return d.id === deletedId; });
  if (i < 0) return false;
  const rec = state.deletedItems[i];
  if (rec.kind === 'entry') {
    if ((state.entries || []).some(function (e) { return e.id === rec.data.id; })) return false;
    state.entries.push(rec.data);
  } else if (rec.kind === 'cashbook') {
    if ((state.cashbook || []).some(function (e) { return e.id === rec.data.id; })) return false;
    state.cashbook.push(rec.data);
  } else if (rec.kind === 'customer') {
    if ((state.customers || []).some(function (c) { return c.id === rec.data.customer.id; })) return false;
    state.customers.push(rec.data.customer);
    for (const e of rec.data.entries || []) {
      if (!(state.entries || []).some(function (x) { return x.id === e.id; })) state.entries.push(e);
    }
  } else {
    return false;
  }
  state.deletedItems.splice(i, 1);
  return true;
}

// Permanently erase a soft-deleted record. Returns false when unknown.
export function purgeDeleted(state, deletedId) {
  const before = (state.deletedItems || []).length;
  state.deletedItems = (state.deletedItems || []).filter(function (d) { return d.id !== deletedId; });
  return state.deletedItems.length !== before;
}

export function loadState(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return emptyState();
    const s = emptyState();
    if (Array.isArray(parsed.customers)) s.customers = parsed.customers;
    if (Array.isArray(parsed.entries)) s.entries = parsed.entries;
    if (Array.isArray(parsed.cashbook)) s.cashbook = parsed.cashbook;
    if (Array.isArray(parsed.committees)) s.committees = parsed.committees;
    if (Array.isArray(parsed.deletedItems)) s.deletedItems = parsed.deletedItems;
    if (parsed.settings && typeof parsed.settings === 'object') {
      s.settings = Object.assign({}, s.settings, parsed.settings);
      // v2.1.2 settings had no user object — fill defaults, don't clobber.
      if (!parsed.settings.user || typeof parsed.settings.user !== 'object') {
        s.settings.user = emptyState().settings.user;
      }
    }
    // First-launch welcome: existing users (any ledger data at all) skip it;
    // a brand-new install (or an empty legacy store) sees the choice once.
    const hasData = s.customers.length > 0 || s.entries.length > 0
      || s.cashbook.length > 0 || s.committees.length > 0;
    if (typeof parsed.settings !== 'object' || typeof parsed.settings.welcomed !== 'boolean') {
      s.settings.welcomed = hasData;
    }
    ensureProfiles(s);
    return s;
  } catch (e) {
    return emptyState();
  }
}

export function saveState(storage, state) {
  try {
    syncBusinessSnapshot(state);
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

// ---- Totals ----
// Customer totals (all time): total udhaar, total cash received, balance.
export function customerTotals(entries, customerId) {
  let udhaar = 0;
  let cash = 0;
  for (const e of entries || []) {
    if (e.customerId !== customerId) continue;
    if (e.type === 'udhaar') udhaar += num(e.amount);
    else if (e.type === 'cash') cash += num(e.amount);
  }
  return { udhaar: udhaar, cash: cash, balance: udhaar - cash };
}

// Customer totals for one month ('YYYY-MM'): udhaar + cash given in that
// month. Balance is always the ALL-TIME remaining balance.
export function customerMonthTotals(entries, customerId, key) {
  let udhaar = 0;
  let cash = 0;
  for (const e of entries || []) {
    if (e.customerId !== customerId) continue;
    if (monthKey(e.date) !== key) continue;
    if (e.type === 'udhaar') udhaar += num(e.amount);
    else if (e.type === 'cash') cash += num(e.amount);
  }
  return { udhaar: udhaar, cash: cash };
}

// Dashboard: total udhaar = sum of positive customer balances;
// total dena = sum of |negative| balances (advance payments he owes);
// cash balance = cashbook in - out; today's entries.
export function dashboardTotals(state, today) {
  const t = today || todayISO();
  let totalUdhaar = 0;
  let totalDena = 0;
  for (const c of state.customers) {
    const b = customerTotals(state.entries, c.id).balance;
    if (b > 0) totalUdhaar += b;
    else if (b < 0) totalDena += -b;
  }
  const cb = cashbookTotals(state.cashbook);
  let todayUdhaar = 0;
  let todayCash = 0;
  let todayCount = 0;
  for (const e of state.entries) {
    if (e.date !== t) continue;
    todayCount++;
    if (e.type === 'udhaar') todayUdhaar += num(e.amount);
    else if (e.type === 'cash') todayCash += num(e.amount);
  }
  return {
    totalUdhaar: totalUdhaar,
    totalDena: totalDena,
    cashBalance: cb.balance,
    cashIn: cb.inTotal,
    cashOut: cb.outTotal,
    todayUdhaar: todayUdhaar,
    todayCash: todayCash,
    todayCount: todayCount,
  };
}

export function cashbookTotals(list) {
  let inTotal = 0;
  let outTotal = 0;
  for (const e of list || []) {
    if (e.type === 'in') inTotal += num(e.amount);
    else if (e.type === 'out') outTotal += num(e.amount);
  }
  return { inTotal: inTotal, outTotal: outTotal, balance: inTotal - outTotal };
}

// Entries for a customer, newest first, with optional month filter:
// 'all' | 'this' | 'last' (this month / last month).
export function customerEntries(entries, customerId, filter, now) {
  const key = filter === 'this' ? thisMonthKey(now) : filter === 'last' ? lastMonthKey(now) : null;
  const out = [];
  for (const e of entries || []) {
    if (e.customerId !== customerId) continue;
    if (key && monthKey(e.date) !== key) continue;
    out.push(e);
  }
  out.sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
  return out;
}

// Months present in a customer's entries, newest first ('YYYY-MM').
export function customerMonths(entries, customerId) {
  const set = {};
  for (const e of entries || []) {
    if (e.customerId !== customerId) continue;
    set[monthKey(e.date)] = true;
  }
  return Object.keys(set).sort().reverse();
}

// ---- Validation ----
// Returns an error key ('' = ok) for an udhaar/cash entry draft.
export function validateEntry(draft) {
  if (draft.type === 'udhaar') {
    if (!draft.item || !String(draft.item).trim()) return 'errItemRequired';
    if (!(num(draft.qty) > 0)) return 'errQtyRequired';
    if (!(num(draft.rate) > 0)) return 'errRateRequired';
    if (!draft.category) return 'errCategoryRequired';
  } else if (draft.type === 'cash') {
    if (!(num(draft.amount) > 0)) return 'errAmountRequired';
  } else {
    return 'errTypeRequired';
  }
  if (!draft.date) return 'errDateRequired';
  return '';
}

// Build a stored entry from a validated draft. Udhaar amount is always
// qty * rate (auto-calculated, never typed).
export function buildEntry(draft, customerId) {
  const e = {
    id: newId(),
    customerId: customerId,
    date: draft.date || todayISO(),
    type: draft.type,
    category: draft.type === 'udhaar' ? draft.category : null,
    item: draft.type === 'udhaar' ? String(draft.item).trim() : '',
    qty: draft.type === 'udhaar' ? num(draft.qty) : 0,
    rate: draft.type === 'udhaar' ? num(draft.rate) : 0,
    amount: draft.type === 'udhaar'
      ? Math.round(num(draft.qty) * num(draft.rate))
      : Math.round(num(draft.amount)),
    note: String(draft.note || '').trim(),
    createdAt: Date.now(),
  };
  return e;
}

// ---- PIN lock (local only) ----
// Simple non-crypto hash so the PIN is never stored in plain text.
// This is a local app lock, not bank-grade security.
export function hashPin(pin) {
  const s = String(pin || '');
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
}

export function pinMatches(pin, hash) {
  if (!hash) return false;
  return hashPin(pin) === hash;
}

// ---- BC (Committee) ----
// 'YYYY-MM' + n months -> 'YYYY-MM'
export function addMonths(key, n) {
  const y = parseInt(key.slice(0, 4), 10);
  const m = parseInt(key.slice(5, 7), 10) - 1 + n;
  const yy = y + Math.floor(m / 12);
  const mm = ((m % 12) + 12) % 12 + 1;
  return yy + '-' + String(mm).padStart(2, '0');
}

// Duration in months = target members, fixed at creation. LEGACY DATA: a
// committee created before the cap was enforced may already have MORE
// members than its target (e.g. 13 members in a 10-target BC). Duration is
// then the larger of the two, so it displays 13/13 — never 13/10.
export function bcDuration(bc) {
  const target = num(bc.targetMembers);
  return Math.max(target > 0 ? target : 0, (bc.members || []).length);
}

// Which cycle are we in? Cycle 0 = first full round of `duration` draws.
export function bcCycle(bc) {
  const d = bcDuration(bc);
  if (d <= 0) return 0;
  return Math.floor((bc.draws || []).length / d);
}

// Schedule months: from startMonth, (cycle + 1) * duration months, so the
// list always covers the current cycle plus any completed ones.
export function bcMonths(bc) {
  const d = bcDuration(bc);
  if (d <= 0) return [];
  const count = (bcCycle(bc) + 1) * d;
  const out = [];
  for (let i = 0; i < count; i++) out.push(addMonths(bc.startMonth, i));
  return out;
}

// Next month that still needs a draw (first scheduled month without one).
export function bcNextDrawMonth(bc) {
  const drawn = {};
  for (const dr of bc.draws || []) drawn[dr.month] = true;
  const months = bcMonths(bc);
  for (const m of months) if (!drawn[m]) return m;
  return null;
}

// Pot for one month = members x monthly amount.
export function bcPot(bc) {
  return (bc.members || []).length * num(bc.monthlyAmount);
}

// Members eligible for the next draw: no win yet in the CURRENT cycle.
export function bcEligible(bc) {
  const d = bcDuration(bc);
  const cycle = bcCycle(bc);
  const won = {};
  for (let i = cycle * d; i < Math.min((bc.draws || []).length, (cycle + 1) * d); i++) {
    won[bc.draws[i].winnerId] = true;
  }
  return (bc.members || []).filter(function (m) { return !won[m.id]; });
}

export function bcMonthWinner(bc, month) {
  for (const dr of bc.draws || []) {
    if (dr.month === month) {
      for (const m of bc.members || []) if (m.id === dr.winnerId) return m;
      return { id: dr.winnerId, name: '?' };
    }
  }
  return null;
}

export function bcIsPaid(bc, month, memberId) {
  for (const p of bc.payments || []) {
    if (p.month === month && p.memberId === memberId) return true;
  }
  return false;
}

export function bcPaidCount(bc, month) {
  let n = 0;
  for (const m of bc.members || []) if (bcIsPaid(bc, month, m.id)) n++;
  return n;
}

// Winners so far (member objects, in draw order).
export function bcWinners(bc) {
  const out = [];
  for (const dr of bc.draws || []) {
    const m = bcMonthWinner(bc, dr.month);
    if (m) out.push(m);
  }
  return out;
}

// Most recent draw (persisted), or null. The winner banner is derived from
// this — never from React local state — so it survives closing/reopening.
export function bcLastDraw(bc) {
  const draws = bc.draws || [];
  return draws.length ? draws[draws.length - 1] : null;
}

// Has this member already received the BC (in any draw)?
export function bcHasReceived(bc, memberId) {
  for (const dr of bc.draws || []) if (dr.winnerId === memberId) return true;
  return false;
}

// Has this member paid ANY installment (any month)?
export function bcHasPaidAny(bc, memberId) {
  for (const p of bc.payments || []) if (p.memberId === memberId) return true;
  return false;
}

// The month (YYYY-MM) this member won the BC, or null if not yet.
export function bcWinMonth(bc, memberId) {
  for (const dr of bc.draws || []) if (dr.winnerId === memberId) return dr.month;
  return null;
}

// Current collection month: the next month still needing a draw, or the
// last scheduled month once all are drawn.
export function bcCurrentMonth(bc) {
  const next = bcNextDrawMonth(bc);
  if (next) return next;
  const months = bcMonths(bc);
  return months.length ? months[months.length - 1] : bc.startMonth;
}

// Balance sheet for the History tab: everything collected (all ticked
// installments x monthly amount), everything distributed (draws x pot),
// and the cash still in hand.
export function bcBalanceSheet(bc) {
  const monthly = num(bc.monthlyAmount);
  let collected = 0;
  for (const p of bc.payments || []) collected += monthly;
  const distributed = (bc.draws || []).length * bcPot(bc);
  return { collected: collected, distributed: distributed, balance: collected - distributed };
}

// Member cap: never more members than targetMembers. Legacy BCs without a
// target (or with target 0) are uncapped.
export function bcCanAddMember(bc) {
  const target = num(bc.targetMembers);
  if (!(target > 0)) return true;
  return (bc.members || []).length < target;
}

// SAFETY LOCK: a member can NEVER be deleted once they have received
// their BC or paid any installment (edit name/phone only).
export function bcCanDeleteMember(bc, memberId) {
  return !bcHasReceived(bc, memberId) && !bcHasPaidAny(bc, memberId);
}

// Mutates bc: removes the member and their payment ticks. Returns false
// when the member already received the BC (blocked) or does not exist.
export function deleteBcMember(bc, memberId) {
  if (!bcCanDeleteMember(bc, memberId)) return false;
  const before = (bc.members || []).length;
  bc.members = (bc.members || []).filter(function (m) { return m.id !== memberId; });
  if (bc.members.length === before) return false;
  bc.payments = (bc.payments || []).filter(function (p) { return p.memberId !== memberId; });
  return true;
}

// Mutates bc: updates a member's name/phone. Returns false when the member
// does not exist or the new name is empty.
export function updateBcMember(bc, memberId, patch) {
  const m = (bc.members || []).find(function (x) { return x.id === memberId; });
  if (!m) return false;
  if (patch && patch.name !== undefined) {
    const name = String(patch.name).trim();
    if (!name) return false;
    m.name = name;
  }
  if (patch && patch.phone !== undefined) m.phone = String(patch.phone).trim();
  return true;
}

// BC hisaab summary — all derived from persisted data, so it survives
// reopening. Remaining draws = draws left in the current cycle (a full
// cycle's worth when the previous cycle just completed).
export function bcHisaab(bc) {
  const members = (bc.members || []).length;
  const pot = bcPot(bc);
  const d = bcDuration(bc);
  const drawn = (bc.draws || []).length;
  const inCycle = d > 0 ? drawn % d : 0;
  const remainingDraws = d > 0 ? (inCycle === 0 ? d : d - inCycle) : 0;
  return {
    members: members,
    winners: drawn,
    distributed: drawn * pot,
    pot: pot,
    remainingDraws: remainingDraws,
    remainingBalance: remainingDraws * pot,
  };
}

// ---- Printable receipt data (pure; currency comes from settings) ----
// Ahmed's receipt card: member, committee, month, amount (selected
// currency via fmtMoney — NEVER hardcoded "Rs"), status, date, remaining
// balance. All values real, from the store — nothing invented.
// kind: 'payment' (monthly installment) | 'winner' (BC received).
export function buildReceiptData(state, bc, member, month, kind) {
  const cur = (state.settings && state.settings.currency) || 'PKR';
  const isWinner = kind === 'winner';
  const amount = isWinner ? bcPot(bc) : num(bc.monthlyAmount);
  const paidMonths = (bc.payments || []).filter(function (p) { return p.memberId === member.id; }).length;
  const remainingMonths = Math.max(0, bcDuration(bc) - paidMonths);
  const hisaab = bcHisaab(bc);
  const remainingBalance = isWinner ? hisaab.remainingBalance : remainingMonths * num(bc.monthlyAmount);
  return {
    kind: isWinner ? 'winner' : 'payment',
    memberName: member.name,
    committeeName: bc.name,
    month: month,
    amount: amount,
    amountText: fmtMoney(amount, cur),
    currency: cur,
    date: todayISO(),
    status: isWinner ? 'received' : 'paid',
    remainingBalance: remainingBalance,
    remainingBalanceText: fmtMoney(remainingBalance, cur),
    remainingMonths: isWinner ? hisaab.remainingDraws : remainingMonths,
  };
}

// Ahmed's exact WhatsApp receipt format (wa.me/?text=).
export function receiptWhatsAppText(r) {
  return '*Hisab Khata Receipt*\nMember: ' + r.memberName
    + '\nCommittee: ' + r.committeeName
    + '\nAmount: ' + r.amountText
    + '\nStatus: ' + (r.kind === 'winner' ? 'BC Received' : 'Paid Successfully');
}

export function validateCommittee(draft) {
  if (!draft.name || !String(draft.name).trim()) return 'errNameRequired';
  if (!(num(draft.monthlyAmount) > 0)) return 'errAmountRequired';
  if (!draft.startMonth) return 'errDateRequired';
  return '';
}

export function buildCommittee(draft) {
  return {
    id: newId(),
    name: String(draft.name).trim(),
    monthlyAmount: Math.round(num(draft.monthlyAmount)),
    targetMembers: Math.max(2, Math.round(num(draft.targetMembers) || 0)),
    startMonth: draft.startMonth,
    createdAt: Date.now(),
    members: [],
    draws: [],
    payments: [],
  };
}

// ---- Backup export / import ----
export function validateImport(obj) {
  if (!obj || typeof obj !== 'object') return 'errBadFile';
  if (obj.app !== APP_NAME && obj.version !== 1 && !Array.isArray(obj.customers)) {
    return 'errBadFile';
  }
  if (!Array.isArray(obj.customers) || !Array.isArray(obj.entries) || !Array.isArray(obj.cashbook)) {
    return 'errBadFile';
  }
  return '';
}

export function buildExport(state) {
  return {
    app: APP_NAME,
    version: 1,
    exportedAt: new Date().toISOString(),
    customers: state.customers,
    entries: state.entries,
    cashbook: state.cashbook,
    committees: state.committees || [],
    settings: state.settings,
  };
}
