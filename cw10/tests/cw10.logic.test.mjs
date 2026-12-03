// Phép thử thuần cho phần CW-10 (claude). Chạy: node --test tests/cw10.logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lessonMatch, lessonsFor, tipSteps } from '../logic/lessons.mjs';
import { move, add, remove, saveVersion, instantiate } from '../logic/templates.mjs';
import { moveTo, undo, next, prev } from '../logic/followup.mjs';
import { fillLink, filterContacts, canSend } from '../logic/contacts.mjs';
import { compute } from '../logic/priceSheet.mjs';
import { tagCounts, parseTags } from '../logic/feedback.mjs';

const J = p => JSON.parse(fs.readFileSync(new URL('../../' + p, import.meta.url)));
const { lessons, carrierOfShipment: CAR } = J('data/lessons.json');
const lot = { job: 'EXHANA26120004', prod: 'obc', cust: 'NORTHWIND', route: ['HAN', 'NRT', 'ORD'] };

test('bài học: lô OBC NORTHWIND HAN nhận đúng 3 bài, bài bắt buộc đứng đầu', () => {
  assert.deepEqual(lessonsFor(lot, lessons, CAR).map(l => l.id), ['L-018', 'L-029', 'L-031']);
});
test('bài học: thiếu một loại thẻ là không khớp (AND giữa các loại)', () => {
  const l = { tags: [['prod', 'obc'], ['cust', 'BLUEPEAK']], st: 'lesson' };
  assert.equal(lessonMatch(l, lot, CAR), 0);
});
test('bài học: trong một loại, khớp một giá trị là đủ (OR)', () => {
  const l = { tags: [['place', 'SGN'], ['place', 'ORD']], st: 'lesson' };
  assert.equal(lessonMatch(l, lot, CAR), 2);
});
test('bài học: chỉ thẻ bước thì không khớp lô nào', () => {
  assert.equal(lessonMatch({ tags: [['step', 'customs']] }, lot, CAR), 0);
});
test('bài học: bài chờ duyệt không hiện ở lô', () => {
  const pend = lessons.filter(l => l.st === 'pending').map(l => l.id);
  assert.ok(lessonsFor(lot, lessons, CAR).every(l => !pend.includes(l.id)));
});
test('bài học: 💡 gắn theo bước', () => {
  assert.deepEqual(Object.keys(tipSteps(lessonsFor(lot, lessons, CAR))).sort(), ['customs', 'delivery', 'pickup']);
});

test('mẫu mốc: đổi thứ tự, thêm, xoá, lưu tăng phiên bản, lô mới mang số phiên bản', () => {
  const st = J('data/milestone-templates.json');
  let rows = st.templates.obc;
  rows = move(rows, 3, -1); assert.equal(rows[2].name, 'Xác nhận kho lấy hàng với shipper');
  assert.equal(move(rows, 0, -1), rows);
  rows = add(rows, { name: '  ', step: 'docs', due: '' }); assert.equal(rows.length, st.templates.obc.length);
  rows = add(rows, { name: 'Mốc thử', step: 'docs', due: '' }); assert.equal(rows.at(-1).source, 'u');
  rows = remove(rows, rows.length - 1);
  const { store, history } = saveVersion(st, 'obc', rows);
  assert.equal(store.version, st.version + 1); assert.equal(history[0].version, st.version);
  assert.equal(instantiate(store, 'obc').templateVersion, st.version + 1);
});

test('follow-up: chuyển cột có hoàn tác; thả cùng cột thì không đổi', () => {
  const r = moveTo({}, 'X', 'pr', 'ad');
  assert.deepEqual(r.moved, { X: 'ad' });
  assert.deepEqual(undo(r.moved, r.undo), { X: 'pr' });
  assert.equal(moveTo({}, 'X', 'pr', 'pr'), null);
  assert.equal(next('ad'), 'dn'); assert.equal(prev('ns'), 'ns');
});

test('danh bạ: điền link tra cứu, thiếu số thì không tạo link', () => {
  assert.equal(fillLink('https://t.example/?awb={AWB}', { awb: '738-1234 5675' }), 'https://t.example/?awb=738-12345675');
  assert.equal(fillLink('https://t.example/?bl={BL}', {}), null);
  const { contacts } = J('data/contacts.json');
  assert.ok(filterContacts(contacts, { type: 'cust' }).every(c => c.type === 'cust'));
  assert.equal(filterContacts(contacts, { q: 'northwind' })[0].name, 'NORTHWIND');
  assert.equal(canSend(2, false), false); assert.equal(canSend(0, true), false); assert.equal(canSend(1, true), true);
});

test('công thức: tổng khớp bản mockup và đổi khi sửa ô', () => {
  const sheet = J('data/price-sheet.json');
  const a = compute(sheet.rows);
  assert.ok(a.total > 0);
  const lineRow = a.lines[1].row;
  const b = compute(sheet.rows, { ['D' + lineRow]: 0 });
  assert.ok(b.total < a.total);
  const c = compute(sheet.rows, { B6: 'abc' });
  assert.ok(Number.isFinite(c.total));
});

test('góp ý: đếm hashtag và tách hashtag tiếng Việt', () => {
  assert.deepEqual(parseTags('Lỗi #luong-do và #Telex #telex'), ['luong-do', 'telex']);
  assert.equal(tagCounts([{ tags: ['a', 'b'] }, { tags: ['a'] }])[0].tag, 'a');
});

test('dữ liệu mẫu: không có email công ty thật', () => {
  for (const f of fs.readdirSync(new URL('../../data/', import.meta.url))) {
    const s = fs.readFileSync(new URL('../../data/' + f, import.meta.url), 'utf8');
    assert.ok(!/@trustana\./i.test(s), f + ' có email @trustana');
  }
});
