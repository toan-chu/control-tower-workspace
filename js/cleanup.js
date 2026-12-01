export const isTestTitle = (title) => /^TEST /.test(String(title || ""));
export const isSampleTitle = (title) => /^MẪU(?:\s|$)/i.test(String(title || ""));
