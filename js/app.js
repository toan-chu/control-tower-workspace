import { config } from "./config.js";
import {
  store,
  rows,
  refresh,
  initialize,
  seed,
  add,
  update,
  upload,
  settings,
} from "./data/store.js";
import {
  quoteObc,
  routeRate,
  matchingRules,
  nextCode,
  localTime,
  toUtc,
} from "./logic.js";
import {
  parsePackageTable,
  parseFlightTable,
  packageTemplate,
  flightTemplate,
} from "./paste.js";

const root = document.querySelector("#root");
root.setAttribute("aria-busy", "false");
const auth = new msal.PublicClientApplication({
  auth: {
    clientId: config.clientId,
    authority: config.authority,
    redirectUri: config.redirectUri,
    postLogoutRedirectUri: config.redirectUri,
  },
  cache: { cacheLocation: "localStorage" },
});
let account = null,
  authError = "",
  busy = false,
  draft = null,
  chosen = null,
  latestQuote = [],
  toastTimer;
function setBusy(value) {
  busy = value;
  root.setAttribute("aria-busy", String(value));
}
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (x) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        x
      ],
  );
const route = () => location.hash.slice(1) || "/shipments";
const dateText = (value) =>
  value
    ? new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";
const inputTime = (value, zone) =>
  value && zone
    ? new Intl.DateTimeFormat("sv-SE", {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
        .format(new Date(value))
        .replace(" ", "T")
    : "";
const money = (n) =>
  Number(n || 0).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const field = (
  label,
  name,
  type = "text",
  value = "",
  required = false,
  extra = "",
) =>
  `<div class="field"><label for="${name}">${label}${required ? " *" : ""}</label><input id="${name}" name="${name}" type="${type}" value="${esc(value)}" ${required ? "required" : ""} ${extra}></div>`;
const select = (label, name, options, value = "") =>
  `<div class="field"><label for="${name}">${label}</label><select id="${name}" name="${name}">${options.map((x) => `<option value="${esc(x)}" ${x === value ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>`;
const button = (label, action, klass = "") =>
  `<button type="button" data-action="${action}" class="${klass}">${label}</button>`;
const notify = (message, isError = false) => {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = `toast ${isError ? "error-toast" : ""}`;
  el.textContent = message;
  document.body.append(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 6500);
};
const fail = (error) =>
  notify(error.message || "Thao tác chưa thành công. Vui lòng thử lại.", true);
function loginView() {
  root.innerHTML = `<main class="login"><section class="login-card"><img class="login-logo" src="assets/trustana-logo.png" alt="Trustana"><h1>Control Tower Workspace</h1><p class="muted">Không gian điều phối hàng khẩn cấp của Trustana</p>${authError ? `<p class="error">${esc(authError)}</p>` : ""}<button data-action="login">${authError ? "Thử lại" : "Đăng nhập bằng tài khoản Trustana"}</button></section></main>`;
}
function authMessage(error) {
  const text = String(error?.message || error);
  return text.includes("AADSTS50105")
    ? "Tài khoản của bạn chưa được cấp quyền dùng Control Tower Workspace. Liên hệ quản trị để được thêm vào."
    : "Đăng nhập chưa thành công. Vui lòng thử lại hoặc liên hệ quản trị.";
}
async function token() {
  try {
    return (await auth.acquireTokenSilent({ scopes: config.scopes, account }))
      .accessToken;
  } catch (error) {
    if (error instanceof msal.InteractionRequiredAuthError) {
      await auth.acquireTokenRedirect({ scopes: config.scopes, account });
      return "";
    }
    throw error;
  }
}
async function start() {
  try {
    await auth.initialize();
    const result = await auth.handleRedirectPromise();
    account = result?.account || auth.getAllAccounts()[0] || null;
    if (!account) {
      loginView();
      return;
    }
    auth.setActiveAccount(account);
    store.setAuth(token, account.username);
    if (!(await token())) return;
    render();
    try {
      await refresh();
      render();
    } catch (error) {
      fail(error);
    }
  } catch (error) {
    authError = authMessage(error);
    account = null;
    loginView();
  }
}
const nav = [
  ["/shipments", "Bảng lô"],
  ["/new", "Yêu cầu mới"],
  ["/setup", "Khởi tạo"],
  ["/followup", "Follow-up"],
  ["/cases", "Case"],
  ["/reminders", "Nhắc việc"],
  ["/feedback", "Góp ý"],
];
function shell(content, title) {
  const current = route();
  root.innerHTML = `<div class="app"><nav class="sidebar"><div class="logo"><img src="assets/trustana-logo.png" alt="Trustana"><span>Control Tower</span></div>${nav.map(([href, label]) => `<a class="${current === href || current.startsWith(href + "/") ? "active" : ""}" href="#${href}">${label}</a>`).join("")}</nav><div class="main"><header class="topbar"><h1>${esc(title)}</h1><div class="top-user"><span>${esc(account?.name || account?.username)}</span>${button("Đăng xuất", "logout", "ghost")}</div></header><main class="content">${content}</main><footer>Tải dữ liệu: ${store.loadTime()} ms · Dữ liệu SharePoint</footer></div></div>`;
}
function render() {
  if (!account) {
    loginView();
    return;
  }
  const path = route();
  if (path === "/setup") setupView();
  else if (path === "/new") newView();
  else if (path.startsWith("/shipment/"))
    detailView(decodeURIComponent(path.split("/")[2] || ""));
  else if (path === "/followup") followupView();
  else if (path === "/cases") casesView();
  else if (path === "/reminders") remindersView();
  else if (path === "/feedback") feedbackView();
  else shipmentsView();
}
window.addEventListener("hashchange", render);
store.subscribe(() => {
  if (account && route() !== "/new") render();
});
function setupView() {
  shell(
    `<div class="page-title"><h2>Khởi tạo hệ thống</h2></div><section class="panel"><p>Kiểm tra các danh sách CT_ trên site AOG, chỉ tạo danh sách và cột còn thiếu. Danh sách AOG_ không bị thay đổi.</p><div class="actions">${button("Kiểm tra và khởi tạo", "initialize")}${button("Nạp dữ liệu mẫu", "seed", "ghost")}</div><p class="muted" id="progress">${busy ? "Đang xử lý…" : "Sẵn sàng"}</p></section>`,
    "Khởi tạo hệ thống",
  );
}
function shipmentsView() {
  const params = new URLSearchParams(
    sessionStorage.getItem("ct-filters") || "",
  );
  const product = params.get("product") || "Tất cả",
    stage = params.get("stage") || "Tất cả",
    owner = params.get("owner") || "Tất cả",
    night = params.get("night") === "1";
  const owners = [
    ...new Set(
      rows("CT_Shipments")
        .map((x) => x.Owner)
        .filter(Boolean),
    ),
  ];
  const list = rows("CT_Shipments").filter(
    (x) =>
      (product === "Tất cả" || x.Product === product) &&
      (stage === "Tất cả" || x.Stage === stage) &&
      (owner === "Tất cả" || x.Owner === owner) &&
      (!night ||
        (x.Stage !== "Đã đóng" &&
          (x.NextMilestone || x.Status === "Chờ khách phản hồi"))),
  );
  const cards = list
    .map(
      (x) =>
        `<div class="shipment-card"><a href="#/shipment/${encodeURIComponent(x.Code)}">${esc(x.Code)}</a> <span class="pill">${esc(x.Product)}</span>${x.Title?.startsWith("TEST") ? ' <span class="pill test-pill">TEST</span>' : ""}<p>${esc(x.Origin)} → ${esc(x.Destination)} · ${esc(x.Stage)} · ${esc(x.Status)}</p><p>${esc(x.NextMilestone || "Chưa có mốc kế tiếp")} · ${dateText(x.NextDeadline)}</p>${x.HandoffNote ? `<p><strong>Bàn giao ca:</strong> ${esc(x.HandoffNote)}</p>` : ""}${x.Warning ? `<span class="pill alert">${esc(x.Warning)}</span>` : ""}</div>`,
    )
    .join("");
  shell(
    `<div class="page-title"><h2>Bảng lô <span class="muted">${list.length}</span></h2><a class="button" href="#/new">+ Yêu cầu mới</a></div><section class="panel"><div class="filters">${select("Sản phẩm", "filterProduct", ["Tất cả", "AOG", "NFO", "OBC"], product)}${select("Giai đoạn", "filterStage", ["Tất cả", "Báo giá", "Làm hàng", "Giao hàng", "Đã đóng"], stage)}${select("Phụ trách", "filterOwner", ["Tất cả", ...owners], owner)}<label class="field">Ca đêm <input name="night" type="checkbox" ${night ? "checked" : ""} style="width:24px;height:24px"></label></div></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Mã lô</th><th>Sản phẩm</th><th>Route</th><th>Giai đoạn</th><th>Trạng thái</th><th>Mốc kế tiếp</th><th>Deadline</th><th>Cảnh báo</th></tr></thead><tbody>${list.map((x) => `<tr><td><a href="#/shipment/${encodeURIComponent(x.Code)}">${esc(x.Code)}</a>${x.Title?.startsWith("TEST") ? ' <span class="pill test-pill">TEST</span>' : ""}</td><td>${esc(x.Product)}</td><td>${esc(x.Origin)} → ${esc(x.Destination)}</td><td>${esc(x.Stage)}</td><td>${esc(x.Status)}</td><td>${esc(x.NextMilestone)}</td><td>${dateText(x.NextDeadline)}</td><td>${esc(x.Warning)}</td></tr>`).join("")}</tbody></table></div>${cards || '<p class="muted">Chưa có lô phù hợp.</p>'}</section>`,
    "Bảng lô",
  );
  if (night)
    document
      .querySelector(".content")
      .insertAdjacentHTML(
        "beforeend",
        `<section class="panel"><h3>Bàn giao ca đêm</h3>${list.map((x) => `<p><a href="#/shipment/${encodeURIComponent(x.Code)}">${esc(x.Code)}</a> · ${esc(x.NextMilestone || x.Status)} · ${dateText(x.NextDeadline)}<br>${esc(x.HandoffNote || "Chưa có ghi chú bàn giao")}</p>`).join("") || "<p>Không có lô đang chạy.</p>"}</section>`,
      );
}
const packageRow = (item = {}) =>
  `<div class="grid three package-row">${field("Kg", "kg", "number", item.kg, true, 'min="0.01" step="0.01"')}${field("Dài (cm)", "length", "number", item.length, true, 'min="0.01" step="0.01"')}${field("Rộng (cm)", "width", "number", item.width, true, 'min="0.01" step="0.01"')}${field("Cao (cm)", "height", "number", item.height, true, 'min="0.01" step="0.01"')}</div>`;
const flightRow = (item = {}) =>
  `<div class="panel flight-row"><div class="grid three">${field("Hãng (mã IATA)", "airline", "text", item.airline, true)}${field("Số hiệu", "number", "text", item.number, true)}${select("Hạng vé", "cabin", ["Economy", "Premium Economy", "Business"], item.cabin)}${field("Giờ bay địa phương", "departure", "datetime-local", item.departure, true)}${field("Giờ đến địa phương", "arrival", "datetime-local", item.arrival, true)}${field("Transit (giờ, 0 nếu bay thẳng)", "transitHours", "number", item.transitHours ?? "0", false, 'min="0" step="0.01"')}${field("Giá vé (USD)", "ticket", "number", item.ticket, true, 'min="0" step="0.01"')}<label class="field">Self-transfer <input type="checkbox" name="selfTransfer" ${item.selfTransfer ? "checked" : ""} style="width:24px;height:24px"></label></div></div>`;
const pasteArea = (kind, columns) =>
  `<details class="paste-area"><summary>Dán bảng ${kind === "packages" ? "kiện" : "chuyến bay"} từ Excel</summary><p class="muted">Copy các cột theo thứ tự: ${columns}. Có thể dán cả dòng tiêu đề. Xem trước rồi bấm áp dụng; bảng lỗi sẽ không thay form đang nhập.</p><textarea data-paste-table="${kind}" rows="5" aria-label="Bảng ${kind === "packages" ? "kiện" : "chuyến bay"} từ Excel" placeholder="Dán các ô Excel vào đây"></textarea><p class="paste-preview" data-paste-preview="${kind}" aria-live="polite">Chưa có bảng để xem trước.</p><div class="actions">${button("Dùng bảng " + (kind === "packages" ? "kiện" : "chuyến bay"), `apply-${kind}`)}${button("Copy mẫu cột", `copy-template-${kind}`, "ghost")}</div></details>`;
function newView() {
  const product = document.querySelector("#product")?.value || "OBC";
  shell(
    `<div class="page-title"><h2>Yêu cầu mới</h2></div><form id="new-form"><section class="panel"><h3>Thông tin lô</h3><div class="grid three">${select("Sản phẩm", "product", ["OBC", "AOG", "NFO"], product)}${field("Điểm đi (IATA)", "origin", "text", "", true, 'maxlength="3"')}${field("Điểm đến (IATA)", "destination", "text", "", true, 'maxlength="3"')}${field("Tên khách hàng", "customer", "text", "", true)}${field("Liên hệ khách", "contact", "text", "", true)}${select("Chiều hàng", "direction", ["Export", "Import", "Import US"])}${field("Giờ hàng sẵn sàng", "ready", "datetime-local", "", true)}${field("Deadline giao", "deadline", "datetime-local", "", true)}<div class="field wide"><label for="requestText">Yêu cầu gốc · ghi tự do</label><textarea id="requestText" name="requestText" rows="5" placeholder="Dán nguyên văn email, WhatsApp hoặc ghi chú khách gửi"></textarea></div></div></section><section class="panel"><h3>Kiện hàng</h3>${pasteArea("packages", "Kg · Dài · Rộng · Cao")}<div id="packages">${packageRow()}</div><div class="actions">${button("+ Thêm kiện", "add-package", "ghost")}</div></section><section class="panel" id="obc-section" ${product !== "OBC" ? "hidden" : ""}><h3>Chuyến bay ứng viên</h3><p class="muted">Chuyến transit ngắn và self-transfer sẽ bị loại. Giờ bay/đến là giờ địa phương của sân bay.</p>${pasteArea("flights", "Hãng · Số hiệu · Hạng vé · Bay · Đến · Transit giờ · Vé USD · Self-transfer")}<div id="flights">${flightRow()}</div><div class="actions">${button("+ Thêm chuyến", "add-flight", "ghost")}</div></section><section class="panel"><h3>Chi phí và phương án</h3><div id="rate-result"></div><div id="quote-result"></div><div class="actions">${button("Tính phương án", "calculate")}</div></section></form>`,
    "Yêu cầu mới",
  );
}
function values(form) {
  return Object.fromEntries(new FormData(form));
}
function collectRows(selector, fields) {
  return [...document.querySelectorAll(selector)].map((el) =>
    Object.fromEntries(
      fields.map((key) => [
        key,
        el.querySelector(`[name="${key}"]`)?.type === "checkbox"
          ? el.querySelector(`[name="${key}"]`).checked
          : el.querySelector(`[name="${key}"]`)?.value,
      ]),
    ),
  );
}
function pastedRows(kind) {
  const text = document.querySelector(`[data-paste-table="${kind}"]`)?.value;
  return kind === "packages" ? parsePackageTable(text) : parseFlightTable(text);
}
function previewPaste(kind) {
  const preview = document.querySelector(`[data-paste-preview="${kind}"]`);
  if (!preview) return;
  try {
    const result = pastedRows(kind);
    preview.textContent = `${result.length} dòng hợp lệ. Bấm “Dùng bảng” để thay các dòng đang nhập.`;
    preview.classList.remove("invalid");
  } catch (error) {
    preview.textContent = error.message;
    preview.classList.add("invalid");
  }
}
function applyPaste(kind) {
  const result = pastedRows(kind);
  document.querySelector(kind === "packages" ? "#packages" : "#flights").innerHTML =
    result.map(kind === "packages" ? packageRow : flightRow).join("");
  invalidateQuote();
  notify(`Đã đưa ${result.length} ${kind === "packages" ? "kiện" : "chuyến"} vào form.`);
}
function invalidateQuote() {
  if (!document.querySelector("#new-form")) return;
  document.querySelector("#quote-result").innerHTML = "";
  draft = null;
  chosen = null;
  latestQuote = [];
}
function validateNew() {
  const form = document.querySelector("#new-form");
  if (!form.reportValidity()) return null;
  const v = values(form);
  const packages = collectRows(".package-row", [
    "kg",
    "length",
    "width",
    "height",
  ]);
  const flights =
    v.product === "OBC"
      ? collectRows(".flight-row", [
          "airline",
          "number",
          "cabin",
          "departure",
          "arrival",
          "transitHours",
          "ticket",
          "selfTransfer",
        ])
      : [];
  if (v.product === "OBC" && !flights.length)
    throw new Error("Cần ít nhất một chuyến ứng viên.");
  return {
    ...v,
    origin: v.origin.toUpperCase(),
    destination: v.destination.toUpperCase(),
    packages,
    flights,
  };
}
function calculate() {
  const input = validateNew();
  if (!input) return;
  draft = input;
  chosen = null;
  const output = document.querySelector("#quote-result");
  if (input.product === "OBC") {
    latestQuote = quoteObc(
      {
        ...input,
        readyUtc: toUtc(input.ready, "Asia/Ho_Chi_Minh"),
        deadlineUtc: toUtc(input.deadline, "Asia/Ho_Chi_Minh"),
        flights: input.flights.map((f) => ({
          ...f,
          departure: toUtc(
            f.departure,
            rows("CT_Airports").find((a) => a.Code === input.origin)?.TimeZone,
          ),
          arrival: toUtc(
            f.arrival,
            rows("CT_Airports").find((a) => a.Code === input.destination)
              ?.TimeZone,
          ),
        })),
      },
      rows("CT_BaggagePolicy"),
      settings,
    );
    if (!latestQuote.length)
      throw new Error(
        "Không có chuyến hợp lệ hoặc thiếu chính sách hành lý. Kiểm tra giờ ready/deadline, transit, self-transfer và CT_BaggagePolicy.",
      );
    output.innerHTML = `<h3>3 phương án phù hợp nhất</h3>${latestQuote.map((x) => `<div class="option" data-option="${x.option}"><h4>Phương án ${x.option} · ${esc(x.airline)} ${esc(x.number)}</h4><div class="option-price">${money(x.price)} USD</div><p>${esc(x.reason)} · ${esc(x.warning)}</p><p class="muted">First Mile ${money(x.first)} + Vé ${money(x.ticket)} + Excess ${money(x.excess)} + Flyer ${money(x.flyer)} + Profit ${money(x.profit)} + Last Mile ${money(x.last)}</p>${button("Chọn phương án " + x.option, "choose-option", "ghost")}</div>`).join("")}<div class="actions">${button("Copy bảng phương án", "copy-option-table", "ghost")}</div>`;
  } else {
    const rate = routeRate(
      input.product,
      input.origin,
      input.destination,
      rows("CT_AFRates"),
    );
    if (!rate) throw new Error("Chưa có cước cho route này trong CT_AFRates.");
    latestQuote = [
      {
        option: "A",
        price: Number(rate.Rate),
        reason: `${rate.Carrier || ""} · ${rate.Unit || "kg"}`,
        warning: "Cần OPS xác nhận cước và điều kiện trước khi gửi",
        rate,
      },
    ];
    chosen = latestQuote[0];
    output.innerHTML = `<div class="option selected"><h4>Cước tham chiếu ${esc(input.product)}</h4><div class="option-price">${money(rate.Rate)} ${esc(rate.Currency)}</div><p>${esc(chosen.warning)}</p></div><div class="actions">${button("Copy bảng phương án", "copy-option-table", "ghost")}</div>`;
    showMessage(quoteMessage(), true);
  }
}
function optionsTsv() {
  const clean = (value) => String(value ?? "").replace(/[\t\r\n]+/g, " ");
  return [
    "Phương án\tHãng\tChuyến\tGiá\tTiền tệ\tLý do\tCảnh báo",
    ...latestQuote.map((item) =>
      [
        item.option,
        item.airline || item.rate?.Carrier,
        item.number,
        item.price,
        item.rate?.Currency || "USD",
        item.reason,
        item.warning,
      ].map(clean).join("\t"),
    ),
  ].join("\n");
}
function template(key, shipment, option) {
  const fallback = {
    quote: "Báo giá {code}: {origin} → {destination}, {price} {currency}. Phương án {option}.",
    update: "Cập nhật lô {code}: {milestone}. Dự kiến {deadline}.",
    delivered: "Lô {code} đã giao hàng. POD đã lưu trong hồ sơ lô. Cảm ơn quý khách.",
    followup: "Chào {customer}, Trustana xin hỏi phản hồi về báo giá lô {code} ({origin} → {destination}). Xin cảm ơn.",
  };
  const raw =
    rows("CT_MessageTemplates").find(
      (x) =>
        x.TemplateKey === key &&
        (x.Product === "*" || x.Product === shipment.Product),
    )?.Body || fallback[key] || "";
  const body = key === "quote"
    ? raw.replace(/\{price\}\s*USD\b/, "{price} {currency}")
    : raw;
  return body.replace(
    /\{(\w+)\}/g,
    (_, x) =>
      ({
        code: shipment.Code,
        customer: shipment.Customer,
        origin: shipment.Origin,
        destination: shipment.Destination,
        price: money(option?.price),
        currency: option?.rate?.Currency || "USD",
        option: option?.option,
        milestone: shipment.NextMilestone || shipment.Status,
        deadline: dateText(shipment.NextDeadline),
      })[x] ?? "",
  );
}
function quoteMessage() {
  if (!chosen || !draft) throw new Error("Hãy chọn phương án trước.");
  const code = nextCode(draft.product, rows("CT_Shipments"));
  return template(
    "quote",
    {
      Code: code,
      Product: draft.product,
      Origin: draft.origin,
      Destination: draft.destination,
    },
    chosen,
  );
}
function showMessage(message, save = false) {
  const out = document.querySelector("#quote-result");
  out.insertAdjacentHTML(
    "beforeend",
    `<div class="panel"><h3>Tin báo giá để gửi khách</h3><textarea id="customer-message" class="message-draft" rows="4">${esc(message)}</textarea><p class="muted">Có thể sửa lời nhắn trước khi copy. Nội dung này sẽ được lưu cùng lô.</p><div class="actions">${button("Copy", "copy-message")}${navigator.share ? button("Chia sẻ", "share-message", "ghost") : ""}${save ? button("Lưu lô · Chờ khách phản hồi", "save-shipment") : ""}</div></div>`,
  );
}
async function saveShipment() {
  if (!draft || !chosen) throw new Error("Cần tính và chọn phương án.");
  const quoteText = document.querySelector("#customer-message")?.value.trim();
  if (!quoteText) throw new Error("Cần có tin báo giá trước khi lưu lô.");
  const code = nextCode(draft.product, rows("CT_Shipments"));
  const shipment = await add("CT_Shipments", {
    Title: draft.customer.startsWith("TEST") ? `TEST ${code}` : code,
    Code: code,
    Product: draft.product,
    Stage: "Báo giá",
    Status: "Chờ khách phản hồi",
    Owner: account.name || account.username,
    Origin: draft.origin,
    Destination: draft.destination,
    Direction: draft.direction,
    ReadyAt: toUtc(draft.ready, "Asia/Ho_Chi_Minh"),
    Deadline: toUtc(draft.deadline, "Asia/Ho_Chi_Minh"),
    PackagesJson: JSON.stringify(draft.packages),
    FlightsJson: JSON.stringify(draft.flights),
    QuoteJson: JSON.stringify(latestQuote),
    SelectedOptionJson: JSON.stringify(chosen),
    NextMilestone: "Khách phản hồi báo giá",
    NextDeadline: toUtc(draft.deadline, "Asia/Ho_Chi_Minh"),
    Customer: draft.customer,
    CustomerContact: draft.contact,
    CreatedAt: new Date().toISOString(),
    RequestText: draft.requestText,
    QuoteMessage: quoteText,
  });
  await event(code, "Created", `Tạo lô ${code}`, "Tạo báo giá");
  draft = null;
  chosen = null;
  location.hash = `#/shipment/${encodeURIComponent(shipment.Code)}`;
  notify("Đã lưu lô. Chờ khách phản hồi.");
}
function activeShipment() {
  return rows("CT_Shipments").find(
    (x) => x.Code === decodeURIComponent(route().split("/")[2] || ""),
  );
}
function handoffText(x) {
  const pendingTasks = rows("CT_Tasks").filter(
    (task) => task.ShipmentCode === x.Code && task.Status !== "Done",
  );
  const unreadAlerts = rows("CT_ShipmentEvents").filter(
    (item) => item.ShipmentCode === x.Code && item.EventType === "Alert" && !item.AcknowledgedAt,
  );
  return [
    `Bàn giao ca · ${x.Code} · ${x.Product}`,
    `${x.Origin} → ${x.Destination} · ${x.Stage} · ${x.Status}`,
    x.Stage === "Đã đóng"
      ? "Mốc kế tiếp: không còn · đã đóng lô"
      : `Mốc kế tiếp: ${x.NextMilestone || "Chưa có"} · ${dateText(x.NextDeadline)}`,
    `Việc đang mở: ${pendingTasks.length} · Cảnh báo chưa đọc: ${unreadAlerts.length}`,
    x.HandoffNote ? `Ghi chú OPS: ${x.HandoffNote}` : "",
  ].filter(Boolean).join("\n");
}
function ensureNoAlert(code) {
  if (
    rows("CT_ShipmentEvents").some(
      (x) =>
        x.ShipmentCode === code && x.EventType === "Alert" && !x.AcknowledgedAt,
    )
  )
    throw new Error("Cần bấm Đã đọc ở cảnh báo trước khi đi tiếp.");
}
function titleForShipment(code, title) {
  return rows("CT_Shipments")
    .find((x) => x.Code === code)
    ?.Title?.startsWith("TEST ")
    ? title.startsWith("TEST ") ? title : `TEST ${title}`
    : title;
}
function eventDetailsForDisplay(item) {
  if (item.EventType !== "Edit") return item.Details;
  let history;
  try {
    history = JSON.parse(item.Details);
  } catch {
    return item.Details;
  }
  const names = {
    Owner: "người phụ trách",
    Customer: "tên khách",
    CustomerContact: "liên hệ khách",
    NextMilestone: "mốc kế tiếp",
    NextDeadline: "deadline mốc",
    Deadline: "deadline giao",
    HandoffNote: "bàn giao ca",
    RequestText: "yêu cầu gốc",
  };
  const changed = Object.entries(history.after || {})
    .filter(([key, value]) => {
      const previous = history.before?.[key];
      if (["NextDeadline", "Deadline"].includes(key) && value && previous) {
        try {
          return new Date(previous).getTime() !== new Date(toUtc(value, "Asia/Ho_Chi_Minh")).getTime();
        } catch { /* Compare original text below. */ }
      }
      return String(previous ?? "") !== String(value ?? "");
    })
    .map(([key]) => names[key] || key);
  return changed.length ? `Đã sửa: ${changed.join(", ")}.` : "Đã kiểm tra thông tin lô.";
}
function detailView(code) {
  const x = rows("CT_Shipments").find((s) => s.Code === code);
  if (!x) {
    shell(
      '<section class="panel">Không tìm thấy lô. <a href="#/shipments">Về bảng lô</a></section>',
      "Chi tiết lô",
    );
    return;
  }
  const tasks = rows("CT_Tasks").filter((t) => t.ShipmentCode === code),
    events = rows("CT_ShipmentEvents")
      .filter((e) => e.ShipmentCode === code)
      .map((e) => ({ ...e, Details: eventDetailsForDisplay(e) }));
  const pendingAlert = events.find(
    (e) => e.EventType === "Alert" && !e.AcknowledgedAt,
  );
  const zone = rows("CT_Airports").find(
    (a) => a.Code === x.Destination,
  )?.TimeZone;
  const flightZone =
    x.FlightTimeZone ||
    rows("CT_Airports").find((a) => a.Code === x.Origin)?.TimeZone;
  const selected = JSON.parse(x.SelectedOptionJson || "{}");
  shell(
    `<div class="page-title"><h2>${esc(code)} <span class="pill">${esc(x.Product)}</span></h2><span class="pill">${esc(x.Stage)} · ${esc(x.Status)}</span></div>${pendingAlert ? `<div class="warning"><strong>Cần đọc trước khi tiếp tục:</strong> ${esc(pendingAlert.Details)}<div class="actions"><button data-action="ack-alert" data-id="${pendingAlert.id}">Đã đọc</button></div></div>` : ""}<section class="panel"><h3>Thông tin lô</h3><p><strong>${esc(x.Origin)} → ${esc(x.Destination)}</strong> · ${esc(x.Customer)} · Phụ trách ${esc(x.Owner)}</p><p>Hàng sẵn sàng ${dateText(x.ReadyAt)} · Deadline ${dateText(x.Deadline)}</p><p>Mốc kế tiếp: ${esc(x.NextMilestone || "—")} · ${dateText(x.NextDeadline)}</p>${x.Warning ? `<p class="warning">${esc(x.Warning)}</p>` : ""}<div class="actions">${["Chờ khách phản hồi", "Khách đồng ý"].includes(x.Status) ? button("Win · Bắt đầu làm hàng", "win") : ""}${button("Copy cập nhật", "copy-update", "ghost")}${navigator.share ? button("Chia sẻ", "share-update", "ghost") : ""}</div></section><section class="panel"><h3>Sửa thông tin</h3><form id="edit-form"><div class="grid three">${field("Người phụ trách", "owner", "text", x.Owner, true)}${field("Tên khách", "customer", "text", x.Customer, true)}${field("Liên hệ khách", "contact", "text", x.CustomerContact, true)}${field("Mốc kế tiếp", "milestone", "text", x.NextMilestone, true)}${field("Deadline mốc", "nextDeadline", "datetime-local", inputTime(x.NextDeadline, "Asia/Ho_Chi_Minh"), true)}${field("Deadline giao", "deadline", "datetime-local", inputTime(x.Deadline, "Asia/Ho_Chi_Minh"), true)}</div><div class="actions"><button type="submit">Lưu thay đổi</button></div></form></section>${
      x.Stage !== "Báo giá"
        ? `<section class="panel"><h3>Việc cần làm</h3>${tasks.length ? tasks.map((t) => `<div class="task"><div><strong>${esc(t.Title)}</strong> <span class="pill">${esc(t.Status)}</span><p class="muted">Hạn ${dateText(t.Deadline)} ${t.EvidenceRequired === "Yes" ? "· Cần bằng chứng" : ""}</p>${t.EvidenceUrl ? `<a href="${esc(t.EvidenceUrl)}" target="_blank" rel="noopener">Xem bằng chứng</a>` : ""}</div><div class="actions">${t.EvidenceRequired === "Yes" && !t.EvidenceUrl ? `<label class="button">Chụp / tải bằng chứng<input type="file" accept="image/*" capture="environment" data-upload-task="${t.id}" hidden></label>` : ""}${t.Status !== "Done" ? `<button data-action="complete-task" data-id="${t.id}" ${t.EvidenceRequired === "Yes" && !t.EvidenceUrl ? "disabled" : ""}>Hoàn thành</button>` : ""}</div></div>`).join("") : '<p class="muted">Chưa có việc theo luật.</p>'}</section><section class="panel"><h3>Chuyến bay và giờ địa phương</h3><form id="flight-form"><div class="grid three">${field("Số hiệu chuyến", "flightNumber", "text", x.FlightNumber || selected.number, true)}${field("Giờ bay địa phương", "departure", "datetime-local", inputTime(x.DepartureAt || selected.departure, flightZone), true)}${field("Giờ đến địa phương", "arrival", "datetime-local", inputTime(x.ArrivalAt || selected.arrival, zone), true)}${select(
            "Múi giờ nơi bay",
            "flightZone",
            rows("CT_Airports").map((a) => a.TimeZone),
            flightZone,
          )}</div><p>Giờ Việt Nam: ${localTime(x.DepartureAt, "Asia/Ho_Chi_Minh") || "—"} · Giờ nơi đến: ${localTime(x.ArrivalAt, zone) || "—"}</p><button type="submit">Lưu chuyến bay</button></form></section><section class="panel"><h3>Sự kiện phát sinh</h3><form id="event-form"><div class="grid">${field("Sự kiện", "eventTitle", "text", "", true)}<div class="field wide"><label for="eventDetails">Chi tiết</label><textarea id="eventDetails" name="eventDetails"></textarea></div></div><button type="submit">Ghi sự kiện</button></form><hr>${events.map((e) => `<p><strong>${esc(e.Title)}</strong> · ${dateText(e.OccurredAt)} · ${esc(e.Actor)}<br>${esc(e.Details)}</p>`).join("")}</section><section class="panel"><h3>Giao hàng, đóng lô</h3>${x.PODUrl ? `<p><a href="${esc(x.PODUrl)}" target="_blank" rel="noopener">Xem POD</a></p>` : `<label class="button">Chụp / tải POD<input type="file" accept="image/*" capture="environment" id="pod-file" hidden></label>`}<div class="actions">${button("Delivered · Đóng lô", "deliver", pendingAlert || !x.PODUrl || tasks.some((t) => t.Status !== "Done") ? "ghost" : "")}</div><p class="muted">Cần POD, hoàn tất việc và đọc cảnh báo trước khi đóng lô.</p></section>`
        : ""
    }`,
    `Lô ${code}`,
  );
  const infoActions = document.querySelector('.content [data-action="copy-update"]')?.parentElement;
  if (x.Stage === "Đã đóng") {
    const milestone = infoActions?.closest("section")?.querySelectorAll(":scope > p")[2];
    if (milestone) milestone.textContent = "Mốc kế tiếp: không còn (đã đóng lô).";
  }
  infoActions?.insertAdjacentHTML(
    "beforebegin",
    `<div class="field"><label for="update-message">Tin cập nhật cho khách · có thể sửa trước khi copy</label><textarea id="update-message" class="message-draft" rows="4">${esc(template(x.Stage === "Đã đóng" ? "delivered" : "update", x))}</textarea><p class="muted">Copy hoặc chia sẻ chỉ chuẩn bị nội dung, chưa ghi nhận là đã gửi.</p></div>`,
  );
  infoActions?.insertAdjacentHTML("beforeend", button("Copy bàn giao ca", "copy-handoff", "ghost"));
  const editSection = document.querySelector("#edit-form")?.closest("section");
  if (x.RequestText || x.QuoteMessage)
    editSection?.insertAdjacentHTML(
      "beforebegin",
      `${x.RequestText ? `<section class="panel"><h3>Yêu cầu gốc</h3><pre class="original-text">${esc(x.RequestText)}</pre>${button("Copy yêu cầu gốc", "copy-request", "ghost")}</section>` : ""}${x.QuoteMessage ? `<section class="panel"><h3>Tin báo giá đã lưu</h3><pre class="original-text">${esc(x.QuoteMessage)}</pre>${button("Copy báo giá", "copy-saved-quote", "ghost")}</section>` : ""}`,
    );
  document
    .querySelector("#edit-form .grid")
    ?.insertAdjacentHTML(
      "beforeend",
      `<div class="field wide"><label for="handoff">Bàn giao ca · việc ca sau cần biết</label><textarea id="handoff" name="handoff">${esc(x.HandoffNote)}</textarea></div><div class="field wide"><label for="requestText">Yêu cầu gốc · ghi tự do</label><textarea id="requestText" name="requestText" rows="5">${esc(x.RequestText)}</textarea></div>`,
    );
  const deliver = document.querySelector('[data-action="deliver"]');
  if (deliver)
    deliver.disabled =
      x.Stage !== "Giao hàng" ||
      !!pendingAlert ||
      !x.PODUrl ||
      tasks.some((t) => t.Status !== "Done") ||
      x.Stage === "Đã đóng";
  if (x.Stage === "Đã đóng") {
    editSection?.remove();
    document.querySelector("#flight-form")?.replaceWith(document.createTextNode("Lô đã đóng. Giờ chuyến bay được giữ để tra cứu."));
    document.querySelector("#event-form")?.remove();
    document.querySelectorAll('[data-action="complete-task"], input[data-upload-task]')
      .forEach((control) => (control.closest("label") || control).remove());
  }
}
async function event(code, type, title, details) {
  return add("CT_ShipmentEvents", {
    Title: titleForShipment(code, title),
    ShipmentCode: code,
    EventType: type,
    Details: details,
    Actor: account.name || account.username,
    OccurredAt: new Date().toISOString(),
  });
}
async function win(x) {
  const rules = matchingRules(x, rows("CT_Rules"), "Win");
  for (const r of rules)
    await add("CT_Tasks", {
      Title: titleForShipment(x.Code, r.TaskTitle || r.Title),
      ShipmentCode: x.Code,
      RuleKey: r.RuleKey,
      Status: "Open",
      Owner: x.Owner,
      Deadline: new Date(
        Date.now() + Number(r.DueHours || 0) * 3600000,
      ).toISOString(),
      EvidenceRequired: r.EvidenceRequired,
    });
  await update("CT_Shipments", x.id, {
    Stage: "Làm hàng",
    Status: "Đang làm hàng",
    NextMilestone: "Hoàn thành việc theo quy trình",
    NextDeadline: rules.length
      ? new Date(
          Date.now() +
            Math.min(...rules.map((r) => Number(r.DueHours || 0))) * 3600000,
        ).toISOString()
      : x.Deadline,
  });
  await event(
    x.Code,
    "Win",
    "Khách đồng ý",
    `Sinh ${rules.length} việc từ CT_Rules`,
  );
  notify("Đã chuyển sang làm hàng và tạo việc.");
}
async function saveEdit(form) {
  if (!form.reportValidity()) return;
  const x = activeShipment(),
    v = values(form);
  if (x.Stage === "Đã đóng") throw new Error("Lô đã đóng, không thể sửa thông tin.");
  const before = {
    Owner: x.Owner,
    Customer: x.Customer,
    CustomerContact: x.CustomerContact,
    NextMilestone: x.NextMilestone,
    NextDeadline: x.NextDeadline,
    Deadline: x.Deadline,
    HandoffNote: x.HandoffNote,
    RequestText: x.RequestText,
  };
  await update("CT_Shipments", x.id, {
    Owner: v.owner,
    Customer: v.customer,
    CustomerContact: v.contact,
    NextMilestone: v.milestone,
    NextDeadline: toUtc(v.nextDeadline, "Asia/Ho_Chi_Minh"),
    Deadline: toUtc(v.deadline, "Asia/Ho_Chi_Minh"),
    HandoffNote: v.handoff,
    RequestText: v.requestText,
  });
  await event(
    x.Code,
    "Edit",
    "Sửa thông tin",
    JSON.stringify({
      before,
      after: {
        Owner: v.owner,
        Customer: v.customer,
        CustomerContact: v.contact,
        NextMilestone: v.milestone,
        NextDeadline: v.nextDeadline,
        Deadline: v.deadline,
        HandoffNote: v.handoff,
        RequestText: v.requestText,
      },
    }),
  );
  notify("Đã lưu và ghi lịch sử sửa.");
}
async function saveFlight(form) {
  if (!form.reportValidity()) return;
  const x = activeShipment(),
    v = values(form);
  if (x.Stage === "Đã đóng") throw new Error("Lô đã đóng, không thể đổi chuyến bay.");
  ensureNoAlert(x.Code);
  if (
    rows("CT_Tasks").some(
      (t) => t.ShipmentCode === x.Code && t.Status !== "Done",
    )
  )
    throw new Error("Cần hoàn thành mọi việc trước khi chuyển sang Giao hàng.");
  await update("CT_Shipments", x.id, {
    FlightNumber: v.flightNumber,
    DepartureAt: toUtc(v.departure, v.flightZone),
    ArrivalAt: toUtc(
      v.arrival,
      rows("CT_Airports").find((a) => a.Code === x.Destination)?.TimeZone,
    ),
    FlightTimeZone: v.flightZone,
    Stage: "Giao hàng",
    Status: "Đang vận chuyển",
    NextMilestone: "Chuyến bay đến",
    NextDeadline: toUtc(
      v.arrival,
      rows("CT_Airports").find((a) => a.Code === x.Destination)?.TimeZone,
    ),
  });
  await event(
    x.Code,
    "Flight",
    "Cập nhật chuyến bay",
    `${v.flightNumber}: ${v.departure} → ${v.arrival}`,
  );
  notify("Đã lưu chuyến bay.");
}
async function saveEvent(form) {
  if (!form.reportValidity()) return;
  const x = activeShipment(),
    v = values(form),
    matching = matchingRules(x, rows("CT_Rules"), v.eventTitle);
  if (x.Stage === "Đã đóng") throw new Error("Lô đã đóng, hãy ghi case nếu cần rút kinh nghiệm.");
  await event(x.Code, "Event", v.eventTitle, v.eventDetails);
  for (const r of matching)
    await event(x.Code, "Alert", v.eventTitle, r.Message);
  if (matching.length) notify("Có cảnh báo cần đọc trước khi đi tiếp.");
  else notify("Đã ghi sự kiện.");
}
async function deliver(x) {
  if (x.Stage !== "Giao hàng")
    throw new Error("Cần cập nhật chuyến bay và chuyển sang Giao hàng trước.");
  if (!x.PODUrl) throw new Error("Cần tải POD trước khi đóng lô.");
  if (
    rows("CT_Tasks").some(
      (t) => t.ShipmentCode === x.Code && t.Status !== "Done",
    )
  )
    throw new Error("Còn việc chưa hoàn thành.");
  if (
    rows("CT_ShipmentEvents").some(
      (e) =>
        e.ShipmentCode === x.Code &&
        e.EventType === "Alert" &&
        !e.AcknowledgedAt,
    )
  )
    throw new Error("Cần đọc cảnh báo trước.");
  await update("CT_Shipments", x.id, {
    Stage: "Đã đóng",
    Status: "Delivered",
    NextMilestone: "",
    DeliveredAt: new Date().toISOString(),
  });
  await event(x.Code, "Delivered", "Đã giao hàng", "Có POD");
  notify("Đã đóng lô.");
}
function followupView() {
  const list = rows("CT_Shipments").filter(
    (x) => x.Status === "Chờ khách phản hồi",
  );
  shell(
    `<div class="page-title"><h2>Follow-up</h2></div><section class="panel">${list.map((x) => `<div class="task"><div><a href="#/shipment/${esc(x.Code)}">${esc(x.Code)}</a> · ${esc(x.Customer)} · chờ ${Math.max(0, Math.round((Date.now() - new Date(x.CreatedAt || x.ReadyAt)) / 3600000))} giờ</div><div class="actions"><button type="button" data-action="copy-followup" data-id="${esc(x.id)}">Copy tin nhắc khách</button>${navigator.share ? `<button type="button" class="ghost" data-action="share-followup" data-id="${esc(x.id)}">Chia sẻ</button>` : ""}<select data-followup="${x.id}" aria-label="Ghi phản hồi ${esc(x.Code)}"><option value="">Ghi phản hồi</option><option>Đồng ý</option><option>Từ chối</option><option>Hỏi lại</option></select></div></div>`).join("") || "<p>Không có lô đang chờ.</p>"}</section>`,
    "Follow-up",
  );
}
function casesView() {
  const list = rows("CT_Cases");
  shell(
    `<div class="page-title"><h2>Thư viện case</h2></div><section class="panel"><div class="field"><label>Tìm theo tag</label><input id="case-search" placeholder="Nhập tag"></div><div id="case-list">${list.map((x) => `<article class="option" data-tags="${esc(x.Tags)}"><h4>${esc(x.Title)} <span class="pill">${x.ApprovalStatus === "Approved" ? "Đã duyệt" : "Chờ CX duyệt"}</span></h4><p>${esc(x.Situation)}</p><p>${esc(x.Resolution)}</p><p>${esc(x.Prevention)}</p><span class="pill">${esc(x.Tags)}</span>${x.ApprovalStatus !== "Approved" ? `<div class="actions"><button data-action="approve-case" data-id="${esc(x.id)}">CX Manager duyệt thành luật</button></div>` : `<p class="muted">Luật: ${esc(x.RuleKey)} · Người duyệt: ${esc(x.ApprovedBy)}</p>`}</article>`).join("")}</div></section><section class="panel"><h3>Ghi case và đề xuất luật</h3><form id="case-form"><div class="grid">${field("Tên case", "caseTitle", "text", "", true)}${field("Mã lô", "shipmentCode")}${field("Tình huống", "situation", "text", "", true)}${field("Cách xử lý", "resolution", "text", "", true)}${field("Cách tránh", "prevention", "text", "", true)}${field("Tag", "tags")}${select("Sản phẩm áp dụng", "caseProduct", ["OBC", "AOG", "NFO", "*"])}${field("Route (ví dụ SGN-LAX hoặc *)", "caseRoute", "text", "*", true)}${field("Số kiện tối thiểu", "caseMinPackages", "number", "0", true, 'min="0"')}${field("Khi nào áp dụng (Win hoặc tên sự kiện)", "caseTrigger", "text", "Win", true)}${select("Mức cảnh báo", "caseSeverity", ["info", "warning", "danger"])}${field("Thông báo cho OPS", "caseMessage", "text", "", true)}${field("Việc cần làm", "caseTaskTitle", "text", "", true)}${select("Cần bằng chứng", "caseEvidence", ["No", "Yes"])}${field("Hạn sau Win (giờ)", "caseDueHours", "number", "2", true, 'min="0"')}</div><div class="actions"><button type="submit">Lưu case · Chờ CX duyệt</button></div></form></section>`,
    "Case",
  );
}
async function approveCase(id) {
  const item = rows("CT_Cases").find((x) => x.id === id);
  if (!item || item.ApprovalStatus === "Approved") return;
  const key = `case-${id}`;
  if (!rows("CT_Rules").some((x) => x.RuleKey === key)) {
    await add("CT_Rules", {
      Title: item.Title.startsWith("TEST")
        ? `TEST luật ${item.Title.slice(5)}`
        : `Luật ${item.Title}`,
      RuleKey: key,
      Product: item.Product,
      Route: item.Route,
      MinPackages: Number(item.MinPackages || 0),
      Trigger: item.Trigger,
      Severity: item.Severity,
      Message: item.RuleMessage,
      TaskTitle: item.TaskTitle,
      EvidenceRequired: item.EvidenceRequired,
      DueHours: Number(item.DueHours || 0),
      Active: "Yes",
      EffectiveAt: new Date().toISOString(),
      SourceCaseId: id,
    });
  }
  await update("CT_Cases", id, {
    ApprovalStatus: "Approved",
    ApprovedBy: account.name || account.username,
    ApprovedAt: new Date().toISOString(),
    RuleKey: key,
  });
  notify("Đã duyệt case và tạo luật cho lô mới.");
}
function remindersView() {
  const now = Date.now(),
    shipments = rows("CT_Shipments");
  const followups = shipments.filter(
    (x) => x.Status === "Chờ khách phản hồi" && new Date(x.NextDeadline) < now,
  );
  const tasks = rows("CT_Tasks").filter(
    (x) => x.Status !== "Done" && new Date(x.Deadline) < now + 6 * 3600000,
  );
  const flights = shipments.filter(
    (x) =>
      x.Stage !== "Đã đóng" &&
      x.DepartureAt &&
      new Date(x.DepartureAt) < now + 6 * 3600000,
  );
  const arrivals = shipments.filter(
    (x) =>
      x.Stage !== "Đã đóng" &&
      x.ArrivalAt &&
      new Date(x.ArrivalAt) < now + 6 * 3600000,
  );
  shell(
    `<div class="page-title"><h2>Nhắc việc</h2></div><section class="panel"><h3>Follow-up quá hạn (${followups.length})</h3>${followups.map((x) => `<p><a href="#/shipment/${esc(x.Code)}">${esc(x.Code)}</a> · ${dateText(x.NextDeadline)}</p>`).join("")}</section><section class="panel"><h3>Task sắp tới hạn (${tasks.length})</h3>${tasks.map((x) => `<p>${esc(x.ShipmentCode)} · ${esc(x.Title)} · ${dateText(x.Deadline)}</p>`).join("")}</section><section class="panel"><h3>Lô sắp bay (${flights.length})</h3>${flights.map((x) => `<p>${esc(x.Code)} · ${dateText(x.DepartureAt)}</p>`).join("")}</section><section class="panel"><h3>Lô sắp đáp (${arrivals.length})</h3>${arrivals.map((x) => `<p>${esc(x.Code)} · ${dateText(x.ArrivalAt)}</p>`).join("")}<p class="muted">Sau này gửi qua Teams/email bằng Power Automate.</p></section>`,
    "Nhắc việc",
  );
}
function feedbackView() {
  shell(
    `<div class="page-title"><h2>Góp ý buổi họp</h2>${button("Xuất CSV", "export-feedback", "ghost")}</div><section class="panel"><form id="feedback-form"><div class="grid">${select("Màn hình", "page", ["Bảng lô", "Yêu cầu mới", "Chi tiết lô", "Follow-up", "Case", "Nhắc việc"])}${select("Ý kiến", "decision", ["Giữ", "Bỏ", "Sửa"])}<div class="field wide"><label>Ghi chú</label><textarea name="comment" required></textarea></div></div><button type="submit">Lưu góp ý</button></form></section><section class="panel">${rows(
      "CT_Feedback",
    )
      .map(
        (x) =>
          `<p><strong>${esc(x.Decision)}</strong> · ${esc(x.Page)} · ${esc(x.Comment)}</p>`,
      )
      .join("")}</section>`,
    "Góp ý",
  );
}
document.addEventListener("click", async (e) => {
  const target = e.target.closest("[data-action]");
  if (!target || busy) return;
  const action = target.dataset.action;
  try {
    setBusy(true);
    if (action === "login") {
      authError = "";
      loginView();
      await auth.loginRedirect({ scopes: config.scopes });
    } else if (action === "logout") {
      store.clear();
      await auth.logoutRedirect({ account });
    } else if (action === "initialize") {
      const progress = document.querySelector("#progress");
      await initialize((message) => {
        if (progress) progress.textContent = message;
      });
      notify("Đã kiểm tra và khởi tạo hệ thống.");
      render();
    } else if (action === "seed") {
      const progress = document.querySelector("#progress");
      await seed((message) => {
        if (progress) progress.textContent = message;
      });
      notify("Đã nạp dữ liệu mẫu vào các list trống.");
      render();
    } else if (action === "add-package") {
      document
        .querySelector("#packages")
        .insertAdjacentHTML("beforeend", packageRow());
      invalidateQuote();
    } else if (action === "add-flight") {
      document
        .querySelector("#flights")
        .insertAdjacentHTML("beforeend", flightRow());
      invalidateQuote();
    } else if (action === "apply-packages") applyPaste("packages");
    else if (action === "apply-flights") applyPaste("flights");
    else if (action === "copy-template-packages" || action === "copy-template-flights") {
      await navigator.clipboard.writeText(action.endsWith("packages") ? packageTemplate : flightTemplate);
      notify("Đã copy mẫu cột để dán vào Excel.");
    } else if (action === "calculate") calculate();
    else if (action === "choose-option") {
      chosen = latestQuote.find(
        (x) => x.option === target.closest("[data-option]")?.dataset.option,
      );
      document
        .querySelectorAll(".option")
        .forEach((el) =>
          el.classList.toggle("selected", el.dataset.option === chosen?.option),
        );
      document.querySelector("#quote-result .panel")?.remove();
      showMessage(quoteMessage(), true);
    } else if (action === "copy-message") {
      await navigator.clipboard.writeText(
        document.querySelector("#customer-message").value,
      );
      notify("Đã copy tin nhắn.");
    } else if (action === "copy-option-table") {
      await navigator.clipboard.writeText(optionsTsv());
      notify("Đã copy bảng phương án để dán vào Excel.");
    } else if (action === "share-message")
      await navigator.share({
        text: document.querySelector("#customer-message").value,
      });
    else if (action === "save-shipment") await saveShipment();
    else if (action === "win") await win(activeShipment());
    else if (action === "approve-case") await approveCase(target.dataset.id);
    else if (action === "complete-task") {
      const task = rows("CT_Tasks").find((x) => x.id === target.dataset.id);
      if (rows("CT_Shipments").find((x) => x.Code === task.ShipmentCode)?.Stage === "Đã đóng")
        throw new Error("Lô đã đóng, không thể sửa việc.");
      ensureNoAlert(task.ShipmentCode);
      if (task.EvidenceRequired === "Yes" && !task.EvidenceUrl)
        throw new Error("Task này cần bằng chứng trước khi hoàn thành.");
      await update("CT_Tasks", task.id, {
        Status: "Done",
        CompletedAt: new Date().toISOString(),
      });
      notify("Đã hoàn thành việc.");
    } else if (action === "ack-alert") {
      await update("CT_ShipmentEvents", target.dataset.id, {
        AcknowledgedBy: account.name || account.username,
        AcknowledgedAt: new Date().toISOString(),
      });
      notify("Đã ghi nhận cảnh báo.");
    } else if (action === "copy-update") {
      await navigator.clipboard.writeText(document.querySelector("#update-message").value);
      notify("Đã copy tin cập nhật.");
    } else if (action === "share-update")
      await navigator.share({ text: document.querySelector("#update-message").value });
    else if (action === "copy-request") {
      await navigator.clipboard.writeText(activeShipment().RequestText);
      notify("Đã copy yêu cầu gốc.");
    } else if (action === "copy-saved-quote") {
      await navigator.clipboard.writeText(activeShipment().QuoteMessage);
      notify("Đã copy báo giá đã lưu.");
    } else if (action === "copy-handoff") {
      await navigator.clipboard.writeText(handoffText(activeShipment()));
      notify("Đã copy tóm tắt bàn giao ca.");
    } else if (action === "copy-followup" || action === "share-followup") {
      const shipment = rows("CT_Shipments").find((item) => item.id === target.dataset.id);
      if (!shipment) throw new Error("Không tìm thấy lô đang chờ phản hồi.");
      const message = template("followup", shipment);
      if (action === "copy-followup") {
        await navigator.clipboard.writeText(message);
        notify("Đã copy tin nhắc khách.");
      } else await navigator.share({ text: message });
    } else if (action === "deliver") await deliver(activeShipment());
    else if (action === "export-feedback") {
      const columns = ["Page", "Decision", "Comment", "Actor", "CreatedAt"];
      const csv = [
        columns.join(","),
        ...rows("CT_Feedback").map((x) =>
          columns
            .map((k) => `"${String(x[k] || "").replaceAll('"', '""')}"`)
            .join(","),
        ),
      ].join("\r\n");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob(["\ufeff" + csv], { type: "text/csv" }),
      );
      link.download = "CT_Feedback.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  } catch (error) {
    if (action === "login") {
      authError = authMessage(error);
      loginView();
    } else fail(error);
  } finally {
    setBusy(false);
  }
});
document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (
    ![
      "edit-form",
      "flight-form",
      "event-form",
      "case-form",
      "feedback-form",
    ].includes(form.id)
  )
    return;
  e.preventDefault();
  if (busy) return;
  try {
    setBusy(true);
    if (form.id === "edit-form") await saveEdit(form);
    else if (form.id === "flight-form") await saveFlight(form);
    else if (form.id === "event-form") await saveEvent(form);
    else if (form.id === "case-form") {
      const v = values(form);
      await add("CT_Cases", {
        Title: v.caseTitle,
        ShipmentCode: v.shipmentCode,
        Situation: v.situation,
        Resolution: v.resolution,
        Prevention: v.prevention,
        Tags: v.tags,
        ApprovalStatus: "Pending",
        Product: v.caseProduct,
        Route: v.caseRoute.toUpperCase(),
        MinPackages: Number(v.caseMinPackages),
        Trigger: v.caseTrigger,
        Severity: v.caseSeverity,
        RuleMessage: v.caseMessage,
        TaskTitle: v.caseTaskTitle,
        EvidenceRequired: v.caseEvidence,
        DueHours: Number(v.caseDueHours),
      });
      notify("Đã lưu case, chờ CX Manager duyệt.");
    } else {
      const v = values(form);
      await add("CT_Feedback", {
        Title: v.comment.startsWith("TEST")
          ? `TEST Góp ý ${v.page}`
          : `Góp ý ${v.page}`,
        Page: v.page,
        Decision: v.decision,
        Comment: v.comment,
        Actor: account.name || account.username,
        CreatedAt: new Date().toISOString(),
      });
      notify("Đã lưu góp ý.");
    }
  } catch (error) {
    fail(error);
  } finally {
    setBusy(false);
  }
});
document.addEventListener("change", async (e) => {
  const input = e.target;
  if (busy) return;
  setBusy(true);
  try {
    if (input.name === "product" && route() === "/new") {
      const obc = input.value === "OBC";
      document.querySelector("#obc-section").hidden = !obc;
      document
        .querySelectorAll("#obc-section input, #obc-section select")
        .forEach((el) => (el.disabled = !obc));
      invalidateQuote();
    } else if (input.name?.startsWith("filter") || input.name === "night") {
      const params = new URLSearchParams();
      params.set(
        "product",
        document.querySelector('[name="filterProduct"]').value,
      );
      params.set("stage", document.querySelector('[name="filterStage"]').value);
      params.set("owner", document.querySelector('[name="filterOwner"]').value);
      params.set(
        "night",
        document.querySelector('[name="night"]').checked ? "1" : "0",
      );
      sessionStorage.setItem("ct-filters", params);
      shipmentsView();
    } else if (input.dataset.uploadTask) {
      const x = activeShipment(),
        file = input.files?.[0];
      if (x.Stage === "Đã đóng") throw new Error("Lô đã đóng, không thể tải bằng chứng mới.");
      if (!file) return;
      const url = await upload(x.Code, file);
      await update("CT_Tasks", input.dataset.uploadTask, { EvidenceUrl: url });
      notify("Đã tải bằng chứng.");
    } else if (input.id === "pod-file") {
      const x = activeShipment(),
        file = input.files?.[0];
      if (x.Stage === "Đã đóng") throw new Error("Lô đã đóng, không thể thay POD.");
      if (!file) return;
      const url = await upload(x.Code, file);
      await update("CT_Shipments", x.id, { PODUrl: url });
      await event(x.Code, "POD", "Đã tải POD", url);
      notify("Đã tải POD.");
    } else if (input.dataset.followup && input.value) {
      const x = rows("CT_Shipments").find(
        (s) => s.id === input.dataset.followup,
      );
      await event(x.Code, "FollowUp", "Khách phản hồi", input.value);
      if (input.value === "Từ chối" || input.value === "Đồng ý")
        await update("CT_Shipments", x.id, {
          Status: input.value === "Đồng ý" ? "Khách đồng ý" : "Khách từ chối",
        });
      notify("Đã ghi phản hồi.");
    } else if (input.closest("#new-form") && input.id !== "customer-message")
      invalidateQuote();
  } catch (error) {
    fail(error);
  } finally {
    setBusy(false);
  }
});
document.addEventListener("input", (e) => {
  if (e.target.dataset.pasteTable) previewPaste(e.target.dataset.pasteTable);
  if (e.target.closest("#new-form") && e.target.id !== "customer-message")
    invalidateQuote();
  if (e.target.id === "case-search") {
    const query = e.target.value.toLowerCase();
    document
      .querySelectorAll("[data-tags]")
      .forEach(
        (el) => (el.hidden = !el.dataset.tags.toLowerCase().includes(query)),
      );
  }
});
start();
