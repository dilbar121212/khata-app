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
// - POPUP flow (v3.0.2, per Ahmed's spec): Google sign-in now uses
//   signInWithPopup, opened by the APK wrapper as an in-app popup window
//   (WebChromeClient.onCreateWindow). signInWithRedirect was REMOVED from
//   the login path — it broke when the redirect returned from Chrome to
//   the APK (v3.0.0 bug), and the v3.0.1 in-WebView redirect was replaced
//   by this popup flow on Ahmed's instruction.
// - Google sign-in inside a WebView is still fragile: Google can refuse
//   it ("disallowed_useragent") despite the desktop-Chrome user agent.
//   The phone test on Ahmed's device is the real proof.
// - getRedirectResult is KEPT in watchGoogleUser as a harmless safety
//   net: it resolves null when there is no in-flight redirect, and it
//   catches a stale redirect left over from the v3.0.1 build.
// - Failures NEVER wipe data: the app stays in local mode, shows a clear
//   message, and the user can retry. Google sign-in is only claimed to
//   work after Ahmed tests it on his own phone.
import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, getRedirectResult, onAuthStateChanged,
  signInWithPopup, signOut,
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

// Start Google sign-in — POPUP flow only (v3.0.2). The APK wrapper opens
// the popup as an in-app window (WebChromeClient.onCreateWindow), so the
// login never leaves the app and never opens external Chrome. Resolves
// with the signed-in user; the UI also learns about it via
// onAuthStateChanged in watchGoogleUser. Rejects with a short error
// string the UI can show. signInWithRedirect is NOT used anywhere in
// the login path anymore (it broke returning from Chrome to the APK).
export async function signInWithGoogle() {
  const a = getFirebaseAuth();
  if (!a) throw new Error('not-configured');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const res = await signInWithPopup(a, provider);
    return res.user || null;
  } catch (e) {
    throw new Error('google-failed');
  }
}

// Call once on app start (when configured): resolves any stale redirect
// result (safety net only — the login path is popup now) and subscribes
// to auth-state changes. `onUser` receives a plain user object
// { uid, displayName, email, photoURL } or null on sign-out.
// Returns an unsubscribe function (no-op when not configured).
export function watchGoogleUser(onUser) {
  const a = getFirebaseAuth();
  if (!a || typeof onUser !== 'function') return function () {};
  getRedirectResult(a).then(function (res) {
    if (res && res.user) onUser(plainUser(res.user));
  }).catch(function () { /* no in-flight redirect: ignore */ });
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
