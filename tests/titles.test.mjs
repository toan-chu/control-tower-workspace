import assert from "node:assert/strict";
import { commentTitle, presetTitle } from "../js/titles.js";
import { isTestTitle } from "../js/cleanup.js";

assert.equal(commentTitle("OBC-2612-001", "test"), "TEST OBC-2612-001 bình luận");
assert.equal(commentTitle("OBC-2612-001", "live"), "OBC-2612-001 bình luận");
assert.equal(presetTitle("OBC chuẩn", 2, "test"), "TEST OBC chuẩn v2");
assert.equal(presetTitle("OBC chuẩn", 2, "live"), "Preset OBC chuẩn v2");
assert.equal(presetTitle("TEST giá đặc biệt", 1, "live"), "Preset TEST giá đặc biệt v1");
assert.equal(isTestTitle(commentTitle("OBC-2612-001", "live")), false);
assert.equal(isTestTitle(presetTitle("TEST giá đặc biệt", 1, "live")), false);
console.log("7 phép kiểm Title TEST/THẬT đạt");
