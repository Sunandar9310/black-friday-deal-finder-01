// The deal finder's wiring: the list at #/ and one page per deal at
// #/deal/<id>. The controls (search, category chips, store, discount, sort)
// filter and sort the same deal data in place — nothing is fetched, so the
// site works with no network at all. A list address can carry its filters,
// e.g. #/?cat=Games&min=50&sort=discount, so a filtered view is linkable.
//
// window.__shotReady is false while a view renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./deals.js";
import { listPage, dealPage, missingPage, CATEGORIES, DISCOUNT_STEPS, SORTS } from "./render.js";

const app = document.getElementById("app");
const countLine = document.getElementById("deal-count");

function readListAddress() {
  const state = { q: "", cat: "All", store: "All", min: 0, sort: "discount" };
  const query = location.hash.replace(/^#\/\?/, "");
  if (location.hash.startsWith("#/?") && query) {
    const params = new URLSearchParams(query);
    state.q = params.get("q") ?? "";
    const cat = params.get("cat") ?? "All";
    state.cat = cat === "All" || CATEGORIES.includes(cat) ? cat : "All";
    state.store = params.get("store") ?? "All";
    const min = Number(params.get("min") ?? 0);
    state.min = DISCOUNT_STEPS.some((s) => s.value === min) ? min : 0;
    const sort = params.get("sort") ?? "discount";
    state.sort = SORTS.some((s) => s.value === sort) ? sort : "discount";
  }
  return state;
}

function writeListAddress(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.cat !== "All") params.set("cat", state.cat);
  if (state.store !== "All") params.set("store", state.store);
  if (state.min) params.set("min", String(state.min));
  if (state.sort !== "discount") params.set("sort", state.sort);
  const suffix = params.toString();
  history.replaceState(null, "", suffix ? `#/?${suffix}` : "#/");
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?#]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Deal Beacon`;
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
  } else {
    const state = readListAddress();
    document.title = "Deal Beacon — Black Friday deals, checked today";
    app.innerHTML = listPage(deals, state);
    wireControls(state);
  }
  if (countLine) countLine.textContent = `${deals.length} verified deals · prices checked 28 Nov 2026`;
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function wireControls(state) {
  const search = document.getElementById("q");
  const store = document.getElementById("store");
  const min = document.getElementById("min");
  const sort = document.getElementById("sort");
  const chips = [...document.querySelectorAll(".chip")];

  // Typing re-renders the list without losing the search box or its focus.
  search.addEventListener("input", () => {
    state.q = search.value;
    refresh(state, search);
  });
  store.addEventListener("change", () => {
    state.store = store.value;
    refresh(state);
  });
  min.addEventListener("change", () => {
    state.min = Number(min.value);
    refresh(state);
  });
  sort.addEventListener("change", () => {
    state.sort = sort.value;
    refresh(state);
  });
  for (const chip of chips) {
    chip.addEventListener("click", () => {
      state.cat = chip.dataset.cat;
      refresh(state);
    });
  }
}

function refresh(state, keepFocus) {
  writeListAddress(state);
  const at = keepFocus ? keepFocus.selectionStart : null;
  app.innerHTML = listPage(deals, state);
  wireControls(state);
  if (keepFocus) {
    const next = document.getElementById("q");
    next.focus();
    next.setSelectionRange(at, at);
  }
}

window.addEventListener("hashchange", render);
render();
