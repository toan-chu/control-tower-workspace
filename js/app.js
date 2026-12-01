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
  environment,
  freshShipmentCodes,
  cleanupPreview,
  cleanupTest,
  shipmentComments,
  recentComments,
  loadShipmentEvents,
  graphCallsLastMinute,
} from "./data/store.js";
import { migrateFormula, tileLabels, tileContext } from "./formulaTiles.js";
import {
  quoteObcDetails,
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
import { calculateFormula, initialFormula } from "./price.js";
import { commentTitle, presetTitle } from "./titles.js";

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
  filteredShipments = [],
  quoteCode = "",
  formulaDraft = null,
  formulaProduct = "OBC",
  formulaPreset = "",
  tileRowIndex = 0,
  paletteOpen = true,
  formulaDirty = false,
  formulaSampleCode = "",
  formulaPreviewTimer,
  toastTimer,
  selectedCode = sessionStorage.getItem("ct-selected-code") || "",
  recentActivity = [],
  commentsForShipment = [],
  commentsCode = "",
  commentsFetchedAt = 0,
  eventsLoadedCode = "",
  lastActivityFetch = 0,
  darkMode = localStorage.getItem("ct-theme") === "dark";
let requestStartedAt = null, dashboardFrom = "", dashboardTo = "", dashboardPeriod = "Tuần";
let messageLanguage = "VI";
document.documentElement.classList.toggle("dark-mode", darkMode);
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
const route = () => location.hash.slice(1) || "/cockpit";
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
const customerMoney = (n) => Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const presetName = (item) => item.PresetName || `${item.Product} chuẩn`;
const presetNames = (product) => {
  const active = rows("CT_PriceFormulas").filter((item) => item.Product === product && item.Active === "Yes");
  const names = [...new Set(active.map(presetName))];
  const preferred = presetName(active.find((item) => item.IsDefault === "Yes") || active.find((item) => presetName(item) === `${product} chuẩn`) || active[0] || { Product: product });
  return [preferred, ...names.filter((name) => name !== preferred)];
};
const activeFormula = (product, selected = "") => {
  const candidates = rows("CT_PriceFormulas").filter((item) => item.Product === product && item.Active === "Yes");
  const name = selected || presetName(candidates.find((item) => item.IsDefault === "Yes") || candidates.find((item) => presetName(item) === `${product} chuẩn`) || candidates[0] || { Product: product });
  const entry = candidates.filter((item) => presetName(item) === name)
    .sort((a, b) => Number(b.Version) - Number(a.Version))[0];
  if (!entry) throw new Error(`Chưa có công thức giá ${product}. Quản trị cần nạp công thức mẫu.`);
  const formula = JSON.parse(entry.FormulaJson);
  formula.version = Number(entry.Version);
  return formula;
};
const isAdmin = () => {
  const setting = rows("CT_Settings").find((item) => item.SettingKey === "AdminEmails");
  if (!setting) return environment === "test" && rows("CT_Settings").length === 0;
  return String(setting.SettingValue || "").split(/[;,\s]+/).some((mail) => mail.toLowerCase() === account?.username?.toLowerCase());
};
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
      await auth.acquireTokenRedirect({ scopes: config.scopes, account, redirectStartPage: location.href });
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
      renderPreserving();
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
  ["/cockpit", "Cockpit"], ["/shipments", "Bảng lô"], ["/followup", "Follow-up"],
  ["/cases", "Case"], ["/feedback", "Góp ý"],
];
function notificationItems() {
  const now = Date.now(), soon = now + 6 * 3600000;
  return [
    ...rows("CT_Shipments").filter((x) => x.Status === "Chờ khách phản hồi" && +new Date(x.NextDeadline) < now)
      .map((x) => ({ code: x.Code, label: `Follow-up quá hạn · ${x.Code}`, time: x.NextDeadline })),
    ...rows("CT_Tasks").filter((x) => x.Status !== "Done" && +new Date(x.Deadline) < soon)
      .map((x) => ({ code: x.ShipmentCode, label: `Việc sắp hạn · ${x.Title}`, time: x.Deadline })),
    ...rows("CT_Shipments").filter((x) => x.Stage !== "Đã đóng" && +new Date(x.DepartureAt) > now && +new Date(x.DepartureAt) < soon)
      .map((x) => ({ code: x.Code, label: `Sắp bay · ${x.FlightNumber || x.Code}`, time: x.DepartureAt })),
    ...rows("CT_Shipments").filter((x) => x.Stage !== "Đã đóng" && +new Date(x.ArrivalAt) > now && +new Date(x.ArrivalAt) < soon)
      .map((x) => ({ code: x.Code, label: `Sắp đáp · ${x.FlightNumber || x.Code}`, time: x.ArrivalAt })),
  ].sort((a, b) => +new Date(a.time) - +new Date(b.time));
}
function clockMarkup(code = selectedCode) {
  const shipment = rows("CT_Shipments").find((x) => x.Code === code);
  const airport = rows("CT_Airports").find((x) => x.Code === shipment?.Destination);
  const now = new Date();
  const format = (zone) => new Intl.DateTimeFormat("vi-VN", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  return `VN ${format("Asia/Ho_Chi_Minh")}${airport?.TimeZone ? ` ⇄ ${esc(airport.Code)} ${format(airport.TimeZone)}` : ""}`;
}
function shell(content, title) {
  const current = route(), links = isAdmin() ? [...nav, ["/admin", "Quản trị"]] : nav;
  const alerts = notificationItems();
  root.innerHTML = `<div class="app ${environment === "test" ? "test-env" : ""}">${environment === "test" ? '<div class="test-banner">MÔI TRƯỜNG THỬ – dữ liệu sẽ bị xoá</div>' : ""}
    <header class="topbar"><div class="brand"><img src="assets/trustana-logo.png" alt="Trustana"><strong>Control Tower</strong></div><div class="top-actions">
      <label class="quick-search"><span class="sr-only">Tìm nhanh</span><input id="quick-search" placeholder="Tìm lô, khách, chuyến…" autocomplete="off"><kbd>Ctrl K</kbd></label>
      <button data-action="refresh" class="icon-button ghost" aria-label="Làm mới" title="Làm mới"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 7a9 9 0 0 0-15-2L3 7m0-4v4h4M4 17a9 9 0 0 0 15 2l2-2m0 4v-4h-4"/></svg></button>
      <button data-action="notifications" class="icon-button ghost" aria-label="Nhắc việc" title="Nhắc việc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 10h18c0-2-3-3-3-10M10 21h4"/></svg><b>${alerts.length}</b></button>
      <a class="button primary-new" href="#/new">+ Yêu cầu mới</a><div class="top-user"><span>${esc(account?.name || account?.username)}</span></div>
      <button data-action="theme" class="icon-button ghost" aria-label="Giao diện ${darkMode ? "sáng" : "tối"}" title="Đổi sáng tối">${darkMode ? "☀" : "☾"}</button>
      ${button("Đăng xuất", "logout", "ghost")}</div>
      <div id="quick-results" class="header-popover" hidden></div><div id="notification-list" class="header-popover" hidden>${alerts.length ? alerts.map((item) => `<a href="#/shipment/${encodeURIComponent(item.code)}">${esc(item.label)}<small>${dateText(item.time)}</small></a>`).join("") : "<p>Chưa có việc cần nhắc.</p>"}</div>
    </header><nav class="sidebar" aria-label="Điều hướng">${links.map(([href, label]) => `<a class="${current === href || current.startsWith(href + "/") ? "active" : ""}" href="#${href}">${label}</a>`).join("")}</nav>
    <div class="context-clock" id="context-clock">${clockMarkup(current.startsWith("/shipment/") ? decodeURIComponent(current.split("/")[2] || "") : selectedCode)}</div>
    <main class="content">${content}</main><footer>Tải dữ liệu: ${store.loadTime()} ms · Graph: ${graphCallsLastMinute()} lượt/phút · ${environment === "test" ? "Môi trường thử" : "Dữ liệu SharePoint thật"}</footer></div>`;
  updateTimeHints();
}
function updateTimeHints() {
  for (const input of document.querySelectorAll('input[type="datetime-local"]')) {
    let hint = input.nextElementSibling;
    if (!hint?.classList.contains("time-hint")) { hint = document.createElement("small"); hint.className = "time-hint"; input.after(hint); }
    if (!input.value) { hint.textContent = ""; continue; }
    const shipment = route().startsWith("/shipment/") ? activeShipment() : null;
    const origin = shipment?.Origin || document.querySelector('#new-form [name="origin"]')?.value?.toUpperCase();
    const destination = shipment?.Destination || document.querySelector('#new-form [name="destination"]')?.value?.toUpperCase();
    const airportCode = input.name === "departure" ? origin : input.name === "arrival" ? destination : "";
    const airport = rows("CT_Airports").find((x) => x.Code === airportCode);
    const source = airportCode ? airport?.TimeZone : "Asia/Ho_Chi_Minh";
    const target = airportCode ? "Asia/Ho_Chi_Minh" : rows("CT_Airports").find((x) => x.Code === destination)?.TimeZone;
    try { hint.textContent = source && target ? `= ${localTime(toUtc(input.value, source), target)} giờ ${airportCode ? "VN" : destination}` : airportCode ? "Chưa có múi giờ sân bay để quy đổi." : ""; }
    catch { hint.textContent = "Chưa quy đổi được giờ này."; }
  }
}
function quickMatches(query) {
  const q = query.trim().toLocaleLowerCase("vi-VN");
  if (!q) return [];
  const shipments = rows("CT_Shipments").filter((x) => [x.Code, x.Customer, x.FlightNumber].some((value) => String(value || "").toLocaleLowerCase("vi-VN").includes(q)))
    .map((x) => ({ code: x.Code, label: `${x.Code} · ${x.Customer || ""}` }));
  const comments = recentActivity.filter((x) => String(x.Body || "").toLocaleLowerCase("vi-VN").includes(q))
    .map((x) => ({ code: x.ShipmentCode, label: `${x.ShipmentCode} · ${x.Body}` }));
  return [...shipments, ...comments].slice(0, 10);
}
function renderPreserving() {
  const path = route();
  if (path === "/formulas") {
    if (formulaDirty) readFormulaEditor();
    else loadFormulaDraft(formulaProduct);
  }
  const shipment = path.startsWith("/shipment/") ? activeShipment() : null;
  const stageChanged = shipment && !document.querySelector(".page-title > .pill")?.textContent.includes(`${shipment.Stage} · ${shipment.Status}`);
  const draftFields = path.startsWith("/shipment/") ? [...document.querySelectorAll(".content input, .content select, .content textarea")]
    .filter((node) => node.id && !(stageChanged && node.id === "update-message") && (node.type === "checkbox" ? node.checked !== node.defaultChecked : node.tagName === "SELECT" ? node.value !== ([...node.options].find((option) => option.defaultSelected)?.value || node.options[0]?.value) : node.value !== node.defaultValue))
    .map((node) => ({ id: node.id, value: node.value, checked: node.checked })) : [];
  render();
  for (const item of draftFields) {
    const node = document.getElementById(item.id);
    if (node) { node.value = item.value; if (node.type === "checkbox") node.checked = item.checked; }
  }
  updateTimeHints();
}
function render() {
  if (!account) {
    loginView();
    return;
  }
  const path = route();
  if (path === "/cockpit") cockpitView();
  else if (path === "/admin" || path === "/setup") isAdmin() ? adminView() : shipmentsView();
  else if (path === "/formulas") isAdmin() ? formulasView() : shipmentsView();
  else if (path === "/new") newView();
  else if (path.startsWith("/shipment/"))
    detailView(decodeURIComponent(path.split("/")[2] || ""));
  else if (path === "/followup") followupView();
  else if (path === "/cases") casesView();
  else if (path === "/reminders") remindersView();
  else if (path === "/feedback") feedbackView();
  else shipmentsView();
}
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
store.subscribe(() => {
  if (account && route() !== "/new") renderPreserving();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && account && route() !== "/cockpit") refresh().catch(fail);
});
setInterval(async () => {
  if (!account || document.hidden || route() !== "/cockpit" || busy) return;
  try { await refresh(); } catch (error) { fail(error); }
}, 30000);
setInterval(() => { const clock = document.querySelector("#context-clock"); if (clock) clock.innerHTML = clockMarkup(route().startsWith("/shipment/") ? decodeURIComponent(route().split("/")[2] || "") : selectedCode); }, 15000);
async function loadCockpitComments() {
  const days = settings("ActivityDays");
  if (!Number.isFinite(days) || days <= 0) return;
  recentActivity = await recentComments(days);
  lastActivityFetch = Date.now();
  const activity = document.querySelector("#cockpit-activity");
  if (activity) activity.innerHTML = activityHtml();
}
function remaining(iso) {
  const minutes = Math.round((+new Date(iso) - Date.now()) / 60000);
  if (!Number.isFinite(minutes)) return "—";
  if (minutes < 0) return `Trễ ${Math.abs(minutes)} phút`;
  return minutes < 60 ? `Còn ${minutes} phút` : `Còn ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}
function deadlineTone(iso) {
  const minutes = (+new Date(iso) - Date.now()) / 60000;
  const red = settings("DeadlineRedMinutes"), yellow = settings("DeadlineYellowMinutes");
  if (!Number.isFinite(red) || !Number.isFinite(yellow)) return "neutral";
  return minutes <= red ? "red" : minutes <= yellow ? "yellow" : "green";
}
function activityHtml() {
  const days = settings("ActivityDays"), since = Date.now() - days * 86400000;
  const events = rows("CT_ShipmentEvents").filter((x) => +new Date(x.OccurredAt) >= since)
    .map((x) => ({ code: x.ShipmentCode, body: x.Details || x.Title, author: x.Actor, time: x.OccurredAt }));
  return [...recentActivity.map((x) => ({ code: x.ShipmentCode, body: x.Body, author: x.CommentAuthor, time: x.CreatedAt })), ...events]
    .sort((a, b) => +new Date(b.time) - +new Date(a.time)).slice(0, 25)
    .map((x) => `<a class="activity-row" href="#/shipment/${encodeURIComponent(x.code)}"><strong>${esc(x.code)}</strong> ${esc(x.body)}<small>${esc(x.author)} · ${dateText(x.time)}</small></a>`).join("") || "<p class=\"muted\">Chưa có hoạt động gần đây.</p>";
}
function cockpitView() {
  const shipments = rows("CT_Shipments").filter((x) => x.Stage !== "Đã đóng" && !["Từ chối", "Khách từ chối"].includes(x.Status));
  const selected = shipments.find((x) => x.Code === selectedCode) || shipments[0];
  if (selected && selected.Code !== selectedCode) { selectedCode = selected.Code; sessionStorage.setItem("ct-selected-code", selectedCode); }
  const tasks = notificationItems();
  const flights = shipments.flatMap((x) => [["Bay", x.DepartureAt], ["Đáp", x.ArrivalAt]].filter(([, time]) => time && +new Date(time) > Date.now())
    .map(([kind, time]) => ({ code: x.Code, kind, time }))).sort((a, b) => +new Date(a.time) - +new Date(b.time)).slice(0, 6);
  const counts = ["Báo giá", "Làm hàng", "Giao hàng"].map((stage) => `<span><b>${shipments.filter((x) => x.Stage === stage).length}</b> ${stage}</span>`).join("");
  shell(`<div class="cockpit-heading"><div><p class="eyebrow">CA VẬN HÀNH</p><h2>Cockpit</h2><p>Lô đang chạy, giờ bay và việc cần xử lý trong một màn hình.</p></div><small>Đang chọn: ${esc(selected?.Code || "Chưa có lô")}</small></div>
    <div class="cockpit-grid"><section class="cockpit-card cockpit-urgent"><h3>Việc sắp hạn <b>${tasks.length}</b></h3>${tasks.slice(0, 6).map((item) => `<a class="deadline-row ${deadlineTone(item.time)}" href="#/shipment/${encodeURIComponent(item.code)}"><span>${esc(item.label)}<small>${dateText(item.time)}</small></span><strong>${remaining(item.time)}</strong></a>`).join("") || '<p class="muted">Không có việc sắp hạn.</p>'}</section>
      <section class="cockpit-card cockpit-running"><h3>Lô đang chạy <b>${shipments.length}</b></h3><div class="stage-counts">${counts}</div><div class="running-list">${shipments.slice(0, 10).map((x) => `<button type="button" class="running-row ${x.Code === selectedCode ? "selected" : ""}" data-select-shipment="${esc(x.Code)}" title="Chọn lô; bấm đúp để mở chi tiết"><strong>${esc(x.Code)}</strong><span>${esc(x.Origin)} → ${esc(x.Destination)}</span><small>${esc(x.Status)}</small></button>`).join("") || '<p class="muted">Chưa có lô đang chạy.</p>'}</div></section>
      <section class="cockpit-card cockpit-flights"><h3>Sắp bay / sắp đáp <b>${flights.length}</b></h3>${flights.map((x) => `<a class="flight-countdown" href="#/shipment/${encodeURIComponent(x.code)}"><span>${esc(x.kind)} · ${esc(x.code)}</span><strong>${remaining(x.time)}</strong></a>`).join("") || '<p class="muted">Chưa có chuyến sắp tới.</p>'}</section>
      <section class="cockpit-card cockpit-activity"><h3>Hoạt động</h3><input id="activity-search" placeholder="Tìm mã lô hoặc từ khóa" aria-label="Tìm hoạt động"><div id="cockpit-activity">${activityHtml()}</div></section>
      <section class="cockpit-card cockpit-tools"><h3>Tra nhanh</h3><label>Kg thực<input id="quick-kg" type="number" min="0" step="0.01"></label><div class="tool-dimensions"><label>Dài cm<input id="quick-length" type="number" min="0"></label><label>Rộng cm<input id="quick-width" type="number" min="0"></label><label>Cao cm<input id="quick-height" type="number" min="0"></label></div><p id="quick-weight">Nhập kích thước để xem kg thể tích.</p><label>Sân bay<select id="quick-airport"><option value="">Chọn sân bay</option>${rows("CT_Airports").map((x) => `<option value="${esc(x.Code)}">${esc(x.Code)}</option>`).join("")}</select></label><p id="quick-zone"></p></section></div>`, "Cockpit");
  if (lastActivityFetch === 0 || Date.now() - lastActivityFetch > 30000) loadCockpitComments().catch(fail);
}
function dashboardHtml() {
  const inRange = (date) => (!dashboardFrom || String(date || "").slice(0, 10) >= dashboardFrom)
    && (!dashboardTo || String(date || "").slice(0, 10) <= dashboardTo);
  const shipments = rows("CT_Shipments").filter((x) => inRange(x.CreatedAt));
  const won = shipments.filter((x) => ["Làm hàng", "Giao hàng", "Đã đóng"].includes(x.Stage));
  const rejected = shipments.filter((x) => x.Status === "Từ chối");
  const quoteTimes = shipments.filter((x) => x.RequestStartedAt && x.CreatedAt)
    .map((x) => (+new Date(x.CreatedAt) - +new Date(x.RequestStartedAt)) / 60000).filter((value) => Number.isFinite(value) && value >= 0);
  const total = won.reduce((sum, x) => { try { return sum + Number(JSON.parse(x.SelectedOptionJson || "{}").price || 0); } catch { return sum; } }, 0);
  const byPeriod = won.reduce((result, item) => {
    const date = new Date(item.CreatedAt || item.ReadyAt);
    if (!Number.isFinite(+date)) return result;
    if (dashboardPeriod === "Tuần") date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    const key = dashboardPeriod === "Tuần" ? `Tuần ${date.toISOString().slice(0, 10)}` : date.toISOString().slice(0, 7);
    try { result[key] = (result[key] || 0) + Number(JSON.parse(item.SelectedOptionJson || "{}").price || 0); } catch { /* Skip incomplete quote. */ }
    return result;
  }, {});
  const overdue = rows("CT_Tasks").filter((x) => x.Status !== "Done" && +new Date(x.Deadline) < Date.now() && inRange(x.Deadline));
  const owners = Object.entries(overdue.reduce((result, item) => {
    (result[item.Owner || "Chưa giao"] ||= []).push(item); return result;
  }, {}));
  const alerts = rows("CT_ShipmentEvents").filter((x) => x.EventType === "Alert" && inRange(x.OccurredAt));
  const cases = rows("CT_Cases").filter((x) => x.ApprovalStatus === "Pending");
  const feedback = rows("CT_Feedback").filter((x) => inRange(x.CreatedAt));
  return `<section class="admin-dashboard"><div class="dashboard-head"><h3>Toàn cảnh vận hành</h3><div class="dashboard-range"><label>Từ <input id="dashboard-from" type="date" value="${esc(dashboardFrom)}"></label><label>Đến <input id="dashboard-to" type="date" value="${esc(dashboardTo)}"></label><label>Gộp giá trị<select id="dashboard-period"><option ${dashboardPeriod === "Tuần" ? "selected" : ""}>Tuần</option><option ${dashboardPeriod === "Tháng" ? "selected" : ""}>Tháng</option></select></label></div></div><div class="dashboard-grid">
    <div><h4>Lô theo trạng thái và sản phẩm</h4><strong>${shipments.length} lô</strong><p>${["AOG", "NFO", "OBC"].map((product) => `${product} ${shipments.filter((x) => x.Product === product).length}`).join(" · ")}</p><p>${["Báo giá", "Làm hàng", "Giao hàng", "Đã đóng"].map((stage) => `${stage} ${shipments.filter((x) => x.Stage === stage).length}`).join(" · ")}</p><small>Trễ deadline: ${shipments.filter((x) => x.Stage !== "Đã đóng" && +new Date(x.Deadline) < Date.now()).length}</small></div>
    <div><h4>Báo giá</h4><strong>${won.length + rejected.length ? Math.round(won.length / (won.length + rejected.length) * 100) + "%" : "—"} thắng</strong><p>${won.length} Win / ${rejected.length} từ chối</p><small>Thời gian từ mở yêu cầu đến lưu báo giá: ${quoteTimes.length ? Math.round(quoteTimes.reduce((a,b) => a+b, 0) / quoteTimes.length) + " phút" : "chưa có dữ liệu"}</small></div>
    <div><h4>Giá trị lô đã Win</h4><strong>${money(total)} USD</strong><p>${Object.entries(byPeriod).sort(([a], [b]) => b.localeCompare(a)).slice(0, 5).map(([key, value]) => `${esc(key)}: ${money(value)} USD`).join(" · ") || "Chưa có lô Win"}</p><small>Theo giá báo, không phải doanh thu kế toán.</small></div>
    <div><h4>Việc quá hạn và cảnh báo</h4><strong>${overdue.length} việc</strong><p>${owners.map(([name, items]) => `${esc(name)}: ${items.length}`).join(" · ") || "Không có việc quá hạn"}</p><small>${alerts.length} cảnh báo · ${[...new Set(alerts.map((x) => x.Title))].slice(0, 3).map(esc).join(", ")}</small></div>
    <div><h4>Cần duyệt và góp ý</h4><strong>${cases.length} case</strong><p>${feedback.length} góp ý trong khoảng ngày</p></div>
    <div class="dashboard-placeholder"><h4>Chờ CX Manager bổ sung chỉ số</h4></div></div></section>`;
}
function adminView() {
  shell(`<div class="page-title"><h2>Quản trị</h2></div>${dashboardHtml()}<section class="panel"><h3>Khởi tạo dữ liệu ${environment === "test" ? "thử" : "thật"}</h3><p>Chỉ thêm danh sách và cột còn thiếu; không thay đổi AOG_.</p><div class="actions">${button("Kiểm tra và khởi tạo", "initialize")}${button("Nạp dữ liệu mẫu", "seed", "ghost")}</div><p class="muted" id="progress">${busy ? "Đang xử lý…" : "Sẵn sàng"}</p></section><section class="panel"><h3>Công thức giá</h3><p>Preset theo sản phẩm; mỗi lần lưu tạo phiên bản mới.</p>${button("Mở công thức giá", "open-formulas", "ghost")}</section>${environment === "test" ? `<section class="panel"><h3>Dọn môi trường thử</h3><p>Chỉ xem trước; chưa chạy dọn trước khi xác minh dữ liệu.</p>${button("Xem trước dữ liệu sẽ xoá", "cleanup-preview", "danger")}<div id="cleanup-summary"></div></section>` : ""}`, "Quản trị");
}
const settingNames = {
  FirstMile: "Chặng lấy hàng", LastMile: "Chặng giao cuối", Profit: "Lợi nhuận",
  TicketSafetyFactor: "Hệ số an toàn vé", FlyerDailyCharge: "Phí flyer mỗi ngày",
  TransitMinHours: "Transit tối thiểu", USImportTransitMinHours: "Transit nhập Mỹ tối thiểu",
  DeadlineYellowMinutes: "Ngưỡng cảnh báo vàng", DeadlineRedMinutes: "Ngưỡng cảnh báo đỏ", ActivityDays: "Số ngày hoạt động",
};
function previewDetail(detail) {
  return Object.entries(settingNames).reduce((value, [key, name]) => value.replaceAll(key, name), detail || "");
}
function loadFormulaDraft(product, selected = "") {
  formulaProduct = product;
  const candidates = rows("CT_PriceFormulas").filter((item) => item.Product === product && item.Active === "Yes");
  const current = candidates.find((item) => presetName(item) === selected) || candidates.find((item) => item.IsDefault === "Yes") || candidates.find((item) => presetName(item) === `${product} chuẩn`) || candidates[0];
  formulaPreset = current ? presetName(current) : `${product} chuẩn`;
  formulaDraft = migrateFormula(current ? JSON.parse(current.FormulaJson) : initialFormula(product));
  formulaDraft.version = Number(current?.Version || 1);
  tileRowIndex = matchMedia("(max-width: 760px)").matches ? -1 : 0;
  paletteOpen = tileRowIndex >= 0; formulaDirty = false;
}
function sampleFormulaInput() {
  const shipment = rows("CT_Shipments").find((item) => item.Code === formulaSampleCode);
  const rate = rows("CT_AFRates").find((item) => item.Product === formulaProduct);
  const policy = rows("CT_BaggagePolicy")[0];
  return { product: formulaProduct,
    packages: shipment ? JSON.parse(shipment.PackagesJson || "[]") : [{ kg: 30, length: 40, width: 30, height: 20 }],
    flight: shipment ? JSON.parse(shipment.SelectedOptionJson || "{}") : {
      airline: policy?.Airline || "VN", cabin: policy?.Cabin || "Economy", number: "TEST1", ticket: 400,
      departure: "2026-11-30T01:00:00Z", arrival: "2026-12-01T01:00:00Z" },
    origin: shipment?.Origin || rate?.Origin || "SGN", destination: shipment?.Destination || rate?.Destination || "HAN",
    direction: shipment?.Direction || "Export" };
}
function tileText(tile, context) {
  if (tile.type === "input") return `${tileLabels[tile.key] || tile.key} · ${Number.isFinite(context.inputValues[tile.key]) ? money(context.inputValues[tile.key]) : "—"}`;
  if (tile.type === "setting") return `${settingNames[tile.key] || tile.key} · ${money(settings(tile.key))}`;
  if (tile.type === "ref") {
    let value = "—";
    try { value = money(calculateFormula({ ...formulaDraft, rows: formulaDraft.rows.slice(0, tile.index + 1) }, sampleFormulaInput(),
      { rates: rows("CT_AFRates"), baggage: rows("CT_BaggagePolicy") }, settings).total); } catch { /* A previous row is incomplete. */ }
    return `(${tile.index + 1}) ${formulaDraft.rows[tile.index]?.label || "Dòng trước"} · ${value}`;
  }
  if (tile.type === "legacy") return `Giá trị cũ ${tile.index + 1}`;
  return tile.type === "number" ? String(tile.value) : tile.value;
}
function tileClass(tile) { return `tile-${tile.type}`; }
function formulaTilePalette(context) {
  const available = Object.keys(tileLabels).filter((key) => formulaProduct === "OBC" ? !key.startsWith("af") : !["ticket", "days", "excess", "excessKg", "excessRate"].includes(key));
  return `<div class="tile-palette"><h4>Chạm ô để thêm vào dòng đang chọn</h4><p>Dữ liệu lô</p><div>${available.map((key) => `<button type="button" class="tile tile-input" draggable="true" data-tile-type="input" data-tile-key="${key}">${esc(tileText({ type: "input", key }, context))}</button>`).join("")}</div>
    <p>Cấu hình giá</p><div>${rows("CT_Settings").filter((item) => ["USD", "ratio"].includes(item.Unit) && Number.isFinite(Number(item.SettingValue))).map((item) => `<button type="button" class="tile tile-setting" draggable="true" data-tile-type="setting" data-tile-key="${esc(item.SettingKey)}">${esc(tileText({ type: "setting", key: item.SettingKey }, context))}</button>`).join("")}</div>
    <p>Phép tính</p><div>${["+", "−", "×", "÷", "(", ")"].map((value) => `<button type="button" class="tile tile-op" draggable="true" data-tile-type="${value === "(" || value === ")" ? "paren" : "op"}" data-tile-value="${value}">${value}</button>`).join("")}<input id="tile-number-input" type="number" step="0.01" placeholder="Số" aria-label="Số gõ tay">${button("Thêm số", "tile-number", "ghost")}</div>
    <p>Kết quả dòng trên</p><div>${formulaDraft.rows.slice(0, tileRowIndex).map((row, index) => `<button type="button" class="tile tile-ref" draggable="true" data-tile-type="ref" data-tile-index="${index}">(${index + 1}) ${esc(row.label)}</button>`).join("") || '<small>Thêm một dòng trước.</small>'}</div></div>`;
}
function formulaRows(context) {
  return formulaDraft.rows.map((row, index) => `<div class="equation-row ${tileRowIndex === index ? "selected" : ""}" data-row-index="${index}"><div class="equation-heading"><button type="button" class="equation-summary" data-open-row="${index}" aria-expanded="${tileRowIndex === index}"><span class="step-index">${index + 1}</span><span class="equation-name">${esc(row.label)}</span><span class="equation-equals">=</span><strong data-row-result="${index}">—</strong><span class="equation-chevron" aria-hidden="true">⌄</span></button></div><div class="equation-editor"><label class="field">Tên dòng<input data-row-label="${index}" value="${esc(row.label)}" aria-label="Tên dòng ${index + 1}"></label><div class="equation-tiles" data-tile-drop="${index}">${row.tokens.map((tile, tileIndex) => `<span class="formula-token"><span class="tile ${tileClass(tile)}">${esc(tileText(tile, context))}</span><button type="button" class="remove-tile" data-remove-tile="${index}:${tileIndex}" aria-label="Xoá ô ${esc(tileText(tile, context))}" title="Xoá ô">✕</button></span>`).join("") || '<span class="muted">Chọn ô ở kho bên dưới</span>'}</div><small class="equation-error" data-row-error="${index}"></small>${button("Mở kho ô", "formula-open-palette", "ghost open-palette")}</div></div>`).join("");
}
function formulasView() {
  if (!formulaDraft) { loadFormulaDraft(formulaProduct); requestAnimationFrame(() => window.scrollTo(0, 0)); }
  const sampleShipments = rows("CT_Shipments").filter((item) => item.Product === formulaProduct);
  const context = tileContext(sampleFormulaInput(), { rates: rows("CT_AFRates"), baggage: rows("CT_BaggagePolicy") });
  shell(`<div class="formula-page-head"><div><p class="eyebrow">QUẢN TRỊ · BÁO GIÁ</p><h2>Công thức ${formulaProduct}</h2><p>Chọn một dòng để sửa; chạm ô ở kho để thêm, bấm ✕ để xoá.</p></div><span class="formula-version">Bản nháp từ v${esc(formulaDraft.version)}</span></div>
    <div class="formula-layout"><section class="formula-builder"><div class="formula-builder-head"><div><h3>Các dòng giá</h3><p>Chọn dòng, sau đó chạm ô bên dưới để xếp phép tính.</p></div>${select("Sản phẩm", "formulaProduct", ["OBC", "AOG", "NFO"], formulaProduct)}</div>
      <div class="grid two"><label class="field">Preset hiện có<select id="formula-preset">${presetNames(formulaProduct).map((name) => `<option ${name === formulaPreset ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label><label class="field">Tên preset<input id="preset-name" value="${esc(formulaPreset)}"></label></div>
      <div id="formula-rows">${formulaRows(context)}</div><div class="formula-footer">${button("+ Thêm dòng", "formula-row-add", "ghost")}${button("Bỏ dòng đang chọn", "formula-row-delete", "ghost")}</div><div id="tile-palette" class="${paletteOpen && tileRowIndex >= 0 ? "open" : "closed"}"><div class="palette-header"><strong>Kho ô · dòng ${tileRowIndex + 1}</strong>${button("Đóng kho ô", "formula-close-palette", "ghost")}</div>${tileRowIndex >= 0 ? formulaTilePalette(context) : ""}</div>
      <label class="formula-check"><input id="formula-default" type="checkbox" ${rows("CT_PriceFormulas").find((item) => item.Product === formulaProduct && presetName(item) === formulaPreset)?.IsDefault === "Yes" ? "checked" : ""}> Dùng làm preset mặc định khi báo giá</label>
      <div class="formula-footer">${button("Lưu phiên bản mới", "formula-save")}</div></section>
    <aside class="formula-preview"><div class="preview-head"><p class="eyebrow">BẢN XEM THỬ</p><h3>Giá được tính ra sao?</h3><p>Mỗi ô hiển thị số của lô đang chọn.</p></div><label class="field">Lô dùng để thử<select id="formula-sample"><option value="">Ví dụ có sẵn</option>${sampleShipments.map((item) => `<option value="${esc(item.Code)}" ${item.Code === formulaSampleCode ? "selected" : ""}>${esc(item.Code)} · ${esc(item.Origin)}–${esc(item.Destination)}</option>`).join("")}</select></label><div id="formula-result"></div>${button("Tính lại", "formula-preview", "ghost")}</aside></div>`, "Công thức giá");
  showFormulaPreview();
}
function readFormulaEditor() {
  document.querySelectorAll("[data-row-label]").forEach((input) => { formulaDraft.rows[Number(input.dataset.rowLabel)].label = input.value.trim() || `Dòng ${Number(input.dataset.rowLabel) + 1}`; });
}
function showFormulaPreview() {
  try { previewFormula(); }
  catch (error) {
    const target = document.querySelector("#formula-result"); if (target) target.innerHTML = `<p class="preview-error">${esc(error.message)}</p>`;
    const match = error.message.match(/^Dòng (\d+)/);
    document.querySelector(`[data-row-error="${Number(match?.[1]) - 1}"]`)?.replaceChildren(document.createTextNode(error.message));
  }
}
function previewFormula() {
  readFormulaEditor();
  formulaSampleCode = document.querySelector("#formula-sample").value;
  const result = calculateFormula(formulaDraft, sampleFormulaInput(),
    { rates: rows("CT_AFRates"), baggage: rows("CT_BaggagePolicy") }, settings);
  document.querySelectorAll("[data-row-result]").forEach((node, index) => { node.textContent = `${money(result.lines[index].amount)} ${result.currency}`; });
  document.querySelectorAll("[data-row-error]").forEach((node) => { node.textContent = ""; });
  document.querySelector("#formula-result").innerHTML = `<div class="preview-total"><span>TỔNG ƯỚC TÍNH</span><strong>${money(result.total)} <small>${esc(result.currency)}</small></strong><em>Công thức v${esc(formulaDraft.version)}</em></div>
    <div class="preview-weights"><div><span>Kg thực</span><strong>${result.weight.real.toFixed(2)}</strong></div><div><span>Thể tích</span><strong>${result.weight.volume.toFixed(2)}</strong></div><div><span>Tính cước</span><strong>${result.weight.chargeable.toFixed(2)}</strong></div></div>
    <details class="preview-detail-box" ${matchMedia("(max-width: 760px)").matches ? "" : "open"}><summary>Chi tiết từng dòng</summary><ol class="preview-lines">${result.lines.map((line) => `<li><div><strong>${esc(line.label)}</strong><small>${esc(previewDetail(line.detail))}</small></div><b>${money(line.amount)}</b></li>`).join("")}</ol></details>`;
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
  filteredShipments = list;
  const cards = list
    .map(
      (x) =>
        `<div class="shipment-card"><a href="#/shipment/${encodeURIComponent(x.Code)}">${esc(x.Code)}</a> <span class="pill">${esc(x.Product)}</span>${x.Title?.startsWith("TEST") ? ' <span class="pill test-pill">TEST</span>' : ""}<p>${esc(x.Origin)} → ${esc(x.Destination)} · ${esc(x.Stage)} · ${esc(x.Status)}</p><p>${esc(x.NextMilestone || "Chưa có mốc kế tiếp")} · ${dateText(x.NextDeadline)}</p>${x.HandoffNote ? `<p><strong>Bàn giao ca:</strong> ${esc(x.HandoffNote)}</p>` : ""}${x.Warning ? `<span class="pill alert">${esc(x.Warning)}</span>` : ""}</div>`,
    )
    .join("");
  shell(
    `<div class="page-title"><h2>Bảng lô <span class="muted">${list.length}</span></h2>${button("Xuất bảng CSV", "export-shipments", "ghost")}</div><section class="panel"><div class="filters">${select("Sản phẩm", "filterProduct", ["Tất cả", "AOG", "NFO", "OBC"], product)}${select("Giai đoạn", "filterStage", ["Tất cả", "Báo giá", "Làm hàng", "Giao hàng", "Đã đóng"], stage)}${select("Phụ trách", "filterOwner", ["Tất cả", ...owners], owner)}<label class="field">Ca đêm <input name="night" type="checkbox" ${night ? "checked" : ""} style="width:24px;height:24px"></label></div></section><section class="panel"><div class="table-wrap"><table><thead><tr><th>Mã lô</th><th>Sản phẩm</th><th>Route</th><th>Giai đoạn</th><th>Trạng thái</th><th>Mốc kế tiếp</th><th>Deadline</th><th>Cảnh báo</th></tr></thead><tbody>${list.map((x) => `<tr><td><a href="#/shipment/${encodeURIComponent(x.Code)}">${esc(x.Code)}</a>${x.Title?.startsWith("TEST") ? ' <span class="pill test-pill">TEST</span>' : ""}</td><td>${esc(x.Product)}</td><td>${esc(x.Origin)} → ${esc(x.Destination)}</td><td>${esc(x.Stage)}</td><td>${esc(x.Status)}</td><td>${esc(x.NextMilestone)}</td><td>${dateText(x.NextDeadline)}</td><td>${esc(x.Warning)}</td></tr>`).join("")}</tbody></table></div>${cards || '<p class="muted">Chưa có lô phù hợp.</p>'}</section>`,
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
  requestStartedAt ||= new Date().toISOString();
  const product = document.querySelector("#product")?.value || "OBC";
  shell(
    `<div class="page-title"><h2>Yêu cầu mới</h2></div><form id="new-form"><section class="panel"><h3>Thông tin lô</h3><div class="grid three">${select("Sản phẩm", "product", ["OBC", "AOG", "NFO"], product)}${select("Preset giá", "pricePreset", presetNames(product))}${field("Điểm đi (IATA)", "origin", "text", "", true, 'maxlength="3"')}${field("Điểm đến (IATA)", "destination", "text", "", true, 'maxlength="3"')}${field("Tên khách hàng", "customer", "text", "", true)}${field("Liên hệ khách", "contact", "text", "", true)}${select("Chiều hàng", "direction", ["Export", "Import", "Import US"])}${field("Giờ hàng sẵn sàng", "ready", "datetime-local", "", true)}${field("Deadline giao", "deadline", "datetime-local", "", true)}<div class="field wide"><label for="requestText">Yêu cầu gốc · ghi tự do</label><textarea id="requestText" name="requestText" rows="5" placeholder="Dán nguyên văn email, WhatsApp hoặc ghi chú khách gửi"></textarea></div></div></section><section class="panel"><h3>Kiện hàng</h3>${pasteArea("packages", "Kg · Dài · Rộng · Cao")}<div id="packages">${packageRow()}</div><div class="actions">${button("+ Thêm kiện", "add-package", "ghost")}</div></section><section class="panel" id="obc-section" ${product !== "OBC" ? "hidden" : ""}><h3>Chuyến bay ứng viên</h3><p class="muted">Chuyến transit ngắn và self-transfer sẽ bị loại. Giờ bay/đến là giờ địa phương của sân bay.</p>${pasteArea("flights", "Hãng · Số hiệu · Hạng vé · Bay · Đến · Transit giờ · Vé USD · Self-transfer")}<div id="flights">${flightRow()}</div><div class="actions">${button("+ Thêm chuyến", "add-flight", "ghost")}</div></section><section class="panel"><h3>Chi phí và phương án</h3><div id="rate-result"></div><div id="quote-result"></div><div class="actions">${button("Tính phương án", "calculate")}</div></section></form>`,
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
  updateTimeHints();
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
    const result = quoteObcDetails(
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
      activeFormula("OBC", document.querySelector('[name="pricePreset"]')?.value),
    );
    latestQuote = result.options;
    const rejected = result.rejected.length ? `<section class="rejected-flights"><h4>Chuyến không phù hợp</h4>${result.rejected.map((item) => `<p>${esc(item.airline)} ${esc(item.number)}: ${esc(item.reason)}</p>`).join("")}</section>` : "";
    output.innerHTML = `${latestQuote.length ? `<h3>3 phương án phù hợp nhất</h3>${latestQuote.map((x) => `<div class="option" data-option="${x.option}"><h4>Phương án ${x.option} · ${esc(x.airline)} ${esc(x.number)}</h4><div class="option-price">${money(x.price)} USD</div><p>${esc(x.reason)} · ${esc(x.warning)}</p>${priceLinesHtml(x.priceLines)}${button("Chọn phương án " + x.option, "choose-option", "ghost")}</div>`).join("")}<div class="actions">${button("Copy bảng phương án", "copy-option-table", "ghost")}</div>` : '<p class="warning">Không có chuyến hợp lệ. Xem lý do bên dưới và sửa chuyến ứng viên.</p>'}${rejected}`;
  } else {
    const priced = calculateFormula(activeFormula(input.product, document.querySelector('[name="pricePreset"]')?.value), { ...input, product: input.product },
      { rates: rows("CT_AFRates"), baggage: rows("CT_BaggagePolicy") }, settings);
    const rate = priced.rate;
    latestQuote = [
      {
        option: "A",
        price: priced.total,
        currency: priced.currency,
        formulaVersion: priced.formulaVersion,
        priceLines: priced.lines,
        reason: `${rate?.Carrier || ""} · ${priced.weight.chargeable.toFixed(2)} kg tính cước`,
        warning: "Cần OPS xác nhận cước và điều kiện trước khi gửi",
        rate,
      },
    ];
    chosen = latestQuote[0];
    output.innerHTML = `<div class="option selected"><h4>Cước tham chiếu ${esc(input.product)}</h4><div class="option-price">${money(priced.total)} ${esc(priced.currency)}</div>${priceLinesHtml(priced.lines)}<p>${esc(chosen.warning)}</p></div><div class="actions">${button("Copy bảng phương án", "copy-option-table", "ghost")}</div>`;
    showMessage(quoteMessage(), true);
  }
}
function priceLinesHtml(lines = [], open = false, version = null) {
  return `<details class="price-lines" ${open ? "open" : ""}><summary>Xem cách tính · công thức v${esc(version || chosen?.formulaVersion || "1")}</summary>${lines.map((line) => `<p><strong>${esc(line.label)}</strong>: ${money(line.amount)} · ${esc(line.detail)}</p>`).join("")}</details>`;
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
        item.currency || item.rate?.Currency || "USD",
        item.reason,
        item.warning,
      ].map(clean).join("\t"),
    ),
  ].join("\n");
}
function template(key, shipment, option) {
  const fallbackVi = {
    quote: "Báo giá {code}: {origin} → {destination}, {price} {currency}. Phương án {option}.",
    update: "Cập nhật lô {code}: {milestone}. Dự kiến {deadline}.",
    delivered: "Lô {code} đã giao hàng. POD đã lưu trong hồ sơ lô. Cảm ơn quý khách.",
    followup: "Chào {customer}, Trustana xin hỏi phản hồi về báo giá lô {code} ({origin} → {destination}). Xin cảm ơn.",
  };
  const fallbackEn = {
    quote: "Quotation {code}: {origin} → {destination}, {price} {currency}. Option {option}. Please confirm.",
    update: "Shipment {code} update: {milestone}. Expected {deadline}.",
    delivered: "Shipment {code} has been delivered. The POD is saved in the shipment record. Thank you.",
    followup: "Hello {customer}, please let us know your decision on quotation {code} ({origin} → {destination}). Thank you.",
  };
  const raw =
    rows("CT_MessageTemplates").find(
      (x) =>
        x.TemplateKey === key &&
        (x.Language || "VI") === messageLanguage &&
        (x.Product === "*" || x.Product === shipment.Product),
    )?.Body || (messageLanguage === "EN" ? fallbackEn[key] : fallbackVi[key]) || "";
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
        price: customerMoney(option?.price),
        currency: option?.currency || option?.rate?.Currency || "USD",
        option: option?.option,
        milestone: shipment.NextMilestone || shipment.Status,
        deadline: dateText(shipment.NextDeadline),
      })[x] ?? "",
  );
}
const languageToggle = () => `<label class="language-toggle">Ngôn ngữ tin <select data-message-language><option value="VI" ${messageLanguage === "VI" ? "selected" : ""}>VI</option><option value="EN" ${messageLanguage === "EN" ? "selected" : ""}>EN</option></select></label>`;
function quoteMessage() {
  if (!chosen || !draft) throw new Error("Hãy chọn phương án trước.");
  const code = nextCode(draft.product, rows("CT_Shipments"));
  quoteCode = code;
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
    `<div class="panel"><h3>Tin báo giá để gửi khách</h3>${languageToggle()}<textarea id="customer-message" class="message-draft" rows="4">${esc(message)}</textarea><p class="muted">Có thể sửa lời nhắn trước khi copy. Nội dung này sẽ được lưu cùng lô.</p><div class="actions">${button("Copy", "copy-message")}${navigator.share ? button("Chia sẻ", "share-message", "ghost") : ""}${save ? button("Lưu lô · Chờ khách phản hồi", "save-shipment") : ""}</div></div>`,
  );
}
async function saveShipment() {
  if (!draft || !chosen) throw new Error("Cần tính và chọn phương án.");
  let quoteText = document.querySelector("#customer-message")?.value.trim();
  if (!quoteText) throw new Error("Cần có tin báo giá trước khi lưu lô.");
  let shipment, code;
  for (let attempt = 0; attempt < 3; attempt++) {
    const fresh = await freshShipmentCodes(draft.product);
    code = nextCode(draft.product, fresh);
    const fields = {
    Title: environment === "test" && draft.customer.startsWith("TEST") ? `TEST ${code}` : code,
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
    RequestStartedAt: requestStartedAt,
    RequestText: draft.requestText,
    QuoteMessage: quoteText,
    FormulaVersion: Number(chosen.formulaVersion || 1),
    PricePreset: document.querySelector('[name="pricePreset"]')?.value || `${draft.product} chuẩn`,
    PriceExplanationJson: JSON.stringify(chosen.priceLines || []),
    };
    fields.Code = code;
    fields.Title = environment === "test" && draft.customer.startsWith("TEST") ? `TEST ${code}` : code;
    fields.QuoteMessage = quoteCode ? quoteText.replaceAll(quoteCode, code) : quoteText;
    try { shipment = await add("CT_Shipments", fields); break; }
    catch (error) {
      if (attempt === 2 || ![400, 409].includes(error.status) || !/duplicat|unique|trùng/i.test(error.message)) throw error;
    }
  }
  if (quoteCode && quoteCode !== code) notify(`Mã lô đã đổi thành ${code} vì có người vừa tạo lô cùng lúc.`);
  await event(code, "Created", `Tạo lô ${code}`, "Tạo báo giá");
  draft = null;
  requestStartedAt = null;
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
  return environment === "test" && rows("CT_Shipments")
    .find((x) => x.Code === code)
    ?.Title?.startsWith("TEST ")
    ? title.startsWith("TEST ") ? title : `TEST ${title}`
    : title;
}
function eventDetailsForDisplay(item) {
  if (item.EventType === "POD") return "POD đã lưu trong hồ sơ lô.";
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
  if (eventsLoadedCode !== code) {
    eventsLoadedCode = code;
    loadShipmentEvents(code).catch((error) => { eventsLoadedCode = ""; fail(error); });
  }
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
  const eventTriggers = [...new Set(rows("CT_Rules").filter((rule) => rule.Active === "Yes" && rule.Trigger?.trim().toLowerCase() !== "win")
    .map((rule) => rule.Trigger?.trim()).filter(Boolean))];
  shell(
    `<div class="page-title"><h2>${esc(code)} <span class="pill">${esc(x.Product)}</span></h2><span class="pill">${esc(x.Stage)} · ${esc(x.Status)}</span></div>${pendingAlert ? `<div class="warning"><strong>Cần đọc trước khi tiếp tục:</strong> ${esc(pendingAlert.Details)}<div class="actions"><button data-action="ack-alert" data-id="${pendingAlert.id}">Đã đọc</button></div></div>` : ""}<section class="panel"><h3>Thông tin lô</h3><p><strong>${esc(x.Origin)} → ${esc(x.Destination)}</strong> · ${esc(x.Customer)} · Phụ trách ${esc(x.Owner)}</p><p>Hàng sẵn sàng ${dateText(x.ReadyAt)} · Deadline ${dateText(x.Deadline)}</p><p>Mốc kế tiếp: ${esc(x.NextMilestone || "—")} · ${dateText(x.NextDeadline)}</p>${x.Warning ? `<p class="warning">${esc(x.Warning)}</p>` : ""}<div class="actions">${["Chờ khách phản hồi", "Khách đồng ý"].includes(x.Status) ? button("Win · Bắt đầu làm hàng", "win") : ""}${button("Copy cập nhật", "copy-update", "ghost")}${navigator.share ? button("Chia sẻ", "share-update", "ghost") : ""}</div></section><section class="panel"><h3>Sửa thông tin</h3><form id="edit-form"><div class="grid three">${field("Người phụ trách", "owner", "text", x.Owner, true)}${field("Tên khách", "customer", "text", x.Customer, true)}${field("Liên hệ khách", "contact", "text", x.CustomerContact, true)}${field("Mốc kế tiếp", "milestone", "text", x.NextMilestone, true)}${field("Deadline mốc", "nextDeadline", "datetime-local", inputTime(x.NextDeadline, "Asia/Ho_Chi_Minh"), true)}${field("Deadline giao", "deadline", "datetime-local", inputTime(x.Deadline, "Asia/Ho_Chi_Minh"), true)}</div><div class="actions"><button type="submit">Lưu thay đổi</button></div></form></section>${
      x.Stage !== "Báo giá"
        ? `<section class="panel"><h3>Việc cần làm</h3>${tasks.length ? tasks.map((t) => `<div class="task"><div><strong>${esc(t.Title)}</strong> <span class="pill">${esc(t.Status)}</span><p class="muted">Hạn ${dateText(t.Deadline)} ${t.EvidenceRequired === "Yes" ? "· Cần bằng chứng" : ""}</p>${t.EvidenceUrl ? `<a href="${esc(t.EvidenceUrl)}" target="_blank" rel="noopener">Xem bằng chứng</a>` : ""}</div><div class="actions">${t.EvidenceRequired === "Yes" && !t.EvidenceUrl ? `<label class="button">Chụp / tải bằng chứng<input type="file" accept="image/*" capture="environment" data-upload-task="${t.id}" hidden></label>` : ""}${t.Status !== "Done" ? `<button data-action="complete-task" data-id="${t.id}" ${t.EvidenceRequired === "Yes" && !t.EvidenceUrl ? "disabled" : ""}>Hoàn thành</button>` : ""}</div></div>`).join("") : '<p class="muted">Chưa có việc theo luật.</p>'}</section><section class="panel"><h3>Chuyến bay và giờ địa phương</h3><form id="flight-form"><div class="grid three">${field("Số hiệu chuyến", "flightNumber", "text", x.FlightNumber || selected.number, true)}${field("Giờ bay địa phương", "departure", "datetime-local", inputTime(x.DepartureAt || selected.departure, flightZone), true)}${field("Giờ đến địa phương", "arrival", "datetime-local", inputTime(x.ArrivalAt || selected.arrival, zone), true)}${select(
            "Múi giờ nơi bay",
            "flightZone",
            rows("CT_Airports").map((a) => a.TimeZone),
            flightZone,
          )}</div><p>Giờ Việt Nam: ${localTime(x.DepartureAt, "Asia/Ho_Chi_Minh") || "—"} · Giờ nơi đến: ${localTime(x.ArrivalAt, zone) || "—"}</p><button type="submit">Lưu chuyến bay</button></form></section><section class="panel"><h3>Sự kiện phát sinh</h3><form id="event-form"><div class="grid">${select("Sự kiện", "eventTitle", [...eventTriggers, "Khác"])}<div class="field wide"><label for="eventDetails">Chi tiết · bắt buộc nếu chọn Khác</label><textarea id="eventDetails" name="eventDetails"></textarea></div></div><button type="submit">Ghi sự kiện</button></form><hr>${events.map((e) => `<p><strong>${esc(e.Title)}</strong> · ${dateText(e.OccurredAt)} · ${esc(e.Actor)}<br>${esc(e.Details)}</p>`).join("")}</section><section class="panel"><h3>Giao hàng, đóng lô</h3>${x.PODUrl ? `<p><a href="${esc(x.PODUrl)}" target="_blank" rel="noopener">Xem POD</a></p>` : `<label class="button">Chụp / tải POD<input type="file" accept="image/*" capture="environment" id="pod-file" hidden></label>`}<div class="actions">${button("Delivered · Đóng lô", "deliver", pendingAlert || !x.PODUrl || tasks.some((t) => t.Status !== "Done") ? "ghost" : "")}</div><p class="muted">Cần POD, hoàn tất việc và đọc cảnh báo trước khi đóng lô.</p></section>`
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
    `<div class="field">${languageToggle()}<label for="update-message">Tin cập nhật cho khách · có thể sửa trước khi copy</label><textarea id="update-message" class="message-draft" rows="4">${esc(template(x.Stage === "Đã đóng" ? "delivered" : "update", x))}</textarea><p class="muted">Copy hoặc chia sẻ chỉ chuẩn bị nội dung, chưa ghi nhận là đã gửi.</p></div>`,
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
    const deliveryPanel = deliver?.closest("section");
    if (deliveryPanel) {
      deliveryPanel.querySelector("h3").textContent = "Đã giao hàng";
      deliveryPanel.querySelector(".actions")?.remove();
      deliveryPanel.querySelector(".muted")?.remove();
    }
  }
  const commentPanel = `<section class="panel comments-panel"><h3>Bình luận theo lô</h3><div id="shipment-comments">${commentsCode === code ? commentsForShipment.map((item) => `<p class="comment"><strong>${esc(item.CommentAuthor)}</strong><small>${dateText(item.CreatedAt)}</small><span>${esc(item.Body)}</span></p>`).join("") : ""}</div><label class="field" for="comment-body">Ghi chú cho nhóm OPS<textarea id="comment-body" rows="2" placeholder="Nhập bình luận, Enter để gửi"></textarea></label><p class="muted">Shift+Enter để xuống dòng.</p></section>`;
  document.querySelector(".content")?.insertAdjacentHTML("beforeend", commentPanel);
  if (commentsCode !== code || Date.now() - commentsFetchedAt > 30000) {
    commentsCode = code; commentsFetchedAt = Date.now();
    shipmentComments(code).then((items) => {
      commentsForShipment = items.sort((a, b) => +new Date(a.CreatedAt) - +new Date(b.CreatedAt));
      if (route() === `/shipment/${code}`) document.querySelector("#shipment-comments").innerHTML = commentsForShipment.map((item) => `<p class="comment"><strong>${esc(item.CommentAuthor)}</strong><small>${dateText(item.CreatedAt)}</small><span>${esc(item.Body)}</span></p>`).join("");
    }).catch(fail);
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
  if (v.eventTitle === "Khác" && !v.eventDetails?.trim()) throw new Error("Hãy ghi tên và chi tiết sự kiện khác.");
  await event(x.Code, "Event", v.eventTitle === "Khác" ? v.eventDetails.trim() : v.eventTitle, v.eventDetails);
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
    `<div class="page-title"><h2>Follow-up</h2>${languageToggle()}</div><section class="panel">${list.map((x) => `<div class="task"><div><a href="#/shipment/${esc(x.Code)}">${esc(x.Code)}</a> · ${esc(x.Customer)} · chờ ${Math.max(0, Math.round((Date.now() - new Date(x.CreatedAt || x.ReadyAt)) / 3600000))} giờ</div><div class="actions"><button type="button" data-action="copy-followup" data-id="${esc(x.id)}">Copy tin nhắc khách</button>${navigator.share ? `<button type="button" class="ghost" data-action="share-followup" data-id="${esc(x.id)}">Chia sẻ</button>` : ""}<select data-followup="${x.id}" aria-label="Ghi phản hồi ${esc(x.Code)}"><option value="">Ghi phản hồi</option><option>Đồng ý</option><option>Từ chối</option><option>Hỏi lại</option></select></div></div>`).join("") || "<p>Không có lô đang chờ.</p>"}</section>`,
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
      Title: environment === "test" && item.Title.startsWith("TEST")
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
  const selectedEquation = e.target.closest(".equation-row");
  const removable = e.target.closest("[data-remove-tile]");
  if (removable) {
    readFormulaEditor();
    const [row, tile] = removable.dataset.removeTile.split(":").map(Number);
    formulaDraft.rows[row].tokens.splice(tile, 1); tileRowIndex = row; formulaDirty = true; formulasView(); return;
  }
  const paletteTile = e.target.closest("#tile-palette [data-tile-type]");
  if (paletteTile) {
    readFormulaEditor();
    const tile = { type: paletteTile.dataset.tileType };
    if (paletteTile.dataset.tileKey) tile.key = paletteTile.dataset.tileKey;
    if (paletteTile.dataset.tileValue) tile.value = paletteTile.dataset.tileValue;
    if (paletteTile.dataset.tileIndex) tile.index = Number(paletteTile.dataset.tileIndex);
    formulaDraft.rows[tileRowIndex].tokens.push(tile); formulaDirty = true; formulasView(); return;
  }
  if (selectedEquation && e.target.closest("[data-open-row]")) {
    readFormulaEditor();
    const index = Number(selectedEquation.dataset.rowIndex);
    tileRowIndex = tileRowIndex === index && matchMedia("(max-width: 760px)").matches ? -1 : index;
    paletteOpen = tileRowIndex >= 0;
    formulasView(); return;
  }
  const selectedRow = e.target.closest("[data-select-shipment]");
  if (selectedRow) {
    selectedCode = selectedRow.dataset.selectShipment;
    sessionStorage.setItem("ct-selected-code", selectedCode);
    document.querySelectorAll("[data-select-shipment]").forEach((row) => row.classList.toggle("selected", row.dataset.selectShipment === selectedCode));
    document.querySelector("#context-clock").innerHTML = clockMarkup();
    document.querySelector(".cockpit-heading small").textContent = `Đang chọn: ${selectedCode}`;
    return;
  }
  const target = e.target.closest("[data-action]");
  if (!target) return;
  if (busy) { notify("Đang xử lý, vui lòng bấm lại sau giây lát."); return; }
  const action = target.dataset.action;
  try {
    setBusy(true);
    if (action === "login") {
      authError = "";
      loginView();
      await auth.loginRedirect({ scopes: config.scopes, redirectStartPage: location.href });
    } else if (action === "logout") {
      store.clear();
      await auth.logoutRedirect({ account });
    } else if (action === "theme") {
      darkMode = !darkMode;
      localStorage.setItem("ct-theme", darkMode ? "dark" : "light");
      document.documentElement.classList.toggle("dark-mode", darkMode);
      renderPreserving();
    } else if (action === "notifications") {
      document.querySelector("#notification-list").hidden = !document.querySelector("#notification-list").hidden;
    } else if (action === "initialize") {
      if (!isAdmin()) throw new Error("Chỉ quản trị viên được khởi tạo dữ liệu.");
      const progress = document.querySelector("#progress");
      await initialize((message) => {
        if (progress) progress.textContent = message;
      });
      notify("Đã kiểm tra và khởi tạo hệ thống.");
      render();
    } else if (action === "seed") {
      if (!isAdmin()) throw new Error("Chỉ quản trị viên được nạp dữ liệu mẫu.");
      const progress = document.querySelector("#progress");
      await seed((message) => {
        if (progress) progress.textContent = message;
      });
      if (environment === "test" && !rows("CT_Settings").some((item) => item.SettingKey === "AdminEmails"))
        await add("CT_Settings", { Title: "TEST AdminEmails", SettingKey: "AdminEmails", SettingValue: account.username, Unit: "email" });
      notify("Đã nạp dữ liệu mẫu vào các list trống.");
      render();
    } else if (action === "refresh") {
      await refresh();
      notify("Đã làm mới dữ liệu từ SharePoint.");
    } else if (action === "open-formulas") {
      if (!isAdmin()) throw new Error("Chỉ quản trị viên được sửa công thức.");
      formulaDraft = null;
      formulaSampleCode = "";
      location.hash = "#/formulas";
    } else if (action.startsWith("formula-") || action === "tile-number") {
      if (!isAdmin()) throw new Error("Chỉ quản trị viên được sửa công thức.");
      if (action === "formula-preview") showFormulaPreview();
      else if (action === "formula-close-palette") { paletteOpen = false; document.querySelector("#tile-palette").className = "closed"; }
      else if (action === "formula-open-palette") { paletteOpen = true; document.querySelector("#tile-palette").className = "open"; }
      else if (action === "formula-save") {
        previewFormula();
        const name = document.querySelector("#preset-name")?.value.trim();
        if (!name) throw new Error("Cần đặt tên preset.");
        const current = rows("CT_PriceFormulas").filter((item) => item.Product === formulaProduct && presetName(item) === name);
        const version = Math.max(0, ...current.map((item) => Number(item.Version || 0))) + 1;
        const makeDefault = document.querySelector("#formula-default")?.checked;
        await add("CT_PriceFormulas", { Title: presetTitle(name, version, environment), Product: formulaProduct, PresetName: name,
          IsDefault: makeDefault ? "Yes" : "No", Version: version,
          FormulaJson: JSON.stringify({ ...formulaDraft, product: formulaProduct, version }),
          EditedBy: account.username, EditedAt: new Date().toISOString(), Active: "Yes" });
        for (const item of current.filter((x) => x.Active === "Yes")) await update("CT_PriceFormulas", item.id, { Active: "No" });
        if (makeDefault) for (const item of rows("CT_PriceFormulas").filter((x) => x.Product === formulaProduct && x.Active === "Yes" && presetName(x) !== name && x.IsDefault === "Yes"))
          await update("CT_PriceFormulas", item.id, { IsDefault: "No" });
        loadFormulaDraft(formulaProduct, name); formulasView(); notify(`Đã lưu preset ${name} v${version}.`);
      } else if (action === "formula-row-add") {
        readFormulaEditor();
        formulaDraft.rows.splice(formulaDraft.rows.length - 1, 0, { label: "Dòng mới", tokens: [] });
        const added = formulaDraft.rows.length - 2;
        formulaDraft.rows.at(-1).tokens.push({ type: "op", value: "+" }, { type: "ref", index: added });
        tileRowIndex = formulaDraft.rows.length - 2;
        paletteOpen = !matchMedia("(max-width: 760px)").matches;
        formulaDirty = true; formulasView();
      } else if (action === "formula-row-delete") {
        if (tileRowIndex < 0) throw new Error("Chọn dòng cần bỏ trước.");
        if (formulaDraft.rows.length <= 2 || tileRowIndex === formulaDraft.rows.length - 1) throw new Error("Giữ ít nhất một dòng và dòng TỔNG.");
        readFormulaEditor(); formulaDraft.rows.splice(tileRowIndex, 1);
        for (const row of formulaDraft.rows) {
          for (let index = row.tokens.length - 1; index >= 0; index--) if (row.tokens[index].type === "ref" && row.tokens[index].index === tileRowIndex) {
            row.tokens.splice(index, 1);
            if (row.tokens[index - 1]?.type === "op") row.tokens.splice(index - 1, 1);
            else if (row.tokens[index]?.type === "op") row.tokens.splice(index, 1);
          }
          row.tokens = row.tokens.map((tile) => tile.type === "ref" && tile.index > tileRowIndex ? { ...tile, index: tile.index - 1 } : tile);
        }
        tileRowIndex = 0; formulaDirty = true; formulasView();
      } else if (action === "tile-number") {
        const value = document.querySelector("#tile-number-input")?.value;
        if (value === "" || !Number.isFinite(Number(value))) throw new Error("Nhập số trước khi thêm ô.");
        readFormulaEditor(); formulaDraft.rows[tileRowIndex].tokens.push({ type: "number", value: Number(value) });
        formulaDirty = true; formulasView();
      }
    } else if (action === "cleanup-preview") {
      if (!isAdmin()) throw new Error("Chỉ quản trị viên được dọn môi trường thử.");
      const result = await cleanupPreview();
      document.querySelector("#cleanup-summary").innerHTML = `<p>Sẽ xoá ${result.testLists.length} list CTTEST_ (${result.testRows} dòng) và ${result.liveItems.length} dòng CT_ có Title bắt đầu bằng “TEST ”. Không đụng AOG_.</p><details><summary>Xem dòng TEST (${result.liveItems.length})</summary>${result.liveItems.map((item) => `<p>${esc(item.listName)} · ${esc(item.title)}</p>`).join("")}</details><p>CT_Documents: ${result.documentItems.length} file/thư mục TEST (${result.documentItems.map((item) => esc(item.name)).join(", ") || "không có"}). Chỉ liệt kê; chưa xoá file.</p><label><input id="cleanup-samples" type="checkbox"> Xoá thêm ${result.sampleItems.length} dòng MẪU giá giả trong CT_ (mặc định tắt)</label><details><summary>Xem dòng MẪU</summary>${result.sampleItems.map((item) => `<p>${esc(item.listName)} · ${esc(item.title)}</p>`).join("")}</details><label class="field">Gõ XOA để xác nhận<input id="cleanup-confirm" autocomplete="off"></label>${button("Dọn môi trường test", "cleanup-run", "danger")}`;
    } else if (action === "cleanup-run") {
      if (!isAdmin()) throw new Error("Chỉ quản trị viên được dọn môi trường thử.");
      const result = await cleanupTest(document.querySelector("#cleanup-confirm")?.value, document.querySelector("#cleanup-samples")?.checked);
      notify(`Đã dọn ${result.lists} list thử và ${result.rows} dòng TEST ở môi trường thật.`);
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
    else if (action === "export-shipments") {
      const columns = ["Code", "Product", "Customer", "Origin", "Destination", "Stage", "Status", "Owner", "NextMilestone", "NextDeadline", "Deadline", "FlightNumber"];
      const csv = [columns.join(","), ...filteredShipments.map((item) => columns.map((key) => `"${String(item[key] || "").replaceAll('"', '""')}"`).join(","))].join("\r\n");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
      link.download = "CT_Shipments_filtered.csv";
      link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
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
        Title: environment === "test" && v.comment.startsWith("TEST")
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
    if (input.id === "quick-airport") {
      const airport = rows("CT_Airports").find((x) => x.Code === input.value);
      document.querySelector("#quick-zone").textContent = airport?.TimeZone ? `${airport.Code}: ${airport.TimeZone} · ${localTime(new Date().toISOString(), airport.TimeZone)}` : "Chưa có múi giờ sân bay.";
    } else if (input.dataset.messageLanguage !== undefined) {
      messageLanguage = input.value;
      if (route() === "/new" && chosen) document.querySelector("#customer-message").value = quoteMessage();
      else if (route().startsWith("/shipment/")) {
        const x = activeShipment();
        document.querySelector("#update-message").value = template(x.Stage === "Đã đóng" ? "delivered" : "update", x);
      }
    } else if (["dashboard-from", "dashboard-to", "dashboard-period"].includes(input.id)) {
      dashboardFrom = document.querySelector("#dashboard-from").value;
      dashboardTo = document.querySelector("#dashboard-to").value;
      dashboardPeriod = document.querySelector("#dashboard-period").value;
      adminView();
    } else if (input.name === "product" && route() === "/new") {
      const obc = input.value === "OBC";
      document.querySelector("#obc-section").hidden = !obc;
      document
        .querySelectorAll("#obc-section input, #obc-section select")
        .forEach((el) => (el.disabled = !obc));
      const preset = document.querySelector('[name="pricePreset"]');
      if (preset) preset.innerHTML = presetNames(input.value).map((name) => `<option>${esc(name)}</option>`).join("");
      invalidateQuote();
    } else if (input.name === "formulaProduct" && route() === "/formulas") {
      loadFormulaDraft(input.value);
      formulaSampleCode = "";
      formulasView();
    } else if (input.id === "formula-preset" && route() === "/formulas") {
      loadFormulaDraft(formulaProduct, input.value);
      formulasView();
    } else if (input.id === "formula-sample" && route() === "/formulas") {
      formulaSampleCode = input.value;
      formulasView();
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
  if ((e.target.dataset.rowLabel !== undefined || e.target.id === "preset-name") && route() === "/formulas") formulaDirty = true;
  if (e.target.id === "quick-search") {
    const panel = document.querySelector("#quick-results"), matches = quickMatches(e.target.value);
    panel.innerHTML = matches.map((item) => `<a href="#/shipment/${encodeURIComponent(item.code)}">${esc(item.label)}</a>`).join("") || "<p>Không tìm thấy lô phù hợp.</p>";
    panel.hidden = !e.target.value.trim();
  }
  if (e.target.id === "activity-search") {
    const q = e.target.value.toLocaleLowerCase("vi-VN");
    document.querySelectorAll("#cockpit-activity .activity-row").forEach((row) => row.hidden = !row.textContent.toLocaleLowerCase("vi-VN").includes(q));
  }
  if (["quick-kg", "quick-length", "quick-width", "quick-height"].includes(e.target.id)) {
    const numberOf = (id) => Number(document.querySelector(`#${id}`)?.value || 0);
    const volume = numberOf("quick-length") * numberOf("quick-width") * numberOf("quick-height") / 6000;
    document.querySelector("#quick-weight").textContent = `Kg thể tích: ${volume.toFixed(2)} · Kg tính cước: ${Math.max(volume, numberOf("quick-kg")).toFixed(2)}`;
  }
  if (e.target.matches('input[type="datetime-local"], input[name="origin"], input[name="destination"]')) updateTimeHints();
  if (e.target.dataset.blockKey && route() === "/formulas") {
    formulaDirty = true;
    clearTimeout(formulaPreviewTimer);
    formulaPreviewTimer = setTimeout(() => { if (route() === "/formulas") showFormulaPreview(); }, 250);
  }
  if (e.target.dataset.pasteTable) previewPaste(e.target.dataset.pasteTable);
  if (e.target.closest("#new-form") && e.target.id !== "customer-message" && e.target.dataset.messageLanguage === undefined)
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
document.addEventListener("dblclick", (event) => {
  const row = event.target.closest("[data-select-shipment]");
  if (row) location.hash = `#/shipment/${encodeURIComponent(row.dataset.selectShipment)}`;
});
document.addEventListener("keydown", async (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && account) {
    event.preventDefault(); document.querySelector("#quick-search")?.focus(); return;
  }
  if (event.key === "Escape") document.querySelectorAll(".header-popover").forEach((node) => node.hidden = true);
  if (event.target.id === "comment-body" && event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    const body = event.target.value.trim(), code = activeShipment()?.Code;
    if (!body || !code) return;
    event.target.disabled = true;
    try {
      const item = await add("CT_Comments", { Title: commentTitle(code, environment), ShipmentCode: code, Body: body,
        CommentAuthor: account.name || account.username, CreatedAt: new Date().toISOString() });
      commentsForShipment.push(item); commentsCode = code;
      document.querySelector("#shipment-comments")?.insertAdjacentHTML("beforeend", `<p class="comment"><strong>${esc(item.CommentAuthor)}</strong><small>${dateText(item.CreatedAt)}</small><span>${esc(item.Body)}</span></p>`);
      recentActivity.unshift(item); event.target.value = ""; notify("Đã gửi bình luận.");
    } catch (error) { fail(error); }
    finally { event.target.disabled = false; }
  }
});
document.addEventListener("dragstart", (event) => {
  const tile = event.target.closest("#tile-palette [data-tile-type]");
  if (tile) event.dataTransfer.setData("application/x-ct-tile", JSON.stringify({ type: tile.dataset.tileType,
    key: tile.dataset.tileKey, value: tile.dataset.tileValue, index: tile.dataset.tileIndex ? Number(tile.dataset.tileIndex) : undefined }));

});
document.addEventListener("dragover", (event) => {
  if (event.target.closest("[data-tile-drop]")) event.preventDefault();
});
document.addEventListener("drop", (event) => {
  const tileDrop = event.target.closest("[data-tile-drop]");
  if (tileDrop && route() === "/formulas") {
    event.preventDefault();
    const raw = event.dataTransfer.getData("application/x-ct-tile");
    if (!raw) return;
    readFormulaEditor(); tileRowIndex = Number(tileDrop.dataset.tileDrop);
    formulaDraft.rows[tileRowIndex].tokens.push(JSON.parse(raw)); formulaDirty = true; formulasView(); return;
  }

});
start();
