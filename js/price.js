import { calculateTiles } from "./formulaTiles.js";

const settingValue = (block, settings) => {
  const value = block.setting ? settings(block.setting) : Number(block.value);
  if (!Number.isFinite(value)) throw new Error(`Thiếu giá trị cho khối “${block.label}”.`);
  return value;
};

export function weights(packages) {
  const real = packages.reduce((sum, item) => sum + Number(item.kg || 0), 0);
  const volume = packages.reduce((sum, item) =>
    sum + Number(item.length || 0) * Number(item.width || 0) * Number(item.height || 0) / 6000, 0);
  return { real, volume, chargeable: Math.max(real, volume) };
}

export function chargeDays(start, end, includeWeekends = false) {
  const from = new Date(start), to = new Date(end);
  if (!Number.isFinite(+from) || !Number.isFinite(+to) || to < from)
    throw new Error("Giờ bay/đến không hợp lệ để tính ngày flyer.");
  let days = 0;
  for (let day = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
    day <= Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()); day += 86400000)
    if (includeWeekends || ![0, 6].includes(new Date(day).getUTCDay())) days++;
  return Math.max(1, days);
}

export const initialFormula = (product) => ({
  product,
  version: 1,
  currency: "USD",
  blocks: product === "OBC" ? [
    { type: "constant", label: "First Mile", setting: "FirstMile" },
    { type: "lookup", label: "Vé máy bay", table: "Ticket" },
    { type: "multiply", label: "Hệ số an toàn vé", setting: "TicketSafetyFactor" },
    { type: "lookup", label: "Excess baggage", table: "BaggagePolicy" },
    { type: "perDay", label: "Flyer Charges", setting: "FlyerDailyCharge", includeWeekends: false },
    { type: "constant", label: "Profit", setting: "Profit" },
    { type: "constant", label: "Last Mile", setting: "LastMile" },
    { type: "round", label: "Làm tròn", digits: 2 },
  ] : [
    { type: "lookup", label: "Đơn giá cước", table: "AFRates" },
    { type: "perKg", label: "Cước theo trọng lượng tính cước", basis: "chargeable", source: "AFRates" },
    { type: "round", label: "Làm tròn", digits: 2 },
  ],
});

export function calculateFormula(formula, input, tables, settings) {
  if (formula?.rows) return calculateTiles(formula, input, tables, settings,
    formula.legacyBlocks ? calculateFormula({ ...formula, rows: undefined, blocks: formula.legacyBlocks }, input, tables, settings) : null);
  if (!formula?.blocks?.length) throw new Error("Chưa có công thức giá cho sản phẩm này.");
  const weight = weights(input.packages || []);
  const lines = [];
  const breakdown = {};
  let total = 0, previous = 0, rate = null, currency = formula.currency || "USD";
  for (const block of formula.blocks) {
    let amount = 0, detail = "";
    if (block.type === "constant") {
      amount = settingValue(block, settings);
      detail = block.setting || "Giá trị cố định";
    } else if (block.type === "lookup" && block.table === "Ticket") {
      amount = Number(input.flight?.ticket);
      if (!Number.isFinite(amount)) throw new Error("Thiếu giá vé chuyến bay.");
      detail = `${input.flight.airline} ${input.flight.number}`;
    } else if (block.type === "lookup" && block.table === "BaggagePolicy") {
      const policy = tables.baggage.find((item) =>
        item.Airline?.toUpperCase() === input.flight?.airline?.toUpperCase() &&
        item.Cabin?.toLowerCase() === input.flight?.cabin?.toLowerCase());
      if (!policy || policy.Currency !== "USD") throw new Error("Thiếu chính sách hành lý bằng USD.");
      amount = Math.max(0, weight.real - Number(policy.IncludedKg || 0)) * Number(policy.ExcessPerKg || 0);
      detail = `${weight.real.toFixed(2)} kg thực − ${policy.IncludedKg} kg gồm vé`;
    } else if (block.type === "lookup" && block.table === "AFRates") {
      rate = tables.rates.find((item) => item.Product === input.product &&
        item.Origin?.toUpperCase() === input.origin?.toUpperCase() &&
        item.Destination?.toUpperCase() === input.destination?.toUpperCase());
      if (!rate) throw new Error("Chưa có cước cho route này trong CT_AFRates.");
      currency = rate.Currency || currency;
      detail = `${rate.Origin}–${rate.Destination}: ${rate.Rate} ${currency}/${rate.Unit || "kg"}`;
    } else if (block.type === "perKg") {
      const kg = weight[block.basis || "chargeable"];
      const unit = block.source === "AFRates" ? Number(rate?.Rate) : settingValue(block, settings);
      if (!Number.isFinite(unit)) throw new Error("Thiếu đơn giá theo kg.");
      const calculated = kg * unit;
      amount = block.source === "AFRates" ? Math.max(calculated, Number(rate.MinimumCharge || 0)) : calculated;
      detail = `${kg.toFixed(2)} kg × ${unit} ${currency}` + (amount > calculated ? `; tối thiểu ${rate.MinimumCharge}` : "");
    } else if (block.type === "perPackage") {
      amount = (input.packages || []).length * settingValue(block, settings);
      detail = `${input.packages.length} kiện`;
    } else if (block.type === "perDay") {
      const days = chargeDays(input.flight.departure, input.flight.arrival, !!block.includeWeekends);
      amount = days * settingValue(block, settings);
      detail = `${days} ngày${block.includeWeekends ? " (gồm cuối tuần)" : " làm việc"}`;
    } else if (block.type === "multiply") {
      const factor = settingValue(block, settings);
      amount = previous * (factor - 1);
      detail = `${previous.toFixed(2)} × ${factor}`;
    } else if (block.type === "percent") {
      const percent = settingValue(block, settings);
      amount = (block.base === "previous" ? previous : total) * percent / 100;
      detail = `${percent}% ${block.base === "previous" ? "khối trước" : "tạm tính"}`;
    } else if (block.type === "if") {
      const actual = block.field === "packages" ? (input.packages || []).length : input[block.field];
      const matches = block.operator === "gte" ? Number(actual) >= Number(block.compare)
        : String(actual || "").toLowerCase() === String(block.compare || "").toLowerCase();
      amount = matches ? settingValue(block, settings) : 0;
      detail = matches ? "Điều kiện khớp" : "Điều kiện không khớp";
    } else if (block.type === "round") {
      const digits = Math.max(0, Math.min(4, Number(block.digits ?? 2)));
      amount = Math.round(total * 10 ** digits) / 10 ** digits - total;
      detail = `${digits} chữ số thập phân`;
    } else throw new Error(`Loại khối không hỗ trợ: ${block.type}`);
    if (!Number.isFinite(amount)) throw new Error(`Khối “${block.label}” trả về số tiền không hợp lệ.`);
    total += amount;
    if (block.type !== "multiply") previous = amount;
    else previous += amount;
    lines.push({ label: block.label, type: block.type, amount, detail, total });
    breakdown[block.label] = (breakdown[block.label] || 0) + amount;
  }
  return { total, currency, lines, weight, breakdown, formulaVersion: formula.version, rate };
}
