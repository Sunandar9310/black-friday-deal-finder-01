// HTML for the deal finder, built from the deal data. Every value that comes
// from the data is escaped before it reaches the page. The list is a grid of
// cards; a deal opens on its own page at #/deal/<id> with the full price
// breakdown, the verdict and its evidence, and the store and source links.

import { usd, discountPercent, savedAmount, checkedLabel, verdictClass, verdictRank, escapeHtml } from "./format.js";

export const CATEGORIES = ["Games", "Tech", "Laptops", "TV & Monitors", "Audio", "Smart home", "Home", "Kitchen", "Tools", "Auto", "Shoes", "Toys"];

export const DISCOUNT_STEPS = [
  { value: 0, label: "Any discount" },
  { value: 25, label: "25% off or more" },
  { value: 40, label: "40% off or more" },
  { value: 50, label: "50% off or more" },
  { value: 60, label: "60% off or more" },
];

export const SORTS = [
  { value: "discount", label: "Biggest discount" },
  { value: "verdict", label: "Best verdict" },
  { value: "price-low", label: "Lowest price" },
  { value: "price-high", label: "Highest price" },
  { value: "savings", label: "Most dollars saved" },
  { value: "store", label: "Store A–Z" },
];

export function storesOf(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function filterDeals(deals, state) {
  const query = state.q.trim().toLowerCase();
  return deals.filter((d) => {
    if (state.cat !== "All" && d.category !== state.cat) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (discountPercent(d) < state.min) return false;
    if (query && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(query)) return false;
    return true;
  });
}

export function sortDeals(deals, sort) {
  const rows = [...deals];
  if (sort === "discount") rows.sort((a, b) => discountPercent(b) - discountPercent(a) || a.price - b.price);
  else if (sort === "verdict") rows.sort((a, b) => verdictRank(a.verdict) - verdictRank(b.verdict) || discountPercent(b) - discountPercent(a));
  else if (sort === "price-low") rows.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") rows.sort((a, b) => b.price - a.price);
  else if (sort === "savings") rows.sort((a, b) => savedAmount(b) - savedAmount(a));
  else if (sort === "store") rows.sort((a, b) => a.store.localeCompare(b.store) || a.title.localeCompare(b.title));
  return rows;
}

function dealCard(d) {
  const off = discountPercent(d);
  return `<article class="card">
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escapeHtml(d.title)}</a></h3>
  <p class="meta">${escapeHtml(d.store)} · ${escapeHtml(d.category)}</p>
  <p class="prices"><span class="sale">${usd(d.price)}</span> <s>${usd(d.was)}</s> <span class="off">−${off}%</span></p>
  <p class="save">You save ${usd(savedAmount(d))}</p>
  <p><span class="verdict ${verdictClass(d.verdict)}">${escapeHtml(d.verdict)}</span></p>
  <p class="checked">Checked ${checkedLabel(d.checked)} · ${escapeHtml(d.source)}</p>
  <p class="actions"><a class="btn" href="${escapeHtml(d.url)}" target="_blank" rel="noopener">Buy at ${escapeHtml(d.store)} ↗</a></p>
</article>`;
}

function controls(state, deals) {
  const stores = storesOf(deals);
  const chips = ["All", ...CATEGORIES].map(
    (c) => `<button type="button" class="chip${state.cat === c ? " on" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`,
  ).join("");
  const storeOptions = ["All", ...stores].map(
    (s) => `<option value="${escapeHtml(s)}"${state.store === s ? " selected" : ""}>${escapeHtml(s)}</option>`,
  ).join("");
  const discountOptions = DISCOUNT_STEPS.map(
    (s) => `<option value="${s.value}"${state.min === s.value ? " selected" : ""}>${escapeHtml(s.label)}</option>`,
  ).join("");
  const sortOptions = SORTS.map(
    (s) => `<option value="${s.value}"${state.sort === s.value ? " selected" : ""}>${escapeHtml(s.label)}</option>`,
  ).join("");
  return `<section class="controls" aria-label="Find deals">
  <label class="search">Search <input id="q" type="search" placeholder="Product, store or category…" value="${escapeHtml(state.q)}"></label>
  <div class="chips" role="group" aria-label="Category">${chips}</div>
  <div class="selects">
    <label>Store <select id="store">${storeOptions}</select></label>
    <label>Discount <select id="min">${discountOptions}</select></label>
    <label>Sort by <select id="sort">${sortOptions}</select></label>
  </div>
</section>`;
}

export function listPage(deals, state) {
  const shown = sortDeals(filterDeals(deals, state), state.sort);
  const cards = shown.map(dealCard).join("\n");
  const count =
    shown.length === deals.length
      ? `${deals.length} verified deals`
      : `${shown.length} of ${deals.length} deals`;
  return `<h1>Black Friday deals, checked today</h1>
<p class="lede">Every price below was read on 28 November 2026 — Steam games from the Steam store itself, the rest from a Slickdeals listing that names the store. No price was guessed.</p>
${controls(state, deals)}
<p class="count" aria-live="polite">${count}</p>
${shown.length === 0 ? '<p class="empty">No deal matches. Loosen the filters or clear the search.</p>' : `<div class="grid">${cards}</div>`}`;
}

export function dealPage(deal, deals) {
  const off = discountPercent(deal);
  const same = deals
    .filter((d) => d.category === deal.category && d.id !== deal.id)
    .sort((a, b) => discountPercent(b) - discountPercent(a))
    .slice(0, 4);
  const more = same
    .map(
      (d) => `<li><a href="#/deal/${encodeURIComponent(d.id)}">${escapeHtml(d.title)}</a> — ${usd(d.price)} <s>${usd(d.was)}</s> (−${discountPercent(d)}%) at ${escapeHtml(d.store)}</li>`,
    )
    .join("");
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<h1>${escapeHtml(deal.title)}</h1>
<p class="meta">${escapeHtml(deal.store)} · ${escapeHtml(deal.category)}</p>
<p class="prices big"><span class="sale">${usd(deal.price)}</span> <s>${usd(deal.was)}</s> <span class="off">−${off}%</span></p>
<p class="save big">You save ${usd(savedAmount(deal))} off the regular price.</p>
<p><span class="verdict ${verdictClass(deal.verdict)}">${escapeHtml(deal.verdict)}</span></p>
<p class="evidence">${escapeHtml(deal.evidence)}</p>
<dl class="facts">
  <dt>Store</dt><dd>${escapeHtml(deal.store)}</dd>
  <dt>Sale price</dt><dd>${usd(deal.price)}</dd>
  <dt>Usual price</dt><dd>${usd(deal.was)}</dd>
  <dt>Discount</dt><dd>${off}% off — you save ${usd(savedAmount(deal))}</dd>
  <dt>Price checked</dt><dd>${checkedLabel(deal.checked)}</dd>
  <dt>Price read in</dt><dd><a href="${escapeHtml(deal.sourceUrl)}" target="_blank" rel="noopener">${escapeHtml(deal.source)}</a></dd>
</dl>
<p class="actions"><a class="btn primary" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">Buy at ${escapeHtml(deal.store)} ↗</a>
<a class="btn" href="${escapeHtml(deal.sourceUrl)}" target="_blank" rel="noopener">See the ${escapeHtml(deal.source)} listing</a></p>
${more ? `<h2>More in ${escapeHtml(deal.category)}</h2><ul class="more">${more}</ul>` : ""}`;
}

export function missingPage() {
  return `<h1>Deal not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
