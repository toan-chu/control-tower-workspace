import { test, expect } from "@playwright/test";

test("CW-07: thời gian mở cockpit và nhịp gọi Graph khi tab hiển thị", async ({ page }) => {
  let started = Date.now();
  await page.goto("/?env=test#/cockpit");
  await expect(page.locator(".cockpit-card")).toHaveCount(5, { timeout: 30000 });
  const firstPaint = Date.now() - started;
  await expect(page.locator("footer")).toContainText(/Tải dữ liệu: [1-9]\d* ms/, { timeout: 30000 });
  const firstData = Number((await page.locator("footer").innerText()).match(/(\d+) ms/)[1]);
  started = Date.now();
  await page.reload();
  await expect(page.locator(".cockpit-card")).toHaveCount(5, { timeout: 30000 });
  const cachedPaint = Date.now() - started;
  await expect(page.locator("footer")).toContainText(/Tải dữ liệu: [1-9]\d* ms/, { timeout: 30000 });
  const cachedData = Number((await page.locator("footer").innerText()).match(/(\d+) ms/)[1]);
  const before = await page.evaluate(async () => (await import("/js/data/store.js")).graphTotalCalls());
  await page.waitForTimeout(65000);
  const after = await page.evaluate(async () => (await import("/js/data/store.js")).graphTotalCalls());
  const graphPerMinute = Math.round((after - before) / 65 * 60);
  expect(graphPerMinute).toBeLessThanOrEqual(12);
  console.log(`${test.info().project.name}: đầu ${firstPaint}/${firstData} ms; cache ${cachedPaint}/${cachedData} ms; Graph ${graphPerMinute} lượt/phút (65 giây)`);
});
