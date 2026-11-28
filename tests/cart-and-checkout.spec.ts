import { test, expect } from "@playwright/test";
import { resetData, login, USERS } from "./helpers";

test.beforeEach(async ({ request }) => {
  await resetData(request);
});

test("[BUG-01] cart quantity never exceeds the available stock", async ({ page, request }) => {
  await login(page, USERS.ana);

  // product with the lowest positive stock, so we don't need many clicks
  const products = await (await request.get("/api/products")).json();
  const product = products
    .filter((p: { stock: number }) => p.stock > 0)
    .sort((a: { stock: number }, b: { stock: number }) => a.stock - b.stock)[0];

  await page.getByTestId("nav-products").click();

  // add from the catalog more times than the available stock
  for (let i = 0; i < product.stock + 3; i++) {
    await page.getByTestId(`quick-add-${product.id}`).click();
  }

  await page.getByTestId("nav-cart").click();
  const qty = Number(
    await page.getByTestId(`cart-qty-${product.id}`).evaluate((el: any) => el.value ?? el.textContent)
  );

  expect(qty).toBeLessThanOrEqual(product.stock);
});

test("[BUG-02] a successful payment over $100 shows the order confirmation, not an error", async ({ page, request }) => {
  test.setTimeout(60_000); // the simulated processor takes 4s when the total is above 100

  await login(page, USERS.ana);

  // a product where price * stock > 100, and the units needed to pass $100 without exceeding stock
  const products = await (await request.get("/api/products")).json();
  const product = products.find((p: { price: number; stock: number }) => p.stock > 0 && p.price * p.stock > 100);
  const units = Math.floor(100 / product.price) + 1;

  await page.getByTestId("nav-products").click();
  for (let i = 0; i < units; i++) {
    await page.getByTestId(`quick-add-${product.id}`).click();
  }

  await page.getByTestId("nav-cart").click();
  await page.getByTestId("go-to-checkout").click();

  await page.getByTestId("shipping-name").fill("Ana Garcia");
  await page.getByTestId("shipping-address").fill("1234 Corrientes Ave");
  await page.getByTestId("card-number").fill("4242424242424242");
  await page.getByTestId("pay-button").click();

  await expect(page.getByTestId("order-success")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("checkout-error")).toHaveCount(0);
});



test("[BUG-03] checkout rejects a quantity above the available stock", async ({ request }) => {
  const loginRes = await request.post("/api/login", { data: USERS.ana });
  expect(loginRes.ok()).toBeTruthy();

  const products = await (await request.get("/api/products")).json();
  const product = products
    .filter((p: { stock: number }) => p.stock > 0)
    .sort((a: { stock: number }, b: { stock: number }) => a.stock - b.stock)[0];

  const res = await request.post("/api/checkout", {
    data: {
      items: [{ productId: product.id, quantity: product.stock + 1 }],
      coupons: [],
      shipping: { name: "Ana Garcia", address: "1234 Corrientes Ave" },
      card: { number: "4242424242424242" },
    },
  });
  expect(res.status()).toBe(409);

  const after = await (await request.get(`/api/products/${product.id}`)).json();
  expect(after.stock).toBeGreaterThanOrEqual(0);
});


test("[BUG-04] coupon validation is case-insensitive (API)", async ({ request }) => {
  const upper = await (await request.post("/api/coupons/validate", { data: { code: "FLOCK10" } })).json();

  for (const code of ["flock10", "Flock10"]) {
    const res = await request.post("/api/coupons/validate", { data: { code } });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.percent).toBe(upper.percent);
  }
});


test("[BUG-05] products added from the catalog quick-add button stay in the cart after reloading", async ({ page, request }) => {
  await login(page, USERS.ana);

  const products = await (await request.get("/api/products")).json();
  const [a, b] = products.filter((p: { stock: number }) => p.stock > 0);

  await page.getByTestId("nav-products").click();
  await page.getByTestId(`quick-add-${a.id}`).click();
  await page.getByTestId(`quick-add-${b.id}`).click();

  await page.getByTestId("nav-cart").click();
  await expect(page.getByTestId(`cart-line-${a.id}`)).toBeVisible();
  await expect(page.getByTestId(`cart-line-${b.id}`)).toBeVisible();

  await page.reload();

  await expect(page.getByTestId(`cart-line-${a.id}`)).toBeVisible();
  await expect(page.getByTestId(`cart-line-${b.id}`)).toBeVisible();
});