import assert from "node:assert/strict";
import { parsePackageTable, parseFlightTable } from "../js/paste.js";

const packages = parsePackageTable("Kg\tDài\tRộng\tCao\r\n12,5\t40\t30\t20\r\n3\t20\t15\t10");
assert.equal(packages.length, 2);
assert.equal(packages[0].kg, "12.5");
assert.equal(packages[1].height, "10");
for (const ambiguous of ["1,200", "1.200", "12,500"])
  assert.throws(() => parsePackageTable(`${ambiguous}\t40\t30\t20`), /phân cách hàng nghìn/);
assert.throws(
  () => parsePackageTable("Kg\tDài\tRộng\tCao\n5\t40\t30\t20\n0\t10\t10\t10"),
  /Dòng 3: Kg phải lớn hơn 0/,
);
assert.throws(() => parsePackageTable("5,40,30,20"), /Tab/);

const flights = parseFlightTable(
  "Hãng\tSố hiệu\tHạng vé\tBay địa phương\tĐến địa phương\tTransit giờ\tVé USD\tSelf-transfer\n" +
    "vn\tVN123\tPhổ thông\t30/11/2026 09:00\t2026-11-30 16:00\t0\t850,5\tKhông\n" +
    "VN\tVN456\tBusiness\t2026-12-01 08:00\t2026-12-01 15:00\t3,5\t1200\tCó",
);
assert.equal(flights.length, 2);
assert.equal(flights[0].departure, "2026-11-30T09:00");
assert.equal(flights[0].ticket, "850.5");
assert.equal(flights[1].selfTransfer, true);
assert.throws(
  () => parseFlightTable("VN\tVN1\tEconomy\t31/11/2026 09:00\t2026-12-01 10:00\t0\t800"),
  /Dòng 1: giờ bay không phải ngày giờ hợp lệ/,
);
assert.throws(
  () => parseFlightTable("VN\tVN1\tFirst\t2026-11-30 09:00\t2026-11-30 16:00\t0\t800"),
  /Dòng 1: hạng vé/,
);
assert.throws(
  () => parsePackageTable(Array.from({ length: 101 }, () => "1\t1\t1\t1").join("\n")),
  /tối đa 100 dòng/,
);
console.log("13 phép kiểm dán bảng đạt");
