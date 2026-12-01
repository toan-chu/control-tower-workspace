import assert from "node:assert/strict";
import { initialFormula, calculateFormula } from "../js/price.js";
import { evaluateTiles, migrateFormula } from "../js/formulaTiles.js";

const n = (value) => ({ type: "number", value });
const o = (value) => ({ type: "op", value });
const p = (value) => ({ type: "paren", value });
assert.equal(evaluateTiles([p("("), n(3), o("+"), n(4), p(")"), o("×"), n(2)], (tile) => tile.value), 14);
assert.throws(() => evaluateTiles([p("("), n(3)], (tile) => tile.value), /ngoặc/);
assert.throws(() => evaluateTiles([n(3), p(")")], (tile) => tile.value), /ngoặc/);
assert.throws(() => evaluateTiles([n(3), o("÷"), n(0)], (tile) => tile.value), /chia cho 0/);
const tables = { baggage: [{ Airline: "VN", Cabin: "Economy", IncludedKg: 23, ExcessPerKg: 12, Currency: "USD" }],
  rates: [{ Product: "AOG", Origin: "SGN", Destination: "HAN", Rate: 180, MinimumCharge: 100, Currency: "USD" }] };
const values = { FirstMile: 50, LastMile: 50, Profit: 200, TicketSafetyFactor: 1.1, FlyerDailyCharge: 200 };
const settings = (key) => values[key];
const base = { packages: [{ kg: 30, length: 40, width: 30, height: 20 }],
  flight: { airline: "VN", cabin: "Economy", number: "TEST1", ticket: 400, departure: "2026-11-30T01:00:00Z", arrival: "2026-12-01T01:00:00Z" },
  origin: "SGN", destination: "HAN" };
for (const product of ["OBC", "AOG", "NFO"]) {
  const input = { ...base, product };
  if (product === "NFO") tables.rates.push({ ...tables.rates[0], Product: "NFO" });
  const old = calculateFormula(initialFormula(product), input, tables, settings);
  const migrated = calculateFormula(migrateFormula(initialFormula(product)), input, tables, settings);
  assert.equal(migrated.total, old.total, product);
}
console.log("7 phép kiểm công thức xếp ô đạt");
