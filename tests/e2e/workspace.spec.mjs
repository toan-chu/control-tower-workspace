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
  await page.getByRole("link", { name, exact: true }).click();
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
  const pack = page.locator(".package-row").first();
  await pack.locator("[name=kg]").fill("30");
  await pack.locator("[name=length]").fill("40");
  await pack.locator("[name=width]").fill("30");
  await pack.locator("[name=height]").fill("20");
}
async function saveQuote(page, product) {
  await page.getByRole("button", { name: "Tính phương án" }).click();
  if (product === "OBC") {
    await expect(page.locator(".option[data-option]")).toHaveCount(3);
    await page.getByRole("button", { name: "Chọn phương án A" }).click();
  }
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  await expect(page.getByText("Đã copy tin nhắn.")).toBeVisible();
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
  await page.goto("/");
  const first = await loaded(page);
  await usable(page, "Bảng lô lần đầu");
  await page.reload();
  const subsequent = await loaded(page);
  const all = existsSync(metricsFile)
    ? JSON.parse(readFileSync(metricsFile, "utf8"))
    : {};
  all[test.info().project.name] = { first, subsequent };
  writeFileSync(metricsFile, JSON.stringify(all, null, 2));
  console.log(
    `TẢI ${test.info().project.name}: đầu ${first} ms; sau ${subsequent} ms`,
  );

  await navigate(page, "Khởi tạo");
  await page.getByRole("button", { name: "Kiểm tra và khởi tạo" }).click();
  await settled(page, 90000);
  await expect(page.getByText("Đã kiểm tra và khởi tạo hệ thống.")).toBeVisible(
    { timeout: 90000 },
  );
  await usable(page, "Khởi tạo");

  await base(page, "OBC", "LAX");
  await page.getByRole("button", { name: "+ Thêm chuyến" }).click();
  await page.getByRole("button", { name: "+ Thêm chuyến" }).click();
  for (const [index, ticket] of [800, 850, 900].entries()) {
    const flight = page.locator(".flight-row").nth(index);
    await flight.locator("[name=airline]").fill("VN");
    await flight.locator("[name=number]").fill(`VN${100 + index}`);
    await flight.locator("[name=departure]").fill(soon(2, "09:00"));
    await flight
      .locator("[name=arrival]")
      .fill(soon(2, `${15 + index * 2}:00`));
    await flight.locator("[name=ticket]").fill(String(ticket));
  }
  const obc = await saveQuote(page, "OBC");
  await navigate(page, "Follow-up");
  await page
    .locator(".task")
    .filter({ hasText: obc })
    .locator("select[data-followup]")
    .selectOption({ label: "Đồng ý" });
  await settled(page);
  await page.goto(`/#/shipment/${obc}`);
  await page.getByRole("button", { name: /Win · Bắt đầu làm hàng/ }).click();
  await settled(page);
  await expect(page.getByText("Làm hàng · Đang làm hàng")).toBeVisible();
  await finishTasks(page);
  await page.locator("#eventTitle").fill("Tờ khai luồng đỏ");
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
  await page.getByRole("button", { name: /Win · Bắt đầu làm hàng/ }).click();
  await settled(page);
  await expect(page.getByText(taskTitle).first()).toBeVisible();
  await finishTasks(page);
  await flyAndDeliver(page, aog, "AOG");

  await navigate(page, "Nhắc việc");
  await expect(page.getByRole("heading", { name: /Lô sắp đáp/ })).toBeVisible();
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
