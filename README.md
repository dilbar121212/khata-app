# Hisab Khata — حساب کھاتہ

A professional Pakistani khata / udhaar ledger app for shopkeepers. Urdu-first with English toggle. **All data stays only on the device** (localStorage) — no server, no account, no tracking, no ads. That is what makes it Play Store safe: Data Safety = "no data collected".

Live: https://dilbar121212.github.io/khata-app/

## Features (v1.0.0)

- **Dashboard** — total udhaar, total dena, cash balance, today's entries
- **Khata (customers)** — per-customer ledger with **itemized udhaar**: item name, category (Electronics / Kirana / General), quantity × rate = auto total, cash received, running balance
- **Category-wise items** — Electronics has a preset list (Mobile, Laptop, TV, Fridge, Fan, Washing Machine + Other); Kirana has presets (Chawal, Cheeni, Aata, Ghee, Daal, Chai Patti + Other); General is free text
- **Month-wise recovery** — per-customer "this month" udhaar / cash / remaining balance, ledger month filter (All / This month / Last month), date + month on every entry
- **Cashbook** — cash in / out with category, daily totals
- **Wasooli** — pending customers sorted by amount, "Yaad dilao" opens WhatsApp (`wa.me/?text=`, no number hardcoded)
- **BC / Committee** — create a BC (name, monthly amount, member count 10/20/30/custom, start month; duration = members in months), add members, spin a visual wheel each month (fair draw: each member wins at most once per cycle), monthly record with winner + pot + per-member payment ticks. Local only in v1 — online BC (Firebase sync) is v2, not built here.
- **Customer statement** — shareable via WhatsApp as text
- **Backup** — export all data as JSON, import/restore from JSON
- **App lock** — optional 4-digit PIN (hashed, local only; forgot-PIN wipe after confirmation)
- **Settings** — Urdu/English toggle, business name, visiting card, privacy policy, about

## Tech

React 19 + Vite. `npm install && npm run build` → `dist/` (base `./`, works on GitHub Pages and as a `file://` asset in the Android wrapper).

## Android

Wrapper in `../khata-app-android` (manual aapt2/d8 build, same pattern as Loungeo/Ramzan). Signed with the shared Silkyline Studio release keystore. Package `com.silkyline.khata` (unchanged — updates keep working), versionCode 4, versionName 2.0.0, targetSdk 34.

## Privacy

See [public/privacy.html](public/privacy.html) (also inside the app). Contact: silkylineai@gmail.com
