// Small formatting helpers for the deal finder: money, discount, verdicts and
// the "checked" timestamp. Kept apart from the rendering so the templates stay
// readable and the numbers are computed in exactly one place.

export function usd(amount) {
  return "$" + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, "");
}

export function discountPercent(deal) {
  if (!deal.was || deal.was <= deal.price) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function savedAmount(deal) {
  return Math.max(0, deal.was - deal.price);
}

// Verdicts are honest labels for the discount, with a fixed meaning:
//   60% or more off  -> Great deal
//   40-59% off       -> Strong deal
//   25-39% off       -> Good deal
//   under 25% off    -> Modest deal
// The label never claims "lowest ever" — the evidence line on each deal says
// what the discount is measured against.
const VERDICT_ORDER = ["Great deal", "Strong deal", "Good deal", "Modest deal"];

export function verdictRank(verdict) {
  const at = VERDICT_ORDER.indexOf(verdict);
  return at === -1 ? VERDICT_ORDER.length : at;
}

export function verdictClass(verdict) {
  return "verdict-" + verdict.toLowerCase().replace(/[^a-z]+/g, "-");
}

export function checkedLabel(iso) {
  const when = new Date(iso);
  const date = when.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Jakarta",
  });
  return `${date} WIB`;
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}
