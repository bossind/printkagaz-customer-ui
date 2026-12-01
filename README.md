# PrintKagaz Customer Website — Preview Prototype

Mobile-first customer-facing preview for the agreed PrintKagaz flow.

## Included in this preview
- Shop-branded customer landing page and sponsored banner slot.
- Multi-file JPG/PNG upload and camera capture input.
- PDF import into page thumbnails (up to 40 pages per PDF, 25 MB per file) using PDF.js.
- Full-page PDF preview, page selection/removal, and A4 editor.
- Automatic content-boundary crop detection with manual crop amount controls.
- Image positioning, sizing, rotation, zoom, fit, undo, and A4 preview.
- 1-up, two-image top/bottom, and auto-grid layouts.
- Print colour, single/duplex choice, copies, demo price estimate, and UPI/Cash selection.
- Customer-only order review and pending tracking screen. No shopkeeper approval controls are exposed on the customer website.

## Important: prototype, not production
This GitHub Pages site is a static UI prototype. It does **not** connect to the live PrintKagaz Firebase/Cloud Functions backend, a shop-specific permanent QR URL, live shop profile/prices, UPI app/deep-link payment, Telegram approval, live order status polling, private PDF storage, or print queue. The Pay Now and payment-claim controls are demonstration-only. The tracking screen remains pending because there is no backend status source in this repository.

The editor currently previews layout in a browser canvas; it does not produce the final production-ready A4 PDF or send files to a printer. PDF pages are rasterized for this demo. Automatic crop is a heuristic content-boundary detector and needs manual review for difficult photos. The demo price is illustrative, not authoritative.

Do not use this preview to take real customer payments or real print orders. Production integration must use the existing PrintKagaz backend's server-authoritative quote/order/payment/Telegram/document/print endpoints; do not put shop UPI IDs, secrets, or privileged approval actions in this public frontend.

## Validation
The GitHub Actions workflow runs a Node-based HTML/JavaScript integrity check and a headless Chromium mobile smoke test before deploying GitHub Pages. The browser test uses a mocked PDF renderer and synthetic files; it does not prove production backend or real UPI/Telegram integration.
