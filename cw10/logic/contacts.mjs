// Danh bạ: lọc và điền link tra cứu của hãng vận chuyển.
const PH = { AWB: 'awb', BL: 'bl', CONT: 'cont', PLATE: 'plate' };

// fillLink('https://x/track?awb={AWB}', {awb:'738-1234 5675'}) → link đã điền; thiếu giá trị thì trả null.
export function fillLink(template, ids) {
  let missing = false;
  const out = template.replace(/\{(AWB|BL|CONT|PLATE)\}/g, (_, k) => {
    const v = ids[PH[k]];
    if (!v) { missing = true; return ''; }
    return encodeURIComponent(String(v).replace(/\s+/g, ''));
  });
  return missing ? null : out;
}

export function filterContacts(list, { type = 'all', q = '', visaOnly = false } = {}) {
  const s = q.trim().toLowerCase();
  return list.filter(c =>
    (type === 'all' || c.type === type) &&
    (!visaOnly || c.visa === true) &&
    (!s || [c.name, c.sub, c.email, ...(c.fields || []).map(f => f.v)].join(' ').toLowerCase().includes(s)));
}

// Gửi file cho khách chỉ được bật khi đã tick xác nhận và chọn ít nhất 1 file.
export const canSend = (picked, confirmed) => confirmed && picked > 0;
