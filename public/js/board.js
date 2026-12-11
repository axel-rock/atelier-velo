// Main screen: the repairs in progress, grouped by state.
import * as api from "./api.js";
import { el, failure, loading } from "./dom.js";
import { plural } from "./dates.js";
import { STATES, daysInShop, daysLate, describeDaysInShop, describeLate } from "./repairs.js";

export async function showBoard(page) {
  page.root.replaceChildren(loading("Chargement des réparations…"));
  let repairs;
  try {
    repairs = await api.listRepairs();
  } catch {
    if (!page.isCurrent()) return;
    page.root.replaceChildren(
      failure("Les réparations n'ont pas pu être chargées.", () => showBoard(page)),
    );
    return;
  }
  if (!page.isCurrent()) return;

  const today = new Date();
  const inProgress = repairs.filter((repair) => STATES.some((state) => state.id === repair.state));
  const late = inProgress.filter((repair) => daysLate(repair, today) > 0);

  page.root.replaceChildren(
    el(
      "h1",
      { class: "headline" },
      `${plural(inProgress.length, "vélo", "vélos")} à l'atelier`,
      late.length > 0 && el("span", { class: "headline__late" }, `, dont ${late.length} en retard`),
    ),
    el(
      "div",
      { class: "board" },
      STATES.map((state) => column(state, inProgress.filter((repair) => repair.state === state.id), today)),
    ),
  );
}

function column(state, repairs, today) {
  // The most late first, then the ones that have been here the longest.
  const sorted = [...repairs].sort(
    (a, b) => daysLate(b, today) - daysLate(a, today) || daysInShop(b, today) - daysInShop(a, today),
  );
  return el(
    "section",
    { class: "column" },
    el(
      "header",
      { class: "column__head" },
      el("h2", { class: "column__title" }, state.label, el("span", { class: "column__count" }, String(repairs.length))),
      el("p", { class: "column__hint" }, state.hint),
    ),
    sorted.length === 0
      ? el("p", { class: "column__empty" }, "Aucun vélo ici.")
      : el("ul", { class: "cards" }, sorted.map((repair) => el("li", {}, card(repair, today)))),
  );
}

function card(repair, today) {
  const late = daysLate(repair, today);
  return el(
    "a",
    { class: late > 0 ? "card card--late" : "card", href: `#/reparation/${repair.id}` },
    el("p", { class: "card__client" }, repair.client.name),
    el("p", { class: "card__bike" }, repair.bike),
    el("p", { class: "card__problem" }, repair.problem),
    el(
      "p",
      { class: "card__meta" },
      el("span", {}, describeDaysInShop(repair, today)),
      late > 0 && el("span", { class: "card__late" }, describeLate(late)),
    ),
  );
}
