# Hisab Khata — حساب کھاتہ (Android)

An offline-first Pakistani khata, cashbook, collections, and BC / committee manager built natively for Android with **Kotlin**, **Jetpack Compose**, **Material 3**, and **Room**.

**All data stays strictly on your device** in local SQLite storage—no external servers, no tracking, and full JSON backup export/import support.

## Core Features

- **Trilingual & RTL/LTR Support** — Full Urdu (RTL), Roman Urdu (LTR), and English (LTR) with instant 3-segment header and welcome switching.
- **Multi-Business Profiles & Local PIN Lock** — Manage separate ledgers per shop, switch or create businesses from the top bar, and optionally secure access with a 4-digit PIN lock.
- **Customer Ledger (Khata)** — Summary totals, search, sorting, balance filters, itemized credit entries (`Electronics`, `Kirana`, `General` with presets and `qty × rate` auto-total), chronological running balances, month filters, PDF export, WhatsApp statements, and a soft-delete recycle bin.
- **Cashbook & Collections (Wasooli)** — Track cash inflows/outflows with categories and daily totals, plus prioritized collection reminders via WhatsApp.
- **BC / Committee Manager** — Create committees, track monthly installments, animate a fair lucky draw wheel per cycle with confetti and winner cards, view/print emerald receipts, and inspect monthly balance sheets.
- **Visiting Cards & Backups** — Generate themed storefront visiting cards as high-resolution PNGs, pick a profile avatar with Android Photo Picker, and export/import full JSON backups.

## Tech Stack

- Kotlin + Jetpack Compose + Material 3
- Room SQLite (`hisab_khata.db`) + Coroutines / Flow + `kotlinx.serialization`
- Android PrintManager (PDF) & FileProvider (PNG / Share intents)
