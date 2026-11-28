# Bugs found

Copy the block below for each bug. Sort them by priority (most important first).

---

## BUG-01 — Short, descriptive title

- **Source:** user report N / found by me
- **Type:** UI / Logic / Integration / Data / Security
- **Severity:** Critical / High / Medium / Low
- **Priority:** P1 / P2 / P3 — and why
- **Preconditions:**
- **Steps to reproduce:**
  1.
- **Expected result:**
- **Actual result:**
- **Evidence:** screenshot, request/response, video (optional)
- **Automated test:** `tests/...` (if any)
- **Root cause in the code (optional):**

## BUG-02 — Checkout shows "We couldn't process your payment" but the payment succeeds

- **Source:** user report 1 ("it says it failed, but I still got charged")
- **Type:** Integration
- **Severity:** Critical — the user is charged while the UI says the payment failed, and may retry and be charged twice.
- **Priority:** P1 — it involves money and breaks trust; it affects every checkout slower than the front-end timeout.
- **Preconditions:** logged in as Ana; data reset; cart with 1 unit of a product with stock; card 4242424242424242.

- **Steps to reproduce:**
  1. Go to checkout with the cart from the preconditions.
  2. Fill in shipping name and address, and the card number.
  3. Confirm the payment and wait.
  4. Check GET /api/orders and GET /api/payments.
- **Expected result:** the UI shows the order confirmation, and exactly one order and one payment exist.
- **Actual result:** the UI shows "We couldn't process your payment. Please try again." while POST /api/checkout returns 201 Created. The new order and payment exist in /api/orders and /api/payments. 
 
- **Evidence:** evidence-bug-02-ui.png (error message), evidence-bug-02-network.png (201), evidence-bug-02-debugger.png (AbortError)
- **Automated test:** `tests/cart-and-checkout.spec.ts` — `[BUG-02] a successful payment shows the order confirmation`
- **Root cause in the code (optional):**  `PAYMENT_TIMEOUT_MS = 3000` in `app/web/src/pages/Checkout.tsx` (line 8) is passed as `timeoutMs` to `api()`, which aborts the request with an AbortController (`app/web/src/api.ts`, line 9). The payment simulator in `app/server/api.ts` (line 185) waits 4000 ms when `total > 100` (700 ms otherwise). For orders above $100 the client aborts after 3 s, before the server answers, and shows a payment error, but the server still completes the order and the payment.

## BUG-03 — Checkout accepts quantities above the available stock and leaves negative stock

- **Source:** found by me
- **Type:** Logic / Data
- **Severity:** Critical (the shop sells units it does not have; inventory becomes negative)
- **Priority:** P1 — orders that cannot be fulfilled and corrupted stock data; the server must enforce the rule even if the UI fails.
- **Preconditions:** logged in as Ana; data reset (`npm run reset`); cart total **above $100** (e.g. 3 units of "Bluetooth headphones" at $49.99 = $149.97, within stock); card 4242424242424242. With totals of $100 or less the bug does not occur.
- **Steps to reproduce:**
  1. Log in as Ana.
  2. Send POST /api/checkout with `items: [{ productId: 8, quantity: 3 }]`, no coupons, any shipping data and card 4242424242424242.
  3. Check GET /api/products/8.
- **Expected result:** `409` (out of stock, as documented in docs/API.md), no order created, stock unchanged (2).
- **Actual result:** `201 Created`, an order for 3 units (total 387) is created and the stock becomes -1. The product page then shows a negative available stock. With totals of $100 or less the payment responds in 700 ms and works correctly."
- **Evidence:** evidence-bug-03-console.png
- **Automated test:** `tests/cart-and-checkout.spec.ts` — `[BUG-03] checkout rejects a quantity above the available stock`
- **Root cause in the code (optional):** the checkout handler in `app/server/api.ts` does not seem to validate the requested quantity against the stock. Not confirmed yet.

## BUG-04 — Coupon codes are case-sensitive: lowercase codes are accepted with a 0% discount

