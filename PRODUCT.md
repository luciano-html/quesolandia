# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript + Tailwind, Supabase (Postgres, Auth, RLS, RPC), PWA with Dexie (IndexedDB) + Serwist for offline. Local development first (Supabase local), deploy later. Screens are designed in OpenPencil before implementation.

## Users

- **Primary: the owner and family**, who run the counter themselves. Comfortable with a PC; what they want is speed. Standing at the counter, scanning with a USB barcode reader (acts as a keyboard), serving a queue of neighborhood customers.
- **Cashier role** exists for any employee: sells, opens/closes the till, gives credit, voids sales, adds products.
- **Owner on the phone**: checks stock, sales and alerts remotely (read-mostly, responsive).

## Product Purpose

Management system for Quesolandia, a fiambrería (cold cuts and cheese counter) that also works as a small grocery: bread, cookies, dairy, soft drinks. Sell fast with a barcode scanner, deduct stock automatically, warn about low stock and upcoming expirations, record supplier deliveries, keep a credit ledger ("fiado"), see sales history and profit, and close the till daily. Success: a sale takes seconds, the till balances without manual math, and the owner knows what to reorder.

## Positioning

Built for one specific counter, not a generic POS: weight-sold cold cuts (grams typed, price rounded to $10), short internal codes and quick buttons for unbarcoded items (loose bread, cuts), neighborhood credit with per-customer limits, and selling that keeps working when the internet drops.

## Operating Context

- One till, one PC with monitor + keyboard + USB barcode scanner. Keyboard-first; mouse optional.
- Payment media: cash (with change), Mercado Pago posnet (charged on the device, only recorded in the system), bank transfer, fiado. Split payments allowed.
- Daily ritual: open till with starting cash → sell, record withdrawals/expenses → count cash at close and compare with expected.
- Supplier deliveries scanned in with quantity, cost and optional expiry date.
- Offline: selling, voiding, till open/close/movements, fiado payments and product creation work offline and sync later.
- Language: Spanish (Argentina, voseo). Currency ARS.

## Capabilities and Constraints

Modules: Inicio (alerts + day summary), Caja (POS), Productos y stock, Ingresos de mercadería, Fiado, Historial y reportes, Cierre de caja.
Business rules: weight price rounded to $10; selling at zero stock allowed with a warning (stock goes negative); per-product minimum stock; expiry warning 5 days ahead; suggested price keeps margin when cost rises (owner decides); discount on total in $ or %; void requires reason and restores stock; fiado limit warns when exceeded.
Out of v1: printed ticket, Mercado Pago API integration, electronic invoicing, supplier accounts payable, FIFO lots, WhatsApp/email alerts, multiple tills, connected scale.
Client-facing scope document: `docs/quesolandia-que-hace-el-sistema.pdf`.

## Brand Commitments

No existing logo or brand colors. Binding constraint chosen with the user and already shown to the client: **one accent color per module** — Inicio neutral, Caja green, Productos blue, Ingresos amber, Fiado plum, Historial violet, Cierre terracotta — with **red reserved exclusively for alerts**.

## Evidence on Hand

No real product catalog, customers or sales data yet. Do not fabricate brand assets; demo data must look plausible for an Argentine fiambrería but is clearly demo.

## Product Principles

1. **The sale never stops.** No flow blocks a sale: warn, record, fix later.
2. **Minimum cognitive load.** The same thing is always in the same place; the next action is obvious; one primary action per screen.
3. **Keyboard first at the counter.** Every Caja action reachable without the mouse; the scan field is always ready.
4. **Color tells you where you are, red tells you something is wrong.** Module color orients; it never carries alert meaning.
5. **Money is exact and legible.** Totals, change and differences are the largest, clearest numbers on screen.
