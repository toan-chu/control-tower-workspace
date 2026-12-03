// Bảng tính giá kiểu Excel: mỗi dòng khoản mục = đơn giá (USD, hoặc VND ÷ tỷ giá) × số lượng × hệ số.
// Tổng (ô đầu ra) = SUM các dòng. Giá trị người dùng sửa nằm trong `edits` theo địa chỉ ô (B12, D12, E12, B6…).

export function compute(rows, edits = {}) {
  const num = (k, d) => { const v = edits[k]; const n = v === undefined ? Number(d) : parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
  const fxRow = rows.find(r => r.key === 'B6');
  const fx = num('B6', fxRow ? fxRow.b : 25500) || 1;
  let sum = 0; const lines = [];
  rows.forEach((r, i) => {
    const n = i + 1;
    if (r.kind !== 'line') return;
    const usd = (r.c === 'VND' ? num('B' + n, r.b) / fx : num('B' + n, r.b)) * num('D' + n, r.d) * num('E' + n, r.e);
    sum += usd; lines.push({ row: n, usd });
  });
  const first = rows.findIndex(r => r.kind === 'line') + 1;
  return { fx, lines, total: sum, formula: `=SUM(F${first}:F${rows.length})` };
}
export const fmt = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
