// Journal: every text message that left the workshop, newest first.
import * as api from "./api.js";
import { el, failure, loading } from "./dom.js";
import { formatDayTime, parseDate, plural } from "./dates.js";
import { formatPhone } from "./repairs.js";

export async function showJournal(page) {
  page.root.replaceChildren(loading("Chargement du journal…"));
  let messages;
  let repairs;
  try {
    [messages, repairs] = await Promise.all([api.listMessages(), api.listRepairs()]);
  } catch {
    if (!page.isCurrent()) return;
    page.root.replaceChildren(failure("Le journal n'a pas pu être chargé.", () => showJournal(page)));
    return;
  }
  if (!page.isCurrent()) return;

  const clients = new Map(repairs.map((repair) => [String(repair.id), repair.client.name]));
  const newestFirst = [...messages].sort((a, b) => parseDate(b.sentAt) - parseDate(a.sentAt));
  const failed = messages.filter((message) => message.status !== "delivered").length;

  page.root.replaceChildren(
    el("h1", { class: "headline" }, "Journal des messages"),
    el(
      "p",
      { class: "lede" },
      `${plural(messages.length, "message envoyé", "messages envoyés")} aux clients`,
      failed > 0 ? `, dont ${failed} non remis.` : ".",
    ),
    messages.length === 0
      ? el("p", { class: "muted" }, "Aucun message pour le moment.")
      : el("ol", { class: "journal" }, newestFirst.map((message) => entry(message, clients))),
  );
}

function entry(message, clients) {
  const delivered = message.status === "delivered";
  return el(
    "li",
    { class: "entry" },
    el(
      "div",
      { class: "entry__who" },
      el("p", { class: "entry__client" }, clients.get(message.reference) ?? "Client inconnu"),
      el("p", { class: "entry__phone" }, formatPhone(message.to)),
      el("p", { class: "entry__date" }, formatDayTime(parseDate(message.sentAt))),
    ),
    el(
      "div",
      { class: "entry__body" },
      el("p", { class: "entry__text" }, message.text),
      el(
        "p",
        { class: delivered ? "entry__status" : "entry__status entry__status--failed" },
        delivered ? "Remis" : `Non remis. ${message.error ?? ""}`,
      ),
    ),
  );
}
