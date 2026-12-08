# BNB GYM — Phase 2 Frontend Update

This archive contains an updated `src/` directory for the existing BNB GYM React/Vite project.

## Install
1. Back up your current project's `src/` folder.
2. Extract this archive.
3. Replace the existing `src/` folder with the one in this archive.
4. From the project root, run `npm run dev`.

## Included
- Invoice preview with a session-persistent invoice reference.
- Confirmed package prices: monthly EGP 200, half-month (15 days) EGP 150, private training for one month EGP 800.
- Vodafone Cash and InstaPay details with copy buttons.
- Receipt file validation: JPG/JPEG, PNG, PDF; maximum 5 MB.
- WhatsApp handoff containing invoice and payment details.
- Arabic and English interface text.

## Important limitations
This is a frontend-only phase. The invoice reference is generated in the browser and is NOT a server-issued accounting invoice. The selected receipt is validated in the browser but is NOT uploaded or saved to an admin dashboard. The WhatsApp message is prefilled, but the customer must attach the receipt manually in the WhatsApp chat.

Before real customer use, Phase 3 must implement Laravel endpoints, server-side validation, secure receipt storage, invoice records in MySQL, admin review, and server-side subscription activation. Never trust the browser-generated invoice number or file validation as authoritative.
