// Góp ý: gom hashtag lặp lại để gợi ý thành bài học/quy luật.
export function tagCounts(items) {
  const c = {};
  for (const it of items) for (const t of it.tags || []) c[t] = (c[t] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([tag, n]) => ({ tag, n }));
}
export const suggestRules = (items, min = 2) => tagCounts(items).filter(x => x.n >= min);
export const parseTags = text => [...new Set((text.match(/#([\p{L}\p{N}_-]+)/gu) || []).map(t => t.slice(1).toLowerCase()))];
