# Spec analysis

## Questions for the PO (prioritized)

1. **Payment failure and slow payments.** The payment processor can take several seconds. What should the UI show while waiting, and what should happen if it takes too long? If the user sees an error, can an order/payment already exist? Should retrying be safe (no double charge)?

2. **Stock limit: where is it enforced?** "Users can't buy more than the available stock": in the cart, at checkout, or both? Is the limit also enforced for the quantity already in the cart when the user adds the same product again, from the list or from the detail page?

3. **Does the cart reserve stock?** Should adding to the cart lower the stock other users see? Should removing items restore it? What happens if the stock drops while the item is in someone's cart?

4. **Card validation.** Only 16 digits, expiry and CVV? Is it acceptable to store or return the full card number? What should "My payments" show?

## Ambiguities found

- "Users can't buy more than the available stock": it does not say where it is enforced (UI, API or both), nor at which moment.
- "The cart persists even if the user closes the browser": no duration, no mention of guests vs logged-in users or of devices.
- "The discount is a percentage of the subtotal": no rounding rule, and no mention of what happens when quantities change after applying the code.
- "The payment is processed": no timeout, retry or partial-failure behavior is defined.

- The spec does not say whether stock is reserved by the cart or only discounted when the payment succeeds.

## Assumptions I make to move forward

- The server must enforce all business rules (stock, coupons, quantities), not only the UI.
- The stock limit applies in the cart and at checkout, counting the units already in the cart.
- A declined or failed payment must not create an order and must not reduce the stock.
- A successful payment must always show the order confirmation to the user, and retrying must not charge twice.
- One coupon per purchase also applies to the API; casing and spaces must not matter.
- Stock is only discounted when the order is created, not when the product is added to the cart. If the PO confirms that the cart reserves stock, the behavior I observed with the headphones would not be a bug.
- A user can only see their own orders and payments.
- Dates are stored in UTC and displayed in America/Argentina/Buenos_Aires.
- The confirmation email cannot be verified in this local environment, so it is not tested.
