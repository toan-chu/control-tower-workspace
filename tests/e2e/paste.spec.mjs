import { test, expect } from "@playwright/test";

test("CW-04: dán Excel thật và bỏ giá cũ khi sửa yêu cầu", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?env=test");
  await expect(page.locator("footer")).toBeVisible();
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
  await page.getByRole("link", { name: /Yêu cầu mới/ }).click();
  await page.locator(".paste-area").first().locator("summary").click();
  await page.getByRole("button", { name: "Copy mẫu cột" }).first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Kg\tDài\tRộng\tCao");
  const source = "Kg\tDài\tRộng\tCao\n12,5\t40\t30\t20\n17,5\t30\t20\t10";
  await page.evaluate((value) => navigator.clipboard.writeText(value), source);
  const target = page.locator('[data-paste-table="packages"]');
  await target.focus();
  await page.keyboard.press("Control+V");
  await expect(target).toHaveValue(source);
  await expect(page.locator('[data-paste-preview="packages"]')).toContainText("2 dòng hợp lệ");
  await page.getByRole("button", { name: "Dùng bảng kiện" }).click();
  await expect(page.locator(".package-row")).toHaveCount(2);

  await page.locator("#product").selectOption("AOG");
  await page.locator("#origin").fill("SGN");
  await page.locator("#destination").fill("HAN");
  await page.locator("#customer").fill("TEST kiểm dán Excel");
  await page.locator("#contact").fill("TEST nội bộ");
  await page.locator("#ready").fill("2026-12-01T09:00");
  await page.locator("#deadline").fill("2026-12-05T17:00");
  await page.getByRole("button", { name: "Tính phương án" }).click();
  await expect(page.locator("#quote-result .option")).toHaveCount(1);
  await page.locator("#destination").fill("LAX");
  await expect(page.locator("#quote-result .option")).toHaveCount(0);
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(width[0]).toBeLessThanOrEqual(width[1]);
  expect(errors).toEqual([]);
});
