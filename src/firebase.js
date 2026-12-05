// Hisab Khata — Firebase Google Sign-In (live project, wired 2026-12-05).
//
// Firebase project "Hisab Khata" (hisab-khata-898a2), Spark plan (free),
// created under silkylineai@gmail.com. Google sign-in provider ENABLED
// (support email silkylineai@gmail.com). Web app "Hisab Khata Web"
// registered. Google Analytics OFF.
//
// This is a Firebase WEB client config: the apiKey is a public client
// identifier by design (restricted by Firebase console settings) and is
// meant to ship in the app — it is NOT a secret.
//
// ONE SETUP STEP — DONE 2026-12-05 (verified in the Firebase console):
//   Authentication -> Settings -> Authorized domains -> dilbar121212.github.io
//   was ADDED (listed as a Custom domain). Without it, Google sign-in
//   on the website fails. (firebaseapp.com + localhost are authorized
//   by default.)
//
// HONEST LIMITS (do not hide these):
// - signInWithRedirect is the primary flow for the APK WebView, but Google
//   sign-in inside a WebView is fragile: the redirect may not return cleanly
//   to file:// (Firebase does not accept file:// as an authorized domain),
//   so the APK flow may fail even with correct keys. The web version
//   (GitHub Pages, https) uses the same redirect and works when the domain
//   is authorized; signInWithPopup is the fallback there.
// - Failures NEVER wipe data: the app stays in local mode, shows a clear
//   message, and the user can retry. Google sign-in is only claimed to
//   work after Ahmed tests it on his own phone.
import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, getRedirectResult, onAuthStateChanged,
  signInWithPopup, signInWithRedirect, signOut,
} from 'firebase/auth';

// ---- LIVE Firebase project "Hisab Khata" (hisab-khata-898a2) ----
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAEgD0_9WkQVZUwx_0F4pFSggf9ReA7YzU',
  authDomain: 'hisab-khata-898a2.firebaseapp.com',
  projectId: 'hisab-khata-898a2',
  storageBucket: 'hisab-khata-898a2.firebasestorage.app',
  messagingSenderId: '1080446850219',
  appId: '1:1080446850219:web:a655c3180d238af12493ee',
};

export function isFirebaseConfigured() {
  const c = FIREBASE_CONFIG;
  if (!c) return false;
  return Boolean(c.apiKey && !String(c.apiKey).startsWith('YOUR_')
    && c.projectId && !String(c.projectId).startsWith('YOUR_')
    && c.appId && !String(c.appId).startsWith('YOUR_'));
}

let app = null;
let auth = null;

// Returns the Firebase Auth instance, or null when the config is still a
// placeholder. Never throws — callers treat null as "local mode only".
export function getFirebaseAuth() {
  if (!isFirebaseConfigured()) return null;
  try {
    if (!app) {
      app = initializeApp(FIREBASE_CONFIG);
      auth = getAuth(app);
    }
    return auth;
  } catch (e) {
    return null;
  }
}

// Start Google sign-in. Redirect first (works on the hosted website and is
// the flow that can return to the APK WebView); if the redirect call itself
// fails, fall back to a popup (web only). Resolves when the flow STARTED
// (redirect) or COMPLETED (popup); the actual user arrives via
// handleRedirectResult / onAuthStateChanged. Rejects with a short error
// string the UI can show.
export async function signInWithGoogle() {
  const a = getFirebaseAuth();
  if (!a) throw new Error('not-configured');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithRedirect(a, provider);
    return 'redirect-started';
  } catch (e) {
    // Redirect cannot start (e.g. file:// origin, blocked popup/redirect).
    // Try the popup flow — works on the hosted website.
    try {
      const res = await signInWithPopup(a, provider);
      return res.user || null;
    } catch (e2) {
      throw new Error('google-failed');
    }
  }
}

// Call once on app start (when configured): resolves the redirect result
// and subscribes to auth-state changes. `onUser` receives a plain user
// object { uid, displayName, email, photoURL } or null on sign-out.
// Returns an unsubscribe function (no-op when not configured).
export function watchGoogleUser(onUser) {
  const a = getFirebaseAuth();
  if (!a || typeof onUser !== 'function') return function () {};
  getRedirectResult(a).then(function (res) {
    if (res && res.user) onUser(plainUser(res.user));
  }).catch(function () { /* redirect result missing/expired: ignore */ });
  return onAuthStateChanged(a, function (u) {
    onUser(u ? plainUser(u) : null);
  });
}

function plainUser(u) {
  return {
    uid: u.uid || '',
    displayName: u.displayName || '',
    email: u.email || '',
    photoURL: u.photoURL || '',
  };
}

// Sign out of Google only. Local ledger data is untouched (handled in
// store.js signOutToLocal). Resolves even when not configured.
export async function signOutGoogle() {
  const a = getFirebaseAuth();
  if (!a) return;
  try { await signOut(a); } catch (e) { /* already signed out */ }
}
