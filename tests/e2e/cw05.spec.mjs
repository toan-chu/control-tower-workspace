import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

test("CW-05: quản trị công thức, xem trước dọn TEST và bố cục", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?env=test");
  await expect.poll(() => page.evaluate(async () => {
    const { rows } = await import("/js/data/store.js");
    return rows("CT_PriceFormulas").length;
  }), { timeout: 30000 }).toBeGreaterThan(0);
  await expect(page.locator(".test-banner")).toHaveText("MÔI TRƯỜNG THỬ – dữ liệu sẽ bị xoá");
  await page.getByRole("link", { name: "Quản trị" }).click();
  await page.getByRole("button", { name: "Xem trước dữ liệu sẽ xoá" }).click();
  await expect(page.locator("#cleanup-summary")).toContainText(/list CTTEST_/, { timeout: 90000 });
  await expect(page.locator("#cleanup-summary")).toContainText(/dòng/);
  await expect(page.locator("#cleanup-confirm")).toBeVisible();
  await page.getByRole("button", { name: "Mở công thức giá" }).click();
  await expect(page.locator(".formula-block")).toHaveCount(8);
  await expect(page.locator(".formula-editor")).toHaveCount(0);
  expect(await page.locator(".formula-block button").first().evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: resolve(import.meta.dirname, `../../handoff/shots/20261130_CW-06_${test.info().project.name}_formula.png`), mask: [page.locator(".top-user span")], maskColor: "#ffffff" });
  await page.locator(".formula-block").first().getByRole("button", { name: "Sửa" }).click();
  await page.locator(".formula-block").first().locator('[data-block-key="label"]').fill("TEST bản nháp công thức");
  await page.getByRole("button", { name: "Làm mới" }).click();
  await expect(page.locator("#root")).toHaveAttribute("aria-busy", "false", { timeout: 30000 });
  await expect(page.locator(".formula-block").first().locator('[data-block-key="label"]')).toHaveValue("TEST bản nháp công thức");
  await page.locator(".formula-block").first().locator('[data-block-key="label"]').fill("First Mile");
  await page.locator(".formula-block").nth(1).getByRole("button", { name: "Sửa" }).click();
  await expect(page.locator(".formula-editor")).toHaveCount(1);
  if (test.info().project.name === "laptop") {
    await page.locator(".drag-handle").first().dragTo(page.locator(".formula-block").nth(1).locator(".block-heading"));
    await expect(page.locator(".formula-block").first()).toContainText("Vé máy bay");
    await page.locator(".formula-block").nth(1).getByRole("button", { name: "Sửa" }).click();
    await page.locator(".formula-block").nth(1).getByRole("button", { name: "↑ Đưa lên" }).click();
    await expect(page.locator(".formula-block").first()).toContainText("Chặng lấy hàng");
  }
  await page.getByRole("button", { name: "Tính lại" }).click();
  await expect(page.locator(".preview-total strong")).toBeVisible();
  await page.getByRole("button", { name: "+ Thêm bước" }).click();
  await expect(page.locator(".formula-block")).toHaveCount(9);
  await page.locator(".formula-block").last().getByRole("button", { name: "↑ Đưa lên" }).click();
  await expect(page.locator(".formula-block").nth(7)).toContainText("Bước mới");
  await page.locator(".formula-block").nth(7).getByRole("button", { name: "Xoá bước" }).click();
  await expect(page.locator(".formula-block")).toHaveCount(8);
  await page.getByRole("button", { name: "Lưu phiên bản mới" }).click();
  await expect(page.getByText(/Đã lưu công thức OBC v\d+/)).toBeVisible();
  const versions = await page.evaluate(async () => {
    const { rows } = await import("/js/data/store.js");
    return rows("CT_PriceFormulas").filter((item) => item.Product === "OBC" && item.Active === "Yes").map((item) => item.Version);
  });
  expect(versions).toHaveLength(1);
  await page.locator("#formulaProduct").selectOption("AOG");
  await expect(page.locator(".formula-block")).toHaveCount(3);
  await page.getByRole("button", { name: "Tính lại" }).click();
  await expect(page.locator("#formula-result")).toContainText("Cước theo trọng lượng tính cước");
  const width = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(width[0]).toBeLessThanOrEqual(width[1]);
  await page.goto("/?env=live");
  await expect(page.locator(".test-banner")).toHaveCount(0);
  await expect(page.locator("footer")).toContainText("Dữ liệu SharePoint thật");
  expect(errors).toEqual([]);
});
