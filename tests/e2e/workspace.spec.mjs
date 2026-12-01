import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const fixture = (name) =>
  resolve(import.meta.dirname, "../fixtures", `TEST-${name}.png`);
const metricsFile = resolve(import.meta.dirname, "../../.local/metrics.json");
const soon = (days, hour) => {
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + days * 86400000));
  return `${date}T${hour}`;
};
async function loaded(page) {
  await expect(page.locator("footer")).toContainText(
    /Tải dữ liệu: [1-9]\d* ms/,
    { timeout: 30000 },
  );
  return Number(
    (await page.locator("footer").innerText()).match(/(\d+) ms/)[1],
  );
}
async function settled(page, timeout = 5000) {
  await expect(page.locator("#root")).toHaveAttribute("aria-busy", "false", { timeout });
}
async function usable(page, label) {
  const result = await page.evaluate(() => ({
    width: innerWidth,
    scroll: document.documentElement.scrollWidth,
    short: [...document.querySelectorAll("button,.button,.sidebar a")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return (
          box.width &&
          box.height &&
          getComputedStyle(el).visibility !== "hidden" &&
          box.height < 44
        );
      })
      .map(
        (el) =>
          `${el.textContent.trim()}: ${Math.round(el.getBoundingClientRect().height)}px`,
      ),
  }));
  expect(
    result.scroll,
    `${label}: tràn ngang ${result.scroll}/${result.width}`,
  ).toBeLessThanOrEqual(result.width);
  expect(result.short, `${label}: nút thấp hơn 44px`).toEqual([]);
}
async function navigate(page, name) {
  await page.getByRole("link", { name: name === "Yêu cầu mới" ? /Yêu cầu mới/ : name, exact: name !== "Yêu cầu mới" }).click();
  await expect(page.locator(".content h2").first()).toBeVisible();
  await usable(page, name);
}
async function base(page, product, destination) {
  await navigate(page, "Yêu cầu mới");
  await page.locator("#product").selectOption(product);
  await page.locator("#origin").fill("SGN");
  await page.locator("#destination").fill(destination);
  await page
    .locator("#customer")
    .fill(`TEST ${product} ${test.info().project.name}`);
  await page.locator("#contact").fill("TEST nội bộ");
  await page.locator("#ready").fill(soon(1, "09:00"));
  await page.locator("#deadline").fill(soon(5, "17:00"));
  await page.locator("#requestText").fill(`TEST yêu cầu gốc ${product} từ email khách`);
  await page.locator(".paste-area").first().locator("summary").click();
  await page.locator('[data-paste-table="packages"]').fill(
    "Kg\tDài\tRộng\tCao\n12,5\t40\t30\t20\n17,5\t30\t20\t10",
  );
  await expect(page.locator('[data-paste-preview="packages"]')).toContainText("2 dòng hợp lệ");
  await page.getByRole("button", { name: "Dùng bảng kiện" }).click();
  await expect(page.locator(".package-row")).toHaveCount(2);
}
async function saveQuote(page, product) {
  await page.getByRole("button", { name: "Tính phương án" }).click();
  if (product === "OBC") {
    await expect(page.locator(".option[data-option]")).toHaveCount(3);
    await expect(page.locator(".rejected-flights")).toContainText("Self-transfer");
    await page.getByRole("button", { name: "Chọn phương án A" }).click();
  } else {
    await expect(page.locator("#quote-result")).toContainText("Cước theo trọng lượng tính cước");
  }
  await expect(page.locator("#customer-message")).toHaveValue(/[\d,]+\.\d{2} USD/);
  await page.getByRole("button", { name: "Copy bảng phương án" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Phương án\tHãng\tChuyến\tGiá");
  await page.locator("#customer-message").fill(
    `${await page.locator("#customer-message").inputValue()}\nTEST lời nhắn OPS`,
  );
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  await expect(page.getByText("Đã copy tin nhắn.")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("TEST lời nhắn OPS");
  await page
    .getByRole("button", { name: /Lưu lô · Chờ khách phản hồi/ })
    .click();
  await expect(page).toHaveURL(/#\/shipment\/(OBC|AOG)-\d{4}-\d{3}/);
  const code = decodeURIComponent(page.url().split("/").at(-1));
  const item = await page.evaluate(async (key) => {
    const { rows } = await import("/js/data/store.js");
    return rows("CT_Shipments").find((x) => x.Code === key);
  }, code);
  expect(item.Title).toMatch(/^TEST /);
  expect(item.RequestText).toContain(`TEST yêu cầu gốc ${product}`);
  expect(item.QuoteMessage).toContain("TEST lời nhắn OPS");
  await page.getByRole("button", { name: "Copy yêu cầu gốc" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`TEST yêu cầu gốc ${product}`);
  await page.getByRole("button", { name: "Copy báo giá", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("TEST lời nhắn OPS");
  await page.locator("#update-message").fill(`TEST cập nhật riêng cho ${code}`);
  await page.getByRole("button", { name: "Copy cập nhật" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`TEST cập nhật riêng cho ${code}`);
  if (product === "OBC") {
    await page.locator("#handoff").fill("TEST ca sau gọi khách trước giờ bay");
    await page.locator("#edit-form").getByRole("button", { name: "Lưu thay đổi" }).click();
    await settled(page);
    await page.getByRole("button", { name: "Copy bàn giao ca" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("TEST ca sau gọi khách trước giờ bay");
  }
  await usable(page, `${product} chi tiết`);
  return code;
}
async function finishTasks(page) {
  await expect(
    page.getByRole("heading", { name: "Việc cần làm" }),
  ).toBeVisible();
  const evidenceInput = page.locator("input[data-upload-task]").first();
  await expect(evidenceInput).toBeAttached();
  await evidenceInput.setInputFiles(fixture("evidence"));
  await settled(page);
  await expect(
    page.getByRole("link", { name: "Xem bằng chứng" }).first(),
  ).toBeVisible();
  while (
    await page.getByRole("button", { name: "Hoàn thành", exact: true }).count()
  ) {
    const button = page
      .getByRole("button", { name: "Hoàn thành", exact: true })
      .first();
    await expect(button).toBeEnabled();
    await button.click();
    await settled(page);
  }
}
async function flyAndDeliver(page, code, product) {
  if (product === "AOG") {
    await page.locator("#flightNumber").fill("VN-TEST");
    await page.locator("#departure").fill(soon(2, "09:00"));
    await page.locator("#arrival").fill(soon(2, "11:00"));
  }
  await page
    .locator("#flight-form")
    .getByRole("button", { name: "Lưu chuyến bay" })
    .click();
  await settled(page);
  await expect(page.getByText("Giao hàng · Đang vận chuyển")).toBeVisible();
  const zones = await page.locator("#flight-form p").innerText();
  expect(zones).toContain("Giờ Việt Nam:");
  expect(zones).toContain("Giờ nơi đến:");
  expect(zones).not.toContain("—");
  await page.locator("#pod-file").setInputFiles(fixture("pod"));
  await settled(page);
  await expect(page.getByRole("link", { name: "Xem POD" })).toBeVisible();
  await page.getByRole("button", { name: "Delivered · Đóng lô" }).click();
  await settled(page);
  await expect(page.getByText("Đã đóng · Delivered")).toBeVisible();
  await expect(page.locator("#edit-form, #flight-form, #event-form")).toHaveCount(0);
  await expect(page.locator("#update-message")).toHaveValue(/đã giao hàng/);
  await expect(page.locator(".content")).not.toContainText('{"before"');
  const files = await page.evaluate(async (key) => {
    const { documentNames } = await import("/js/data/store.js");
    return (await documentNames(key)).map((x) => x.name);
  }, code);
  expect(files.some((name) => name.endsWith("TEST-evidence.png"))).toBe(true);
  expect(files.some((name) => name.endsWith("TEST-pod.png"))).toBe(true);
  await usable(page, `${product} Delivered`);
  const actor = await page.locator(".top-user span").innerText();
  await page.evaluate((name) => {
    if (!name) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode())
      walker.currentNode.textContent = walker.currentNode.textContent.replaceAll(name, "OPS TEST");
    for (const field of document.querySelectorAll("input, textarea"))
      field.value = field.value.replaceAll(name, "OPS TEST");
  }, actor);
  await page.screenshot({
    path: resolve(
      import.meta.dirname,
      "../../handoff/shots",
      `20261130_CW-02_${test.info().project.name}_${product.toLowerCase()}-delivered.png`,
    ),
    fullPage: true,
  });
}

test("CW-02: OBC, AOG, case và Graph", async ({ page }) => {
  const runId = Date.now().toString(36);
  const caseTitle = `TEST case ${test.info().project.name} ${runId}`;
  const taskTitle = `TEST kiểm chứng từ ${test.info().project.name} ${runId}`;
  const feedbackComment = `TEST góp ý ${test.info().project.name} ${runId}`;
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("/?env=test");
  await expect(page.locator("footer")).toBeVisible();
  await usable(page, "Bảng lô lần đầu");

  await navigate(page, "Quản trị");
  await page.getByRole("button", { name: "Kiểm tra và khởi tạo" }).click();
  await settled(page, 90000);
  await expect(page.getByText("Đã kiểm tra và khởi tạo hệ thống.")).toBeVisible(
    { timeout: 90000 },
  );
  await page.getByRole("button", { name: "Nạp dữ liệu mẫu" }).click();
  await settled(page, 90000);
  await usable(page, "Quản trị");
  await page.reload();
  const first = await loaded(page);
  await page.reload();
  const subsequent = await loaded(page);
  const all = existsSync(metricsFile)
    ? JSON.parse(readFileSync(metricsFile, "utf8"))
    : {};
  all[test.info().project.name] = { first, subsequent };
  writeFileSync(metricsFile, JSON.stringify(all, null, 2));
  console.log(`TẢI ${test.info().project.name}: đầu ${first} ms; sau ${subsequent} ms`);

  await base(page, "OBC", "LAX");
  await page.locator("#obc-section .paste-area summary").click();
  const flightPaste = page.locator('[data-paste-table="flights"]');
  await flightPaste.fill("VN\tVN100\tEconomy\t31/11/2026 09:00\t2026-12-02 15:00\t0\t800");
  await expect(page.locator('[data-paste-preview="flights"]')).toContainText("Dòng 1: giờ bay");
  await page.getByRole("button", { name: "Dùng bảng chuyến bay" }).click();
  await expect(page.locator(".flight-row")).toHaveCount(1);
  await flightPaste.fill(
    "Hãng\tSố hiệu\tHạng vé\tBay địa phương\tĐến địa phương\tTransit giờ\tVé USD\tSelf-transfer\n" +
    [800, 850, 900, 950].map((ticket, index) =>
      `VN\tVN${100 + index}\tEconomy\t${soon(2, "09:00")}\t${soon(2, `${15 + index * 2}:00`)}\t0\t${ticket}\t${index === 3 ? "Có" : "Không"}`,
    ).join("\n"),
  );
  await expect(page.locator('[data-paste-preview="flights"]')).toContainText("4 dòng hợp lệ");
  await page.getByRole("button", { name: "Dùng bảng chuyến bay" }).click();
  await expect(page.locator(".flight-row")).toHaveCount(4);
  await usable(page, "Dán bảng OBC");
  await page.screenshot({
    path: resolve(import.meta.dirname, `../../handoff/shots/20261130_CW-04_${test.info().project.name}_paste.png`),
    mask: [page.locator(".top-user span")],
    fullPage: true,
  });
  const obc = await saveQuote(page, "OBC");
  await navigate(page, "Follow-up");
  await page.locator(".task").filter({ hasText: obc })
    .getByRole("button", { name: "Copy tin nhắc khách" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(obc);
  await page
    .locator(".task")
    .filter({ hasText: obc })
    .locator("select[data-followup]")
    .selectOption({ label: "Đồng ý" });
  await settled(page);
  await page.goto(`/?env=test#/shipment/${obc}`);
  await page.getByRole("button", { name: /Win · Bắt đầu làm hàng/ }).click();
  await settled(page);
  await expect(page.getByText("Làm hàng · Đang làm hàng")).toBeVisible();
  await finishTasks(page);
  await page.locator("#eventTitle").selectOption("Tờ khai luồng đỏ");
  await page.locator("#eventDetails").fill("TEST kiểm tra cảnh báo");
  await page.getByRole("button", { name: "Ghi sự kiện" }).click();
  await settled(page);
  await expect(page.getByText("Cần đọc trước khi tiếp tục:")).toBeVisible();
  await page.getByRole("button", { name: "Đã đọc" }).click();
  await settled(page);
  await expect(page.getByText("Cần đọc trước khi tiếp tục:")).toHaveCount(0);
  await flyAndDeliver(page, obc, "OBC");

  await navigate(page, "Case");
  await page.locator("#caseTitle").fill(caseTitle);
  await page.locator("#situation").fill("TEST thiếu bước kiểm chứng từ");
  await page.locator("#resolution").fill("TEST kiểm trước khi bay");
  await page
    .locator("#prevention")
    .fill("TEST thêm việc vào mọi lô AOG SGN-HAN");
  await page.locator("#tags").fill("TEST, AOG");
  await page.locator("#caseProduct").selectOption("AOG");
  await page.locator("#caseRoute").fill("SGN-HAN");
  await page.locator("#caseMessage").fill("TEST kiểm chứng từ trước khi bay");
  await page.locator("#caseTaskTitle").fill(taskTitle);
  await page
    .locator("#case-form")
    .getByRole("button", { name: /Lưu case/ })
    .click();
  await settled(page);
  const caseCard = page
    .locator(".option")
    .filter({ hasText: caseTitle })
    .first();
  await expect(caseCard.getByText("Chờ CX duyệt")).toBeVisible();
  const approveButton = caseCard.getByRole("button", {
    name: "CX Manager duyệt thành luật",
  });
  const ruleKey = `case-${await approveButton.getAttribute("data-id")}`;
  await approveButton.click();
  await settled(page);
  await expect(caseCard.getByText("Đã duyệt")).toBeVisible();
  await usable(page, "Case và luật");

  await base(page, "AOG", "HAN");
  const aog = await saveQuote(page, "AOG");
  await page.locator("#handoff").fill("TEST bản nháp bàn giao chưa lưu");
  await page.getByRole("button", { name: "Làm mới" }).click();
  await settled(page, 30000);
  await expect(page.locator("#handoff")).toHaveValue("TEST bản nháp bàn giao chưa lưu");
  await page.getByRole("button", { name: /Win · Bắt đầu làm hàng/ }).click();
  await settled(page);
  await expect(page.locator(".task strong").filter({ hasText: taskTitle }).first()).toBeVisible();
  await finishTasks(page);
  await flyAndDeliver(page, aog, "AOG");

  await page.getByRole("button", { name: "Nhắc việc" }).click();
  await expect(page.locator("#notification-list")).toBeVisible();
  await navigate(page, "Góp ý");
  await page.locator("[name=comment]").fill(feedbackComment);
  await page
    .locator("#feedback-form")
    .getByRole("button", { name: "Lưu góp ý" })
    .click();
  await settled(page);
  await expect(page.getByText(feedbackComment)).toBeVisible();
  expect(errors).toEqual([]);
  await page.evaluate(async (key) => {
    const { rows, update } = await import("/js/data/store.js");
    const rule = rows("CT_Rules").find(
      (item) => item.RuleKey === key && item.Title?.startsWith("TEST"),
    );
    if (!rule) throw new Error(`Không tìm thấy luật TEST ${key}`);
    await update("CT_Rules", rule.id, { Active: "No" });
  }, ruleKey);
});
