import { weights, chargeDays } from "./price.js";

export const tileLabels = {
  ticket: "Giá vé", realKg: "Kg thực", volumeKg: "Kg thể tích", chargeableKg: "Kg tính cước",
  packages: "Số kiện", days: "Số ngày", includedKg: "Kg miễn phí", excessKg: "Kg vượt mức", excessRate: "Phí mỗi kg",
  excess: "Phí hành lý", afRate: "Đơn giá AF", afCharge: "Cước AF đã tính tối thiểu",
};
const number = (value, label) => {
  const result = Number(value);
  if (!Number.isFinite(result)) throw new Error(`Thiếu số cho ${label}.`);
  return result;
};
const operation = (op, left, right) => {
  if (op === "+") return left + right;
  if (op === "−") return left - right;
  if (op === "×") return left * right;
  if (op === "÷") {
    if (right === 0) throw new Error("Không thể chia cho 0.");
    return left / right;
  }
  throw new Error("Phép tính chưa được hỗ trợ.");
};
export function evaluateTiles(tokens, values) {
  if (!tokens?.length) throw new Error("Dòng chưa có ô tính.");
  const output = [], operators = [], priority = { "+": 1, "−": 1, "×": 2, "÷": 2 };
  let expectsValue = true;
  for (const tile of tokens) {
    if (tile.type === "paren" && tile.value === "(") {
      if (!expectsValue) throw new Error("Thiếu phép tính trước dấu ngoặc.");
      operators.push("(");
    } else if (tile.type === "paren" && tile.value === ")") {
      if (expectsValue) throw new Error("Dấu ngoặc đóng đang thiếu giá trị.");
      while (operators.length && operators.at(-1) !== "(") output.push(operators.pop());
      if (!operators.length) throw new Error("Dư dấu ngoặc đóng.");
      operators.pop(); expectsValue = false;
    } else if (tile.type === "op") {
      if (expectsValue || !(tile.value in priority)) throw new Error("Thiếu giá trị trước phép tính.");
      while (operators.length && priority[operators.at(-1)] >= priority[tile.value]) output.push(operators.pop());
      operators.push(tile.value); expectsValue = true;
    } else {
      if (!expectsValue) throw new Error("Thiếu phép tính giữa hai ô.");
      output.push(number(values(tile), "ô tính")); expectsValue = false;
    }
  }
  if (expectsValue) throw new Error("Dòng còn thiếu giá trị ở cuối.");
  while (operators.length) {
    const op = operators.pop();
    if (op === "(") throw new Error("Thiếu dấu ngoặc đóng.");
    output.push(op);
  }
  const stack = [];
  for (const token of output) {
    if (typeof token === "number") stack.push(token);
    else {
      const right = stack.pop(), left = stack.pop();
      if (left === undefined || right === undefined) throw new Error("Dòng có phép tính thiếu số.");
      stack.push(operation(token, left, right));
    }
  }
  if (stack.length !== 1 || !Number.isFinite(stack[0])) throw new Error("Dòng chưa tính được kết quả hợp lệ.");
  return stack[0];
}
export function tileContext(input, tables) {
  const weight = weights(input.packages || []);
  const policy = tables.baggage.find((item) => item.Airline?.toUpperCase() === input.flight?.airline?.toUpperCase()
    && item.Cabin?.toLowerCase() === input.flight?.cabin?.toLowerCase());
  const rate = tables.rates.find((item) => item.Product === input.product && item.Origin?.toUpperCase() === input.origin?.toUpperCase()
    && item.Destination?.toUpperCase() === input.destination?.toUpperCase());
  const excessKg = policy ? Math.max(0, weight.real - number(policy.IncludedKg, "kg miễn phí")) : NaN;
  return { weight, rate, inputValues: {
    ticket: Number(input.flight?.ticket), realKg: weight.real, volumeKg: weight.volume, chargeableKg: weight.chargeable,
    packages: (input.packages || []).length,
    days: input.flight?.departure && input.flight?.arrival ? chargeDays(input.flight.departure, input.flight.arrival) : NaN,
    includedKg: Number(policy?.IncludedKg), excessKg, excessRate: Number(policy?.ExcessPerKg), excess: excessKg * Number(policy?.ExcessPerKg),
    afRate: Number(rate?.Rate), afCharge: rate ? Math.max(weight.chargeable * Number(rate.Rate), Number(rate.MinimumCharge || 0)) : NaN,
  } };
}
export function calculateTiles(formula, input, tables, settings, legacyResult) {
  if (!formula.rows?.length) throw new Error("Preset chưa có dòng tính.");
  const { weight, rate, inputValues } = tileContext(input, tables);
  const amounts = [], lines = [], breakdown = {};
  for (const [index, row] of formula.rows.entries()) {
    let amount;
    try {
      amount = evaluateTiles(row.tokens, (tile) => {
        if (tile.type === "input") return number(inputValues[tile.key], tileLabels[tile.key] || tile.key);
        if (tile.type === "setting") return number(settings(tile.key), tile.key);
        if (tile.type === "number") return number(tile.value, "số gõ tay");
        if (tile.type === "ref") {
          if (!Number.isInteger(tile.index) || tile.index >= index || tile.index < 0) throw new Error("Chỉ được dùng kết quả dòng phía trên.");
          return amounts[tile.index];
        }
        if (tile.type === "legacy") return number(legacyResult?.lines[tile.index]?.amount, "công thức cũ");
        throw new Error("Ô tính chưa được hỗ trợ.");
      });
    } catch (error) { throw new Error(`Dòng ${index + 1} “${row.label || "Chưa đặt tên"}”: ${error.message}`); }
    amounts.push(amount);
    lines.push({ label: row.label, type: "tiles", amount, detail: row.tokens.map((tile) => tile.type === "input" ? tileLabels[tile.key] : tile.type === "setting" ? tile.key : tile.type === "ref" ? `(${tile.index + 1})` : tile.value ?? "Giá trị cũ").join(" "), total: amount });
    if (index < formula.rows.length - 1) breakdown[row.label] = amount;
  }
  const digits = Math.max(0, Math.min(4, Number(formula.digits ?? 2)));
  const total = Math.round(amounts.at(-1) * 10 ** digits) / 10 ** digits;
  return { total, currency: rate?.Currency || formula.currency || "USD", lines, weight, breakdown, formulaVersion: formula.version, rate };
}
const input = (key) => ({ type: "input", key });
const setting = (key) => ({ type: "setting", key });
const ref = (index) => ({ type: "ref", index });
const op = (value) => ({ type: "op", value });
export function migrateFormula(formula) {
  if (formula.rows) return structuredClone(formula);
  const common = { product: formula.product, version: formula.version, currency: formula.currency || "USD", digits: 2 };
  if (formula.product === "OBC" && formula.blocks?.length === 8 && formula.blocks[1].table === "Ticket") {
    const rows = [
      { label: "First mile", tokens: [setting(formula.blocks[0].setting)] },
      { label: "Tiền vé", tokens: [input("ticket"), op("×"), setting(formula.blocks[2].setting)] },
      { label: "Excess", tokens: [input("excessKg"), op("×"), input("excessRate")] },
      { label: "Flyer", tokens: [input("days"), op("×"), setting(formula.blocks[4].setting)] },
      { label: "Profit", tokens: [setting(formula.blocks[5].setting)] },
      { label: "Last mile", tokens: [setting(formula.blocks[6].setting)] },
    ];
    rows.push({ label: "TỔNG", tokens: rows.flatMap((_, i) => i ? [op("+"), ref(i)] : [ref(i)]) });
    return { ...common, rows };
  }
  if (["AOG", "NFO"].includes(formula.product) && formula.blocks?.length === 3 && formula.blocks[0].table === "AFRates")
    return { ...common, rows: [{ label: "Cước AF", tokens: [input("afCharge")] }, { label: "TỔNG", tokens: [ref(0)] }] };
  const rows = formula.blocks.filter((block) => block.type !== "round").map((block, index) => ({ label: block.label, tokens: [{ type: "legacy", index }] }));
  rows.push({ label: "TỔNG", tokens: rows.flatMap((_, i) => i ? [op("+"), ref(i)] : [ref(i)]) });
  return { ...common, rows, legacyBlocks: formula.blocks };
}
