import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const authFile = resolve(import.meta.dirname, "../../.local/auth.json");
const profile = resolve(import.meta.dirname, "../../.local/playwright-profile");
mkdirSync(dirname(authFile), { recursive: true });
const context = await chromium.launchPersistentContext(profile, {
  channel: "msedge",
  headless: false,
  viewport: { width: 1366, height: 768 },
});
const page = context.pages()[0] || (await context.newPage());
let saved = false;
page.on("pageerror", (error) => console.error("Lỗi giao diện:", error.message));
page.on("console", (message) => {
  if (message.type() === "error") console.error("Lỗi console:", message.text());
});
page.on("close", () => {
  if (!saved) console.error("Cửa sổ đăng nhập đã đóng trước khi lưu phiên.");
});
await page.goto("http://localhost:8080/");
console.log("Mời người dùng đăng nhập tài khoản Trustana trong cửa sổ vừa mở");
const login = page.getByRole("button", {
  name: "Đăng nhập bằng tài khoản Trustana",
});
try {
  if (await login.isVisible()) await login.click();
  try {
    await page
      .getByRole("button", { name: "Đăng xuất" })
      .waitFor({ timeout: 15000 });
  } catch {
    if (!page.isClosed())
      await page.screenshot({
        path: resolve(import.meta.dirname, "../../.local/auth-step.png"),
      });
  }
  await page
    .getByRole("button", { name: "Đăng xuất" })
    .waitFor({ timeout: 300000 });
  await context.storageState({ path: authFile });
  saved = true;
  console.log("Đã lưu phiên vào .local/auth.json");
} catch {
  console.error(
    "Chưa lưu được phiên. Giữ cửa sổ mở cho đến khi thấy dòng xác nhận lưu phiên.",
  );
  process.exitCode = 1;
} finally {
  await context.close().catch(() => {});
}
