# JITTOK admin setup and release checklist

The code now permits admin access only to **jittokofficial@gmail.com** with verified Firebase email ownership. The same check is in the application and `firestore.rules`. The application check alone does not secure Firestore: the rules must also be published.

## Before publishing

1. In Firebase Authentication for project `jittok-e6ab1`, confirm that the existing owner account uses exactly `jittokofficial@gmail.com`. Keep the password private. Sign in at `/admin`; if verification is needed, use **Send verification email**, complete the email link, then sign in again. Do not publish the rules until this account can authenticate with a verified email.
2. The app uses the named Firestore database **`default`**, not **`(default)`**. Select that database in Firebase Console. Save a copy of its existing rules before replacing them.
3. Inspect existing product documents. Every customer-visible product must explicitly have `status: "published"` or `status: "sold-out"`. Older documents without a status are excluded from the new public query. In the admin product list, select and publish only the products intended to be public; do not mass-publish unreviewed drafts. Review any document missing `createdAt` directly in Firebase Console, because the admin list sorts on that field.
4. Use the Rules Playground or an emulator to test the rule cases below. Local unit tests use mocked services; they do not prove deployed Firestore enforcement.
5. Deploy the updated website and publish `firestore.rules` together. In Firebase Console, use the Rules tab for database `default`, paste this repository's rules, and publish after checking the target. With an authenticated Firebase CLI, `firebase deploy --only firestore:rules --project jittok-e6ab1` uses the database mapping in `firebase.json`. Deploy **rules only**; this change does not require replacing any existing indexes.

## Rule cases to verify

| Caller and action | Expected result |
| --- | --- |
| Signed out: read a published or sold-out product | Allowed |
| Signed out: list products constrained to published/sold-out | Allowed |
| Signed out: read draft/archived product or list all products | Denied |
| Signed out: create/update/delete product or edit homepage | Denied |
| Another signed-in account: admin writes or order reads | Denied |
| Owner email with `email_verified: false`: admin access | Denied |
| Verified owner: product/homepage writes and order reads/updates | Allowed |
| Customer: create a valid new cart/product-page enquiry with server timestamps | Allowed |
| Customer: create enquiry with confirmed status, extra privileged fields, or inconsistent total | Denied |
| Customer: read, update, or delete an order | Denied |

After release, test storefront search, collection pages, product links, and cart enquiry creation while signed out. Test the owner login and a different test account separately. Use a staging database for mutation tests where possible.

## Using the controls

- **`/admin/dashboard`:** new orders and quick links.
- **`/admin/orders`:** confirm, send and track orders, with ready-written customer messages. Marking a refund does not send money.
- **`/admin/products`:** add, edit, hide, show, duplicate or delete shirts; photos, price and stock per size. The starting shirts in `src/data/drop.ts` can be hidden but not deleted; the first edit saves a copy in Firestore. Stock is not lowered automatically by orders.
- **`/admin/categories`:** which shirts belong to each collection.
- **`/admin/homepage`:** photos, words and shirts of each home page section, and which sections show. The old `/admin/content` address leads here.
- **`/admin/contact`:** email, phone, WhatsApp, Instagram, Facebook and location, used across the site.
- **`/admin/texts`:** About, delivery, exchange, care, size and Google texts.
- **`/admin/payment`:** COD, its charge, and prepaid details.
- **`/admin/profit`:** private costs and profit.
- **`/admin/setup`:** checks whether the Firebase rules are published, and copies them for pasting.

Photo uploads now require the signed-in owner. There is no Razorpay integration and no automatic email.

## Local checks

```powershell
node --test tests/approved-features.test.mjs
node node_modules/typescript/bin/tsc --noEmit --incremental false
npm run build
```

The tests cover owner authentication, sign-out races, public query restrictions, optional-field clearing, bulk update limits, safe draft duplication, launch boundaries, JSON-LD escaping, and spreadsheet export safety. A production build needs network access for the existing Google Fonts setup.
