// Follow-up: chuyển trạng thái lô giữa các cột, có Hoàn tác.
export const FLOW = ['ns', 'pr', 'ad', 'dn'];
export const DROP_COLUMNS = ['ns', 'pr', 'ad']; // cột "Báo giá chờ khách" không nhận thẻ lô
export const next = st => FLOW[Math.min(FLOW.indexOf(st) + 1, FLOW.length - 1)];
export const prev = st => FLOW[Math.max(FLOW.indexOf(st) - 1, 0)];

// moved: {job: status}; trả về {moved, undo:{job, from}} hoặc null nếu không đổi.
export function moveTo(moved, job, from, to) {
  if (!FLOW.includes(to) || from === to) return null;
  return { moved: { ...moved, [job]: to }, undo: { job, from } };
}
export const undo = (moved, u) => (u ? { ...moved, [u.job]: u.from } : moved);
export const UNDO_MS = 6000;
