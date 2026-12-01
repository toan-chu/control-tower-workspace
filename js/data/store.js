import { config } from "../config.js";
import { schema, documents, sample } from "../schema.js";
import { isTestTitle, isSampleTitle } from "../cleanup.js";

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
const requestTimes = [];
let totalCalls = 0;
export const graphCallsLastMinute = () => requestTimes.filter((time) => time >= Date.now() - 60000).length;
export const graphTotalCalls = () => totalCalls;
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
  requestTimes.push(Date.now());
  totalCalls++;
  while (requestTimes[0] < Date.now() - 60000) requestTimes.shift();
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
async function eventIndexReady() {
  if (ids.eventsIndexed === undefined && ids.lists?.CT_ShipmentEvents) {
    const columns = await pages(`${listPath("CT_ShipmentEvents")}/columns?$select=name,indexed&$top=200`);
    ids.eventsIndexed = !!columns.find((column) => column.name === "OccurredAt" && column.indexed);
    saveIds();
  }
  return ids.eventsIndexed === true;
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
  const names = Object.keys(schema).filter((name) => name !== "CT_Comments" && ids.lists[name]);
  if (!names.length) {
    loadMs = Math.round(performance.now() - start);
    publish();
    return data;
  }
  const activityDays = Number((data.CT_Settings || []).find((item) => item.SettingKey === "ActivityDays")?.SettingValue
    || sample.CT_Settings.find((item) => item.SettingKey === "ActivityDays")?.SettingValue);
  const since = new Date(Date.now() - activityDays * 86400000).toISOString();
  const filterEvents = names.includes("CT_ShipmentEvents") && await eventIndexReady();
  const requests = names.map((name, i) => ({
    id: String(i + 1),
    method: "GET",
    url: `${listPath(name)}/items?$expand=fields($select=${["Title", ...schema[name].map((c) => c.name)].join(",")})&$select=id,fields&$top=200${name === "CT_ShipmentEvents" && filterEvents ? `&$filter=fields/OccurredAt ge '${since}'` : ""}`,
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
    const current = await pages(`${listPath(name)}/columns?$select=id,name,indexed&$top=200`);
    const known = new Set(current.map((c) => c.name));
    for (const column of columns)
      if (!known.has(column.name)) {
        onProgress(`Thêm ${name}.${column.name}`);
        await request(`${listPath(name)}/columns`, {
          method: "POST",
          body: column,
        });
      }
      else if (column.indexed && !current.find((item) => item.name === column.name)?.indexed) {
        const found = current.find((item) => item.name === column.name);
        onProgress(`Đánh index ${name}.${column.name}`);
        await request(`${listPath(name)}/columns/${found.id}`, { method: "PATCH", body: { indexed: true } });
      }
    if (name === "CT_ShipmentEvents") { ids.eventsIndexed = true; saveIds(); }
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
  if (environment === "test" && data.CT_Settings?.length) {
    for (const row of sample.CT_Settings.filter((item) => ["DeadlineYellowMinutes", "DeadlineRedMinutes", "ActivityDays"].includes(item.SettingKey)))
      if (!data.CT_Settings.some((item) => item.SettingKey === row.SettingKey))
        await add("CT_Settings", { ...row, Title: `TEST ${row.Title}` });
  }
  if (environment === "test" && data.CT_MessageTemplates?.length) {
    for (const row of sample.CT_MessageTemplates.filter((item) => item.Language === "EN"))
      if (!data.CT_MessageTemplates.some((item) => item.TemplateKey === row.TemplateKey && item.Language === "EN"))
        await add("CT_MessageTemplates", { ...row, Title: `TEST ${row.Title}` });
  }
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
const safeFilter = (value) => String(value).replaceAll("'", "''");
export async function shipmentComments(code) {
  await listIds();
  if (!ids.lists.CT_Comments) return [];
  const query = `$expand=fields($select=Title,ShipmentCode,Body,CommentAuthor,CreatedAt)&$select=id,fields&$filter=fields/ShipmentCode eq '${safeFilter(code)}'&$top=200`;
  return (await pages(`${listPath("CT_Comments")}/items?${query}`)).map((item) => ({ id: item.id, ...item.fields }));
}
export async function recentComments(days) {
  await listIds();
  if (!ids.lists.CT_Comments) return [];
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const query = `$expand=fields($select=Title,ShipmentCode,Body,CommentAuthor,CreatedAt)&$select=id,fields&$filter=fields/CreatedAt ge '${since}'&$top=200`;
  return (await pages(`${listPath("CT_Comments")}/items?${query}`)).map((item) => ({ id: item.id, ...item.fields }));
}
export async function loadShipmentEvents(code) {
  await listIds();
  if (!ids.lists.CT_ShipmentEvents) return [];
  const query = `$expand=fields($select=${["Title", ...schema.CT_ShipmentEvents.map((column) => column.name)].join(",")})&$select=id,fields&$filter=fields/ShipmentCode eq '${safeFilter(code)}'&$top=200`;
  const items = (await pages(`${listPath("CT_ShipmentEvents")}/items?${query}`)).map((item) => ({ id: item.id, ...item.fields }));
  data.CT_ShipmentEvents = [
    ...(data.CT_ShipmentEvents || []).filter((item) => item.ShipmentCode !== code),
    ...items,
  ];
  publish();
  return items;
}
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
  const liveItems = [], sampleItems = [], documentItems = [];
  let testRows = 0;
  for (const list of testLists) {
    const items = await pages(`/sites/${site}/lists/${list.id}/items?$select=id&$top=200`);
    testRows += items.length;
  }
  for (const list of liveLists) {
    const items = await pages(`/sites/${site}/lists/${list.id}/items?$expand=fields($select=Title)&$select=id,fields&$top=200`);
    for (const item of items) {
      const title = item.fields?.Title || "";
      if (isTestTitle(title)) liveItems.push({ listId: list.id, itemId: item.id, listName: list.displayName, title });
      else if (["CT_Settings", "CT_AFRates", "CT_BaggagePolicy", "CT_PriceFormulas"].includes(list.displayName) && isSampleTitle(title))
        sampleItems.push({ listId: list.id, itemId: item.id, listName: list.displayName, title });
    }
  }
  const docs = all.find((item) => item.displayName === "CT_Documents");
  if (docs) {
    const drive = (await request(`/sites/${site}/lists/${docs.id}/drive`)).id;
    const children = await pages(`/drives/${drive}/root/children?$select=id,name,folder,file&$top=200`);
    documentItems.push(...children.filter((item) => isTestTitle(item.name)).map((item) => ({ name: item.name, kind: item.folder ? "folder" : "file" })));
  }
  return { testLists, testRows, liveItems, sampleItems, documentItems };
}
export async function cleanupTest(confirmation, includeSamples = false) {
  if (confirmation !== "XOA") throw new Error("Cần gõ đúng XOA để xác nhận.");
  const preview = await cleanupPreview();
  const site = await siteId();
  for (const item of preview.liveItems)
    await request(`/sites/${site}/lists/${item.listId}/items/${item.itemId}`, { method: "DELETE" });
  if (includeSamples) for (const item of preview.sampleItems)
    await request(`/sites/${site}/lists/${item.listId}/items/${item.itemId}`, { method: "DELETE" });
  for (const list of preview.testLists)
    await request(`/sites/${site}/lists/${list.id}`, { method: "DELETE" });
  store.clear();
  return { lists: preview.testLists.length, rows: preview.liveItems.length };
}
