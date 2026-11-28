# AI usage

## Tools and models

- Claude (Anthropic), in the claude.ai chat, used throughout the whole challenge.
- No AI editor extension or agent: I ran everything myself (browser, DevTools, terminal, Playwright) and used Claude as an assistant in a separate chat.

## What I delegated to AI

- A first draft of `ANALYSIS.md` (PO questions, ambiguities, assumptions) from the spec, which I then reviewed.
- Console snippets to test the API (stock, coupons, checkout) and to read `data-testid` values with `findstr`.
- Drafts of the `BUGS.md` entries in the repo's format and skeletons of the Playwright tests.

## What I verified and how

- Every bug was reproduced by me in the app or with the API before reporting it.
- BUG-01: cart quantity above stock seen in the UI; then reproduced by a failing Playwright test (`Expected: <= 2, Received: 5`).
- BUG-02: the UI showed "We couldn't process your payment" while DevTools → Network showed `POST /api/checkout` = `201`; the debugger showed `AbortError`. 
- BUG-03: API call from the console with quantity = stock + 1 returned `201` and the stock became -1.
- BUG-04: `POST /api/coupons/validate` and `/api/checkout` with `FLOCK10` vs `flock10`: 10% vs 0%.
- BUG-05: reproduced in the UI (the last added product disappears after F5).
- Every test was run with `npx playwright test` and I checked that it fails for the right reason.

## What I discarded or corrected from the output, and why

- The message "no results found" when going back to the home page: I thought it was a bug, it was not. Discarded.
- The message "Only one coupon can be used per purchase": it is the expected behavior from the spec, not a bug.
- The first BUG-02 test bought 1 unit, so the total was below $100 and the test passed. I corrected it after reading the server code (4 s delay only when the total is above $100).
- The first BUG-01 wording mixed the cart limit with the payment error. I corrected it so each bug has a single cause (BUG-01 cart, BUG-02 payment, BUG-03 server).
- The test file was first created in `tests/tests/` by mistake; I moved it next to `helpers.ts`.
- I did not verify the confirmation email or dates in Argentina time (local environment); they are listed as questions/assumptions in `ANALYSIS.md`.

## Evidence

Links, exports or snippets of your sessions (you can add files to this folder).

These are excerpts of my sessions with Claude and what I verified myself:

- `session-api-console.png`: API call from the browser console with quantity above the stock. Claude suggested the snippet; I ran it and checked the `201` response and the negative stock myself (BUG-03).
- `session-cart-quantity.png`: cart quantity above the available stock (BUG-01), reproduced by me in the UI.
- `session-playwright-skeletons.png`: Claude's first skeletons of the Playwright tests. I completed them with the real `data-testid` values, ran them, and corrected the BUG-02 test, which passed at first because it bought a single unit.

Screenshots of the bugs themselves are in `../evidence/`.

![API call from the console](session-api-console.png)
![Cart quantity above stock](session-cart-quantity.png)
![Playwright test skeletons](session-playwright-skeletons.png)