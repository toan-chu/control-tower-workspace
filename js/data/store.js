import { config } from "../config.js";
import { schema, documents, sample } from "../schema.js";

const root = "https://graph.microsoft.com/v1.0";
export const environment = new URLSearchParams(location.search).get("env") === "live" ? "live" : "test";
const prefix = environment === "test" ? "CTTEST_" : "CT_";
const physical = (name) => name.startsWith("CT_") ? prefix + name.slice(3) : name;
const cacheKey = `ct-data-v2-${environment}`;
const idsKey = `ct-ids-v2-${environment}`;
let auth;
let ids = JSON.parse(sessionStorage.getItem(idsKey) || "{}");
let data = JSON.parse(sessionStorage.getItem(cacheKey) || "{}");
let listeners = new Set();
let loadMs = 0;
const publish = () => {
  sessionStorage.setItem(cacheKey, JSON.stringify(data));
  listeners.forEach((fn) => fn(data));
};
export const store = {
  setAuth(fn, username) {
    if (sessionStorage.getItem("ct-user") !== username) {
      data = {};
      ids = {};
      sessionStorage.removeItem(cacheKey);
      sessionStorage.removeItem(idsKey);
    }
    sessionStorage.setItem("ct-user", username);
    auth = fn;
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  snapshot() {
    return data;
  },
  loadTime() {
    return loadMs;
  },
  clear() {
    data = {};
    ids = {};
    sessionStorage.removeItem(cacheKey);
    sessionStorage.removeItem(idsKey);
    sessionStorage.removeItem("ct-user");
    publish();
  },
};
function errorFor(status, body) {
  const error =
    status === 401 || status === 403
      ? new Error(
          "Bạn chưa có quyền truy cập hoặc sửa dữ liệu trên site AOG. Liên hệ admin.",
        )
      : new Error(
          body?.error?.message
            ? `Không thể hoàn tất thao tác: ${body.error.message}`
            : "Không thể kết nối SharePoint. Vui lòng thử lại.",
        );
  error.status = status;
  return error;
}
async function request(path, options = {}) {
  if (!auth) throw new Error("Bạn cần đăng nhập trước.");
  const token = await auth();
  const res = await fetch(path.startsWith("https://") ? path : root + path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body instanceof Blob
        ? {}
        : options.body && typeof options.body !== "string"
          ? { "Content-Type": "application/json" }
          : {}),
      ...options.headers,
    },
    body:
      options.body &&
      !(options.body instanceof Blob) &&
      typeof options.body !== "string"
        ? JSON.stringify(options.body)
        : options.body,
  });
  const raw = await res.text();
  let body;
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    body = {};
  }
  if (!res.ok) throw errorFor(res.status, body);
  return body;
}
const saveIds = () => sessionStorage.setItem(idsKey, JSON.stringify(ids));
async function siteId() {
  if (!ids.site) {
    ids.site = (
      await request(`/sites/${config.siteHost}:${config.sitePath}`)
    ).id;
    saveIds();
  }
  return ids.site;
}
async function listIds(refresh = false) {
  const site = await siteId();
  if (!ids.lists || refresh) {
    const result = await pages(
      `/sites/${site}/lists?$select=id,displayName,name,list&$top=200`,
    );
    ids.lists = Object.fromEntries(
      result
        .filter((x) => x.displayName?.startsWith(prefix))
        .map((x) => [`CT_${x.displayName.slice(prefix.length)}`, x.id]),
    );
    saveIds();
  }
  return ids.lists;
}
function listPath(name) {
  if (!ids.site || !ids.lists?.[name])
    throw new Error(`Chưa khởi tạo ${name}. Mở Khởi tạo hệ thống.`);
  return `/sites/${ids.site}/lists/${ids.lists[name]}`;
}
async function pages(path) {
  const rows = [];
  let next = path;
  while (next) {
    const page = await request(next);
    rows.push(...(page.value || []));
    next = page["@odata.nextLink"];
  }
  return rows;
}
export async function refresh() {
  const start = performance.now();
  await listIds();
  const names = Object.keys(schema).filter((name) => ids.lists[name]);
  if (!names.length) {
    loadMs = Math.round(performance.now() - start);
    publish();
    return data;
  }
  const requests = names.map((name, i) => ({
    id: String(i + 1),
    method: "GET",
    url: `${listPath(name)}/items?$expand=fields($select=${["Title", ...schema[name].map((c) => c.name)].join(",")})&$select=id,fields&$top=200`,
  }));
  const batch = await request("/$batch", {
    method: "POST",
    body: { requests },
  });
  for (const response of batch.responses || []) {
    const name = names[Number(response.id) - 1];
    if (response.status >= 400) throw errorFor(response.status, response.body);
    const rows = [...(response.body.value || [])];
    let next = response.body["@odata.nextLink"];
    while (next) {
      const page = await request(next);
      rows.push(...page.value);
      next = page["@odata.nextLink"];
    }
    data[name] = rows.map((x) => ({ id: x.id, ...x.fields }));
  }
  loadMs = Math.round(performance.now() - start);
  publish();
  return data;
}
export async function initialize(onProgress = () => {}) {
  const site = await siteId();
  await listIds(true);
  for (const [name, columns] of Object.entries(schema)) {
    onProgress(`Kiểm tra ${name}`);
    if (!ids.lists[name]) {
      const created = await request(`/sites/${site}/lists`, {
        method: "POST",
        body: { displayName: physical(name), list: { template: "genericList" } },
      });
      ids.lists[name] = created.id;
      saveIds();
    }
    const current = await pages(
      `${listPath(name)}/columns?$select=name&$top=200`,
    );
    const known = new Set(current.map((c) => c.name));
    for (const column of columns)
      if (!known.has(column.name)) {
        onProgress(`Thêm ${name}.${column.name}`);
        await request(`${listPath(name)}/columns`, {
          method: "POST",
          body: column,
        });
      }
  }
  if (!ids.lists[documents]) {
    onProgress(`Tạo ${documents}`);
    const created = await request(`/sites/${site}/lists`, {
      method: "POST",
      body: { displayName: physical(documents), list: { template: "documentLibrary" } },
    });
    ids.lists[documents] = created.id;
    saveIds();
  }
  await refresh();
}
export async function seed(onProgress = () => {}) {
  await refresh();
  for (const [name, rows] of Object.entries(sample)) {
    if (!ids.lists[name]) throw new Error(`Hãy khởi tạo ${name} trước.`);
    if ((data[name] || []).length) continue;
    for (const row of rows) {
      onProgress(`Nạp ${name}`);
      await add(name, environment === "test" ? { ...row, Title: `TEST ${row.Title}` } : row);
    }
  }
}
export async function add(name, fields) {
  const item = { id: `pending-${crypto.randomUUID()}`, ...fields };
  data[name] = [item, ...(data[name] || [])];
  publish();
  try {
    const saved = await request(`${listPath(name)}/items`, {
      method: "POST",
      body: { fields },
    });
    Object.assign(item, { id: saved.id, ...saved.fields });
    publish();
    return item;
  } catch (error) {
    data[name] = data[name].filter((x) => x !== item);
    publish();
    throw error;
  }
}
export async function update(name, id, fields) {
  const item = (data[name] || []).find((x) => x.id === id);
  if (!item) throw new Error("Không tìm thấy dữ liệu.");
  const before = { ...item };
  Object.assign(item, fields);
  publish();
  try {
    await request(`${listPath(name)}/items/${id}/fields`, {
      method: "PATCH",
      body: fields,
    });
    return item;
  } catch (error) {
    Object.keys(item).forEach((k) => delete item[k]);
    Object.assign(item, before);
    publish();
    throw error;
  }
}
export async function upload(code, file) {
  await listIds();
  const drive = (await request(`${listPath(documents)}/drive`)).id;
  const folders = await pages(
    `/drives/${drive}/root/children?$select=id,name,folder&$top=200`,
  );
  let folder = folders.find((item) => item.name === code && item.folder);
  if (!folder) {
    folder = await request(`/drives/${drive}/root/children`, {
      method: "POST",
      body: {
        name: code,
        folder: {},
        "@microsoft.graph.conflictBehavior": "fail",
      },
    });
  }
  const safeName = `${crypto.randomUUID()}-${file.name.replace(/[\\/:*?"<>|]/g, "_")}`;
  const result = await request(
    `/drives/${drive}/items/${folder.id}:/${encodeURIComponent(safeName)}:/content`,
    {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type || "application/octet-stream" },
    },
  );
  return result.webUrl;
}
export async function documentNames(code) {
  await listIds();
  const drive = (await request(`${listPath(documents)}/drive`)).id;
  const folder = await request(
    `/drives/${drive}/root:/${encodeURIComponent(code)}`,
  );
  return await pages(
    `/drives/${drive}/items/${folder.id}/children?$select=name,webUrl&$top=200`,
  );
}
export const settings = (key) =>
  Number(
    (data.CT_Settings || []).find((x) => x.SettingKey === key)?.SettingValue,
  );
