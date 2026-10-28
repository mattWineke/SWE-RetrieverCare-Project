import type { CSSProperties } from "react";
export const COLORS = { dark: "#1e1e1e", gold: "#ffb81c" };
export const smallBtn: CSSProperties = {
  background: COLORS.dark,
  color: "#fff",
  border: "1px solid " + COLORS.dark,
  borderRadius: 10,
  padding: "11px 18px",
  fontWeight: 750,
  cursor: "pointer"
};