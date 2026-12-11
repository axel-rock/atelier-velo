// Entry point: picks the screen from the address (#/, #/reparation/1038, #/journal).
import * as api from "./api.js";
import { showBoard } from "./board.js";
import { showDetail } from "./detail.js";
import { showJournal } from "./journal.js";
import { formatToday } from "./dates.js";

const main = document.querySelector("#main");

// Each navigation is a new visit. A screen asks `page.isCurrent()` before it
// draws an answer from the API, so a slow answer never lands on another screen.
let visit = 0;

function route() {
  const hash = location.hash || "#/";
  const current = ++visit;
  const page = { root: main, isCurrent: () => current === visit };

  const repair = /^#\/reparation\/(\d+)$/.exec(hash);
  const screen = repair ? "board" : hash === "#/journal" ? "journal" : "board";
  for (const link of document.querySelectorAll("[data-nav]")) {
    if (link.dataset.nav === screen) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }

  window.scrollTo(0, 0);
  if (repair) showDetail(page, Number(repair[1]));
  else if (screen === "journal") showJournal(page);
  else showBoard(page);
}

document.querySelector("#today").textContent = formatToday();

document.querySelector("#reset").addEventListener("click", async () => {
  if (!confirm("Remettre toutes les données de démonstration à zéro ?")) return;
  try {
    await api.reset();
  } catch {
    alert("La remise à zéro n'a pas fonctionné. Réessayez.");
    return;
  }
  if (location.hash && location.hash !== "#/") location.hash = "#/";
  else route();
});

window.addEventListener("hashchange", route);
route();
