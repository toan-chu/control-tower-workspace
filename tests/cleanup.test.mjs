import assert from "node:assert/strict";
import { isTestTitle, isSampleTitle } from "../js/cleanup.js";

for (const title of ["TEST Cargo", "TEST MẪU Cargo"]) assert.equal(isTestTitle(title), true);
for (const title of ["Latest cargo", "Testco Ltd", "Test bench parts", "test Cargo", "Contest", "MẪU Giá", "TEST"]) assert.equal(isTestTitle(title), false);
assert.equal(isSampleTitle("MẪU Giá giả"), true);
assert.equal(isSampleTitle("TEST MẪU Giá giả"), false);
console.log("11 phép kiểm lọc dọn đạt");
