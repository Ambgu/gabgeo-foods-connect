# GABGEO FOOD CONNECT starter

Responsive React/Vite web app and installable-PWA starting point for the Victoria Island pilot.

Includes sample food catalogue, search/category filters, cart, checkout UI, both delivery choices (GABGEO rider or vendor delivery), and all three payment choices (cash on delivery, bank transfer, Paystack card).

IMPORTANT: This is a front-end prototype. Sample vendors, meals and prices are placeholders. Checkout does not create real orders or take payments. Before launch, add Supabase authentication, secure row-level policies, server-side order creation and price validation, Paystack server-side initialization and webhook verification, bank-transfer reconciliation, vendor/rider workflows, real vendor data, delivery fees and legal pages.

Setup on a computer:
1. Install Node.js.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your Supabase project URL and publishable key.
5. Run `npm run dev`.

Never place Supabase service-role or Paystack secret keys in frontend code.
