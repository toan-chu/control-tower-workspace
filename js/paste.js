const maxRows = 100;

function tableRows(text, isHeader) {
  const lines = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  const rows = lines
    .map((line, index) => ({
      line: index + 1,
      cells: line.split("\t").map((cell) => cell.trim()),
    }))
    .filter((row) => row.cells.some(Boolean));
  if (!rows.length) throw new Error("Hãy dán ít nhất một dòng từ Excel.");
  if (rows[0].cells.length === 1)
    throw new Error("Bảng cần các cột phân tách bằng Tab. Hãy copy cả vùng ô trong Excel.");
  if (isHeader(rows[0].cells)) rows.shift();
  if (!rows.length) throw new Error("Bảng chỉ có tiêu đề, chưa có dữ liệu.");
  if (rows.length > maxRows)
    throw new Error(`Mỗi lần dán tối đa ${maxRows} dòng. Hãy chia bảng thành nhiều phần.`);
  return rows;
}

function requiredNumber(value, label, line, allowZero = false) {
  const compact = value.replace(/\s/g, "");
  if (/^[1-9]\d{0,2}[,.]\d{3}$/.test(compact))
    throw new Error(`Dòng ${line}: ${label} có thể dùng dấu phân cách hàng nghìn. Hãy viết lại không có dấu phân cách.`);
  if (!/^\d+(?:[.,]\d+)?$/.test(compact))
    throw new Error(`Dòng ${line}: ${label} phải là số dùng dấu chấm hoặc phẩy thập phân.`);
  const result = Number(compact.replace(",", "."));
  if (!Number.isFinite(result) || (allowZero ? result < 0 : result <= 0))
    throw new Error(`Dòng ${line}: ${label} phải ${allowZero ? "không âm" : "lớn hơn 0"}.`);
  return String(result);
}

function localDate(value, line, label) {
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})$/);
  const vn = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})$/);
  if (!iso && !vn)
    throw new Error(`Dòng ${line}: ${label} cần dạng 30/11/2026 09:00 hoặc 2026-11-30 09:00.`);
  const [, y, m, d, h, min] = iso || [vn[0], vn[3], vn[2], vn[1], vn[4], vn[5]];
  const parsed = new Date(Date.UTC(+y, +m - 1, +d, +h, +min));
  if (
    +y < 2000 || +y > 2100 ||
    parsed.getUTCFullYear() !== +y || parsed.getUTCMonth() !== +m - 1 ||
    parsed.getUTCDate() !== +d || parsed.getUTCHours() !== +h ||
    parsed.getUTCMinutes() !== +min
  ) throw new Error(`Dòng ${line}: ${label} không phải ngày giờ hợp lệ.`);
  return `${y.padStart(4, "0")}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T${h.padStart(2, "0")}:${min}`;
}

function parseRows(text, isHeader, convert) {
  const rows = tableRows(text, isHeader);
  const errors = [];
  const result = [];
  for (const row of rows) {
    try {
      result.push(convert(row.cells, row.line));
    } catch (error) {
      errors.push(error.message);
    }
  }
  if (errors.length) throw new Error(errors.slice(0, 4).join("\n"));
  return result;
}

export function parsePackageTable(text) {
  return parseRows(
    text,
    (cells) => /^(kg|trọng lượng|weight)/i.test(cells[0]),
    (cells, line) => {
      if (cells.length !== 4)
        throw new Error(`Dòng ${line}: cần đúng 4 cột Kg, Dài, Rộng, Cao.`);
      return {
        kg: requiredNumber(cells[0], "Kg", line),
        length: requiredNumber(cells[1], "Dài", line),
        width: requiredNumber(cells[2], "Rộng", line),
        height: requiredNumber(cells[3], "Cao", line),
      };
    },
  );
}

export function parseFlightTable(text) {
  return parseRows(
    text,
    (cells) => /^(hãng|airline)$/i.test(cells[0]),
    (cells, line) => {
      if (cells.length < 7 || cells.length > 8)
        throw new Error(`Dòng ${line}: cần 7 hoặc 8 cột chuyến bay như dòng mẫu.`);
      const airline = cells[0].toUpperCase();
      if (!/^[A-Z0-9]{2,3}$/.test(airline))
        throw new Error(`Dòng ${line}: hãng cần mã 2–3 ký tự.`);
      if (!cells[1]) throw new Error(`Dòng ${line}: thiếu số hiệu chuyến.`);
      const cabins = {
        economy: "Economy",
        "phổ thông": "Economy",
        "premium economy": "Premium Economy",
        business: "Business",
        "thương gia": "Business",
      };
      const cabin = cabins[cells[2].toLowerCase()];
      if (!cabin)
        throw new Error(`Dòng ${line}: hạng vé cần Economy, Premium Economy hoặc Business.`);
      const transfer = (cells[7] || "").toLowerCase();
      if (!["", "không", "no", "0", "false", "có", "yes", "1", "true"].includes(transfer))
        throw new Error(`Dòng ${line}: self-transfer chỉ nhận Có hoặc Không.`);
      return {
        airline,
        number: cells[1],
        cabin,
        departure: localDate(cells[3], line, "giờ bay"),
        arrival: localDate(cells[4], line, "giờ đến"),
        transitHours: requiredNumber(cells[5] || "0", "Transit", line, true),
        ticket: requiredNumber(cells[6], "Giá vé", line),
        selfTransfer: ["có", "yes", "1", "true"].includes(transfer),
      };
    },
  );
}

export const packageTemplate = "Kg\tDài\tRộng\tCao\n12,5\t40\t30\t20";
export const flightTemplate = "Hãng\tSố hiệu\tHạng vé\tBay địa phương\tĐến địa phương\tTransit giờ\tVé USD\tSelf-transfer\nVN\tVN123\tEconomy\t30/11/2026 09:00\t30/11/2026 16:00\t0\t850\tKhông";