- **Source:** user report 2 ("the discount code is accepted but the price doesn't change")
- **Type:** Logic
- **Severity:** High (the user believes a discount was applied, but the price does not change)
- **Priority:** P2 — coupons drive conversion, the spec explicitly requires case-insensitive codes, and the user gets no error message.
- **Preconditions:** logged in as Ana; cart with at least one product.
- **Steps to reproduce:**
  1. Open the cart.
  2. Type `flock10` (lowercase) in the discount code field and click Apply.
  3. Check the message and the Discount and Total lines.
  4. API: POST /api/coupons/validate with `{ "code": "flock10" }`.
- **Expected result:** `flock10`, `Flock10` and `FLOCK10` behave the same: "applied (10%)", Discount = 10% of the subtotal.
- **Actual result:** the UI shows "Coupon flock10 applied (0%)", Discount stays at $0.00 and Total equals the subtotal. The API returns `200 { "code": "flock10", "percent": 0 }`, while `FLOCK10` returns `percent: 10`. Spaces around the code are handled correctly (` FLOCK10 ` returns 10). Checkout confirms it: POST /api/checkout on a $8.35 subtotal returns `discount: 0.84, total: 7.51` with `FLOCK10` but `discount: 0, total: 8.35` with `flock10`, so the user is charged the full price after seeing the coupon as applied.
- **Evidence:** evidence-bug-04-coupon.png (cart) and evidence-bug-04-console.png (API responses)
- **Automated test:** `tests/cart-and-checkout.spec.ts` — `[BUG-04] coupon validation is case-insensitive (API)` (UI).
- **Root cause in the code (optional):** the coupon lookup in `app/server/api.ts` does not normalize the case of the code (it trims spaces but does not uppercase it) and falls back to 0% instead of returning 404. Not confirmed yet.

## BUG-01 — Cart accepts more units than the available stock

- **Source:** found by me
- **Type:** Logic
- **Severity:** High (the spec's stock rule is not enforced in the cart; Critical if checkout also accepts the quantity, see note)
- **Priority:** P2 — customers can build orders that cannot be fulfilled, and the cart ends up in an inconsistent state, but it is not a data-loss or double-charge issue.
- **Preconditions:** logged in as Ana (ana@shopnow.test); data reset (`npm run reset`); product "Bluetooth headphones" with stock = 3.
- **Steps to reproduce:**
  1. Open the product list (or the product detail page) and find "Bluetooth headphones" (stock 3).
  2. Click "Add to cart" repeatedly, 16 times in total.
  3. Open the cart and check the quantity.
  4. Click "+" on that item, then click "-".
- **Expected result:** the quantity can never exceed the available stock (3); further additions are blocked and the user sees a message.
- **Actual result:** the cart accepts and displays 16 units. The limit is only applied when the user changes the quantity manually: "+" is blocked, and "-" jumps back to 3.
- **Evidence:** evidence-bug-01-cart.png
- **Automated test:** `tests/cart-and-checkout.spec.ts` — `[BUG-01] cart quantity never exceeds the available stock`
- **Root cause in the code (optional):** not investigated yet.

**Note:** I assume the limit must be enforced in the cart (UI) and also on the server. Result of POST /api/checkout with quantity > stock: [409 / 201]. If it returns 201, this must be reported as a separate Critical bug (checkout sells stock that does not exist).








## BUG-05 — The last product added to the cart disappears after reloading the page

- **Source:** user report 3 ("some things disappear from my cart when I reload the page")
- **Type:** Logic / Data
- **Severity:** High (the spec says the cart persists; the user loses an item they chose and may not notice)
- **Priority:** P2 — direct lost sales, but there is no money or stock corruption, and the user can add the item again.
- **Preconditions:** logged in as Ana; data reset; empty cart.
- **Steps to reproduce:**
  1. From the product list, add product A ("Mechanical keyboard") to the cart.
  2. Add product B ("Basic T-shirt") to the cart.
  3. Open the cart: both products are listed.
  4. Reload the page (F5).
- **Expected result:** both products are still in the cart after the reload (the spec says the cart persists).
- **Actual result:** the last product added ("Basic T-shirt") disappears. 
- **Evidence:** evidence-bug-05-before.png and evidence-bug-05-after.png
- **Automated test:** `tests/cart-and-checkout.spec.ts` — `[BUG-05] the cart keeps the last added product after reloading the page`
- **Root cause in the code (optional):** not investigated yet.