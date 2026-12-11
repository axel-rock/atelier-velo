// What the workshop knows about a repair, whatever the screen.
import { daysBetween, parseDate, plural } from "./dates.js";

export const STATES = [
  { id: "diagnostic", label: "Diagnostic", hint: "On cherche la panne" },
  { id: "attente_piece", label: "Attente pièce", hint: "La pièce est commandée" },
  { id: "pret", label: "Prêt à récupérer", hint: "Le client peut passer" },
];

/** The label of the button that moves a repair forward. */
export function nextStepLabel(state) {
  const index = STATES.findIndex((step) => step.id === state);
  const next = STATES[index + 1];
  return next ? `Passer à « ${next.label} »` : "Vélo rendu au client";
}

export function daysInShop(repair, today = new Date()) {
  return daysBetween(parseDate(repair.receivedAt), today);
}

export function describeDaysInShop(repair, today = new Date()) {
  const days = daysInShop(repair, today);
  return days === 0 ? "Arrivé aujourd'hui" : `${plural(days, "jour", "jours")} à l'atelier`;
}

/** Days past the date promised to the client. A bike that is ready is never late. */
export function daysLate(repair, today = new Date()) {
  if (repair.state !== "diagnostic" && repair.state !== "attente_piece") return 0;
  return Math.max(0, daysBetween(parseDate(repair.promisedOn), today));
}

export function describeLate(days) {
  return `En retard de ${plural(days, "jour", "jours")}`;
}

/** "+33 6 39 98 41 07" or "0639984107" are shown as "06 39 98 41 07". */
export function formatPhone(phone) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("33")) digits = `0${digits.slice(2)}`;
  return digits.replace(/(\d{2})(?=\d)/g, "$1 ");
}
