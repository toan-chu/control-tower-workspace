import assert from "node:assert/strict";
import { quoteObc, matchingRules, nextCode, toUtc } from "../js/logic.js";

const airport = toUtc("2026-11-30T08:00", "Asia/Ho_Chi_Minh");
assert.equal(airport, "2026-11-30T01:00:00.000Z");
assert.equal(
  nextCode("OBC", [{ Code: "OBC-2611-003" }], new Date("2026-11-30")),
  "OBC-2611-004",
);
const input = {
  direction: "Import US",
  packages: [{ kg: 30 }],
  flights: [
    {
      airline: "VN",
      cabin: "Economy",
      number: "VN1",
      departure: "2026-11-30T01:00:00Z",
      arrival: "2026-12-01T01:00:00Z",
      transitHours: 5,
      ticket: 400,
    },
    {
      airline: "VN",
      cabin: "Economy",
      number: "VN2",
      departure: "2026-11-30T01:00:00Z",
      arrival: "2026-12-01T01:00:00Z",
      transitHours: 7,
      ticket: 400,
    },
    {
      airline: "VN",
      cabin: "Economy",
      number: "VN3",
      departure: "2026-11-30T01:00:00Z",
      arrival: "2026-12-01T01:00:00Z",
      transitHours: 0,
      selfTransfer: true,
      ticket: 400,
    },
  ],
};
const options = quoteObc(
  input,
  [
    {
      Airline: "VN",
      Cabin: "Economy",
      IncludedKg: 23,
      ExcessPerKg: 12,
      Currency: "USD",
    },
  ],
  (key) =>
    ({
      TicketSafetyFactor: 1.1,
      Profit: 200,
      FlyerDailyCharge: 200,
      FirstMile: 50,
      LastMile: 50,
      TransitMinHours: 3,
      USImportTransitMinHours: 6,
    })[key],
);
assert.equal(options.length, 1);
assert.equal(options[0].number, "VN2");
assert.equal(options[0].excess, 84);
assert.equal(options[0].price, 1224);
assert.equal(
  quoteObc(
    { ...input, readyUtc: "2026-11-30T02:00:00Z" },
    [{ Airline: "VN", Cabin: "Economy", IncludedKg: 23, ExcessPerKg: 12, Currency: "USD" }],
    (key) => ({ TicketSafetyFactor: 1.1, Profit: 200, FlyerDailyCharge: 200, FirstMile: 50, LastMile: 50, TransitMinHours: 3, USImportTransitMinHours: 6 })[key],
  ).length,
  0,
);
assert.equal(
  quoteObc(
    { ...input, deadlineUtc: "2026-11-30T10:00:00Z" },
    [{ Airline: "VN", Cabin: "Economy", IncludedKg: 23, ExcessPerKg: 12, Currency: "USD" }],
    (key) => ({ TicketSafetyFactor: 1.1, Profit: 200, FlyerDailyCharge: 200, FirstMile: 50, LastMile: 50, TransitMinHours: 3, USImportTransitMinHours: 6 })[key],
  ).length,
  0,
);
assert.equal(
  matchingRules(
    { Product: "OBC", Origin: "SGN", Destination: "LAX", PackagesJson: "[{}]" },
    [
      {
        Active: "Yes",
        Trigger: "Win",
        Product: "OBC",
        Route: "*",
        MinPackages: 1,
      },
    ],
    "Win",
  ).length,
  1,
);
assert.equal(matchingRules(
  { Product: "OBC", Origin: "SGN", Destination: "LAX", PackagesJson: "[{}]" },
  [{ Active: "Yes", Trigger: " TỜ KHAI  LUỒNG ĐỎ ", Product: "OBC", Route: "*", MinPackages: 0 }],
  "tờ khai luồng đỏ",
).length, 1);
const laterRule = [
  {
    Active: "Yes",
    Trigger: "Win",
    Product: "AOG",
    Route: "SGN-HAN",
    MinPackages: 1,
    EffectiveAt: "2026-11-30T10:00:00Z",
  },
];
const shipment = {
  Product: "AOG",
  Origin: "SGN",
  Destination: "HAN",
  PackagesJson: "[{}]",
};
assert.equal(
  matchingRules(
    { ...shipment, CreatedAt: "2026-11-30T09:00:00Z" },
    laterRule,
    "Win",
  ).length,
  0,
);
assert.equal(
  matchingRules(
    { ...shipment, CreatedAt: "2026-11-30T11:00:00Z" },
    laterRule,
    "Win",
  ).length,
  1,
);
console.log("12 phép kiểm logic đạt");
