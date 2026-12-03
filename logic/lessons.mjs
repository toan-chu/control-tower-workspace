// Ghép bài học (case) với lô. Hàm thuần, không đụng giao diện hay lưu trữ.
// Luật: lô phải khớp MỌI loại thẻ đã chọn (trừ "step"); trong một loại, khớp một giá trị là đủ.
// Thẻ "step" không dùng để khớp lô, chỉ để đặt 💡 cạnh mốc của bước đó.

export function lotKeys(shipment, carrierOf = {}) {
  return {
    prod: [shipment.prod],
    cust: [shipment.cust],
    carrier: [carrierOf[shipment.job] || ''],
    place: shipment.route || [],
  };
}

export function lessonMatch(lesson, shipment, carrierOf = {}) {
  const keys = lotKeys(shipment, carrierOf);
  const types = [...new Set(lesson.tags.map(t => t[0]).filter(t => t !== 'step'))];
  if (!types.length) return 0;
  for (const ty of types) {
    const vals = lesson.tags.filter(t => t[0] === ty).map(t => t[1]);
    if (!vals.some(v => (keys[ty] || []).includes(v))) return 0;
  }
  return lesson.tags.filter(t => t[0] !== 'step').length;
}

// Bài học hiện ở lô: chỉ bài đã duyệt (lesson | ms), tối đa `max`, "must" trước, khớp nhiều thẻ hơn trước.
export function lessonsFor(shipment, lessons, carrierOf = {}, max = 3) {
  return lessons
    .filter(l => l.st === 'lesson' || l.st === 'ms')
    .map(l => ({ l, sc: lessonMatch(l, shipment, carrierOf) }))
    .filter(x => x.sc > 0)
    .sort((a, b) => (b.l.sev === 'must') - (a.l.sev === 'must') || b.sc - a.sc)
    .slice(0, max)
    .map(x => x.l);
}

// Mốc nào của lô nên có 💡: mốc đầu tiên thuộc bước mà một bài học đang áp có thẻ step đó.
export function tipSteps(lessonsOfLot) {
  const out = {};
  for (const l of lessonsOfLot) for (const t of l.tags) if (t[0] === 'step') (out[t[1]] ||= []).push(l.id);
  return out;
}
