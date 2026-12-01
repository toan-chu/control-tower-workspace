import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

test("CW-08: công thức gọn và vùng chạm đạt trên điện thoại", async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/?env=test#/admin");
  await page.getByRole("button", { name: "Kiểm tra và khởi tạo" }).click();
  await expect(page.locator("#root")).toHaveAttribute("aria-busy", "false", { timeout: 180000 });
  await page.getByRole("button", { name: "Mở công thức giá" }).click();
  await expect(page.locator(".equation-row")).toHaveCount(7);
  if (test.info().project.name === "phone") {
    const search = await page.locator("#quick-search").boundingBox();
    expect(search.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator(".equation-row.selected")).toHaveCount(0);
    await expect(page.locator("#tile-palette")).toBeHidden();
    const dimensions = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(dimensions.height).toBeLessThan(2000);
    expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport);
    console.log(`phone: chiều cao khi đóng ${dimensions.height}px, tìm nhanh ${search.height}px`);
  }
  await page.locator(".equation-row").nth(1).locator(".equation-heading").click();
  console.log(`${test.info().project.name}: đã mở dòng`);
  await expect(page.locator(".equation-row.selected")).toHaveCount(1);
  await expect(page.locator("#tile-palette")).toBeVisible();
  await page.locator('#tile-palette [data-tile-type="op"][data-tile-value="+"]').click();
  console.log(`${test.info().project.name}: đã thêm phép tính`);
  const op = page.locator(".equation-row.selected .tile-op").last();
  const remove = page.locator(".equation-row.selected [data-remove-tile]").last();
  expect((await remove.boundingBox()).height).toBeGreaterThanOrEqual(44);
  if (test.info().project.name === "phone") {
    const opBox = await op.boundingBox(), removeBox = await remove.boundingBox();
    expect(Math.min(opBox.width, opBox.height)).toBeGreaterThanOrEqual(44);
    expect(removeBox.x - (opBox.x + opBox.width)).toBeGreaterThanOrEqual(4);
    const distinct = await op.evaluate((node) => ({ radius: getComputedStyle(node).borderRadius, background: getComputedStyle(node).backgroundColor }));
    expect(distinct.radius).toBe("50%");
    expect(distinct.background).toBe("rgba(0, 0, 0, 0)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const palette = await page.locator("#tile-palette").boundingBox();
    expect(palette.y + palette.height).toBeGreaterThan(740);
  }
  await page.screenshot({ path: resolve(import.meta.dirname, `../../handoff/shots/20261201_CW-08_${test.info().project.name}_formula-open.png`), mask: [page.locator(".top-user span")], maskColor: "#fff", style: ".toast { visibility: hidden !important; }" });
  if (test.info().project.name === "phone") await page.getByRole("button", { name: "Đóng kho ô" }).click();
  await remove.click();
  console.log(`${test.info().project.name}: đã xoá ô`);
  if (test.info().project.name === "phone") {
    await expect(page.locator("#tile-palette")).toBeHidden();
  }
  await page.screenshot({ path: resolve(import.meta.dirname, `../../handoff/shots/20261201_CW-08_${test.info().project.name}_formula-closed.png`), mask: [page.locator(".top-user span")], maskColor: "#fff", style: ".toast { visibility: hidden !important; }" });
  expect(errors).toEqual([]);
});
