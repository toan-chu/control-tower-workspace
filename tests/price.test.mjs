import assert from "node:assert/strict";
import { calculateFormula, initialFormula, weights } from "../js/price.js";

const settings = (key) => ({ FirstMile: 50, TicketSafetyFactor: 1.1, FlyerDailyCharge: 200, Profit: 200, LastMile: 50 })[key];
const packages = [{ kg: 30, length: 40, width: 30, height: 20 }];
assert.deepEqual(weights([{ kg: 2, length: 60, width: 50, height: 40 }]), { real: 2, volume: 20, chargeable: 20 });
const obc = calculateFormula(initialFormula("OBC"), {
  product: "OBC", packages,
  flight: { airline: "VN", cabin: "Economy", number: "VN1", ticket: 400,
    departure: "2026-11-30T01:00:00Z", arrival: "2026-12-01T01:00:00Z" },
}, { baggage: [{ Airline: "VN", Cabin: "Economy", IncludedKg: 23, ExcessPerKg: 12, Currency: "USD" }], rates: [] }, settings);
assert.equal(obc.total, 1224);
assert.equal(obc.formulaVersion, 1);
assert.equal(obc.lines.length, 8);
const rate = { Product: "AOG", Origin: "SGN", Destination: "HAN", Rate: 10, MinimumCharge: 150, Currency: "USD", Unit: "kg" };
const aog = calculateFormula(initialFormula("AOG"), { product: "AOG", origin: "SGN", destination: "HAN",
  packages: [{ kg: 2, length: 60, width: 50, height: 40 }] }, { rates: [rate], baggage: [] }, settings);
assert.equal(aog.total, 200);
assert.match(aog.lines[1].detail, /20.00 kg/);
assert.equal(calculateFormula(initialFormula("AOG"), { product: "AOG", origin: "SGN", destination: "HAN",
  packages: [{ kg: 1, length: 20, width: 20, height: 20 }] }, { rates: [rate], baggage: [] }, settings).total, 150);
assert.equal(calculateFormula({ blocks: [
  { type: "constant", label: "Gốc", value: 100 },
  { type: "perPackage", label: "Kiện", value: 5 },
  { type: "percent", label: "Phí", value: 10 },
  { type: "if", label: "Điều kiện", field: "direction", operator: "eq", compare: "Import", value: 7 },
  { type: "round", label: "Làm tròn", digits: 2 },
] }, { packages: [{}, {}], direction: "Import" }, { rates: [], baggage: [] }, settings).total, 128);
assert.throws(() => calculateFormula({ blocks: [{ type: "constant", label: "Thiếu", setting: "Absent" }] }, { packages: [] }, {}, settings), /Thiếu giá trị/);
console.log("9 phép kiểm công thức đạt");
