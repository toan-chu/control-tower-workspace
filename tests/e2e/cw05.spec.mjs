import { test, expect } from "@playwright/test";

test("CW-05/07: công thức cũ chuyển sang dòng giá, xem trước dọn an toàn", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?env=test#/admin");
  await expect(page.locator("footer")).toContainText(/Tải dữ liệu: [1-9]\d* ms/, { timeout: 30000 });
  await page.getByRole("button", { name: "Xem trước dữ liệu sẽ xoá" }).click();
  await expect(page.locator("#cleanup-summary")).toContainText("CT_Documents", { timeout: 90000 });
  await expect(page.locator("#cleanup-samples")).not.toBeChecked();
  await page.getByRole("button", { name: "Mở công thức giá" }).click();
  await expect(page.locator(".equation-row")).toHaveCount(7);
  await expect(page.locator(".preview-total strong")).toBeVisible();
  await page.locator("#formulaProduct").selectOption("AOG");
  await expect(page.locator(".equation-row")).toHaveCount(2);
  await expect(page.locator(".preview-lines")).toContainText("Cước AF");
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(width[0]).toBeLessThanOrEqual(width[1]);
  expect(errors).toEqual([]);
});
