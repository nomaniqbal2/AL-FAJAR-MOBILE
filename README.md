# AL FAJAR MOBILE — Desktop App Starter

A Windows desktop application starter built with Electron, HTML, CSS, JavaScript and SQLite.

## Requirements
- Windows 10/11
- Node.js LTS (includes npm)
- Internet connection for the first dependency installation

## Run locally
1. Install Node.js LTS from https://nodejs.org/
2. Extract this project folder.
3. Open PowerShell or Terminal inside the project folder.
4. Run:

```bash
npm install
npm start
```

## Build Windows installer

```bash
npm run dist
```

The installer will be generated in the `release` folder.

## Local data
SQLite database is stored in Electron's application userData folder, not inside the installation folder. Uninstalling or updating the app may leave user data in place; always keep external backups.

## Current starter functionality
- Electron desktop window with secure preload bridge.
- SQLite database initialization.
- Dashboard values from local database.
- Add and list products.
- Add and list customers.
- Single-product sale flow with stock deduction.
- Sales history.
- Light/Dark theme preference.

## Not yet implemented
- Multi-item POS cart and complete invoice/receipt print pipeline.
- Thermal printer device integration and tested 58mm/80mm layouts.
- Full customer/supplier ledgers and payment allocation.
- Full mobile IMEI/dual-IMEI and PTA workflows.
- Purchase, returns, repair management, expenses and complete accounting.
- Google Drive OAuth, scheduled backups and restore.
- Complete Urdu localization and RTL layout.
- Product images, barcode scanner and reports.
- Automated test suite and signed production installer.

This is Phase 1 starter code, not a finished production accounting system. Test with demo data before using it for real shop transactions.