export const rows = (name) => data[name] || [];
export async function freshShipmentCodes(product, today = new Date()) {
  await listIds();
  const prefixCode = `${product}-${String(today.getFullYear()).slice(-2)}${String(today.getMonth() + 1).padStart(2, "0")}-`;
  if (!ids.lists.CT_Shipments) return [];
  const items = await pages(`${listPath("CT_Shipments")}/items?$expand=fields($select=Code)&$select=id,fields&$top=200`);
  return items.map((item) => item.fields || {}).filter((fields) => fields.Code?.startsWith(prefixCode));
}
export async function cleanupPreview() {
  if (environment !== "test") throw new Error("Chỉ dọn trong môi trường thử.");
  const site = await siteId();
  const all = await pages(`/sites/${site}/lists?$select=id,displayName&$top=200`);
  const testLists = all.filter((item) => item.displayName?.startsWith("CTTEST_"));
  const liveLists = all.filter((item) => item.displayName?.startsWith("CT_") && item.displayName !== "CT_Documents");
  const liveItems = [];
  let testRows = 0;
  for (const list of testLists) {
    const items = await pages(`/sites/${site}/lists/${list.id}/items?$select=id&$top=200`);
    testRows += items.length;
  }
  for (const list of liveLists) {
    const items = await pages(`/sites/${site}/lists/${list.id}/items?$expand=fields($select=Title)&$select=id,fields&$top=200`);
    for (const item of items) if (/TEST/i.test(item.fields?.Title || ""))
      liveItems.push({ listId: list.id, itemId: item.id, listName: list.displayName });
  }
  return { testLists, testRows, liveItems };
}
export async function cleanupTest(confirmation) {
  if (confirmation !== "XOA") throw new Error("Cần gõ đúng XOA để xác nhận.");
  const preview = await cleanupPreview();
  const site = await siteId();
  for (const item of preview.liveItems)
    await request(`/sites/${site}/lists/${item.listId}/items/${item.itemId}`, { method: "DELETE" });
  for (const list of preview.testLists)
    await request(`/sites/${site}/lists/${list.id}`, { method: "DELETE" });
  store.clear();
  return { lists: preview.testLists.length, rows: preview.liveItems.length };
}
