# Domus — Personal Home Management Web Application

A zero-budget, responsive, client-side web application for two co-owners to manage interactive floor plans, furniture & installment expenses (*rate*), renovation logs, $m^2$-based energy estimates, property acquisition, mortgage amortization, and Google Drive documents — backed exclusively by **Google Sheets API v4** and **Google OAuth 2.0**.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. You can immediately click **Explore Interactive Demo Mode** to test the floor plan canvas, zone drawing, room drawer, financial ledger, mortgage schedule, document vault, and AI exports with pre-loaded sample data.

## Connecting Your Live Google Sheet (Zero-Budget Setup)

1. **Create a private Google Sheet** and share it with **Editor** access to both co-owners' Google accounts. Copy its `<SPREADSHEET_ID>` from the URL (`https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).
2. **Create a free Google Cloud OAuth 2.0 Client ID**:
   - In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable the **Google Sheets API**.
   - Configure the **OAuth Consent Screen** as **External (Testing)** and add both co-owners' Gmail addresses as **Test Users** (this also protects your app at the Google OAuth layer!).
   - Under **Credentials → Create Credentials → OAuth Client ID → Web application**, add your origin (e.g., `http://localhost:5173` and/or your GitHub Pages / Netlify / Cloudflare Pages URL) to **Authorized JavaScript origins**.
3. **Configure the app** either via `.env` (copy `.env.example` to `.env`) or directly in the Sign-In page's **Google OAuth & Spreadsheet Configuration** panel:
   - `VITE_GOOGLE_CLIENT_ID`
   - `VITE_GOOGLE_SPREADSHEET_ID`
   - `VITE_ALLOWED_EMAILS` (comma-separated co-owner emails)
4. **Sign in with Google** and go to **Sheets & Settings → Initialize Tabs** to automatically create all 8 tabs and header rows.

See [GOOGLE_SHEETS_SCHEMA.md](./GOOGLE_SHEETS_SCHEMA.md) for the complete 8-tab database schema.

## Production Build

```bash
npm run build
```

Deploy the static `dist/` folder for free on **GitHub Pages**, **Cloudflare Pages**, **Netlify**, or **Vercel**.
