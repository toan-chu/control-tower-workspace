import { test, expect } from "@playwright/test";

test("CW-05: hai tab lưu lô cùng lúc không trùng mã", async ({ page }) => {
  await page.goto("/?env=test");
  await page.getByRole("button", { name: "Làm mới" }).click();
  await expect(page.locator("#root")).toHaveAttribute("aria-busy", "false");
  const configured = await page.evaluate(async () => {
    const { rows } = await import("/js/data/store.js");
    return rows("CT_PriceFormulas").length > 0;
  });
  if (!configured) {
    await page.getByRole("link", { name: "Quản trị" }).click();
    await page.getByRole("button", { name: "Kiểm tra và khởi tạo" }).click();
    await expect(page.locator("#root")).toHaveAttribute("aria-busy", "false", { timeout: 180000 });
    await page.getByRole("button", { name: "Nạp dữ liệu mẫu" }).click();
    await expect(page.locator("#root")).toHaveAttribute("aria-busy", "false", { timeout: 180000 });
  }
  const other = await page.context().newPage();
  const ready = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  const deadline = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 16);
  const fill = async (tab, label) => {
    await tab.goto("/?env=test#/new");
    await expect.poll(() => tab.evaluate(async () => {
      const { rows } = await import("/js/data/store.js");
      return rows("CT_PriceFormulas").length;
    }), { timeout: 30000 }).toBeGreaterThan(0);
    await tab.locator("#product").selectOption("AOG");
    await tab.locator("#origin").fill("SGN");
    await tab.locator("#destination").fill("HAN");
    await tab.locator("#customer").fill(`TEST đồng thời ${label}`);
    await tab.locator("#contact").fill("TEST nội bộ");
    await tab.locator("#ready").fill(ready);
    await tab.locator("#deadline").fill(deadline);
    await tab.locator(".package-row [name=kg]").fill("3");
    await tab.locator(".package-row [name=length]").fill("30");
    await tab.locator(".package-row [name=width]").fill("20");
    await tab.locator(".package-row [name=height]").fill("10");
    await tab.getByRole("button", { name: "Tính phương án" }).click();
    await expect(tab.locator("#quote-result .option")).toHaveCount(1);
  };
  await Promise.all([fill(page, "A"), fill(other, "B")]);
  await Promise.all([page.getByRole("button", { name: /Lưu lô/ }).click(), other.getByRole("button", { name: /Lưu lô/ }).click()]);
  await expect(page).toHaveURL(/#\/shipment\/AOG-\d{4}-\d{3}/);
  await expect(other).toHaveURL(/#\/shipment\/AOG-\d{4}-\d{3}/);
  const codes = [page, other].map((tab) => decodeURIComponent(tab.url().split("/").at(-1)));
  expect(new Set(codes).size).toBe(2);
  const saved = await page.evaluate(async () => {
    const { refresh, rows } = await import("/js/data/store.js");
    await refresh();
    return rows("CT_Shipments");
  });
  for (const code of codes) expect(saved.find((item) => item.Code === code)?.Title).toMatch(/^TEST /);
  await other.close();
});
