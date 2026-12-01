export const commentTitle = (code, environment) =>
  `${environment === "test" ? "TEST " : ""}${code} bình luận`;

export const presetTitle = (name, version, environment) =>
  `${environment === "test" ? "TEST " : "Preset "}${name} v${version}`;
