// Mẫu mốc theo loại hình. Lưu mẫu tạo phiên bản mới; lô đang chạy giữ bộ mốc của phiên bản lúc tạo lô.

export const move = (rows, i, d) => {
  const j = i + d;
  if (j < 0 || j >= rows.length) return rows;
  const a = [...rows]; [a[i], a[j]] = [a[j], a[i]]; return a;
};
export const remove = (rows, i) => rows.filter((_, k) => k !== i);
export const add = (rows, { name, step, due }) => {
  const n = (name || '').trim();
  if (!n) return rows;
  return [...rows, { name: n, step, due: (due || '').trim() || '—', proof: false, source: 'u' }];
};
export const update = (rows, i, patch) => rows.map((r, k) => (k === i ? { ...r, ...patch } : r));

// store = { version, templates:{prod:[rows]} } → trả về store mới, version + 1, kèm bản chụp phiên bản cũ.
export function saveVersion(store, prod, rows, history = []) {
  const version = store.version + 1;
  return {
    store: { version, templates: { ...store.templates, [prod]: rows } },
    history: [...history, { version: store.version, templates: store.templates }],
  };
}

// Bộ mốc cho một lô mới: chép từ mẫu, gắn số phiên bản để sau này truy lại.
export const instantiate = (store, prod) =>
  ({ templateVersion: store.version, milestones: (store.templates[prod] || []).map(r => ({ ...r, done: false, skipped: false })) });
