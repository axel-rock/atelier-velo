// A repair: where it stands, its history, the part it waits for,
// and the message to send to the client.
import * as api from "./api.js";
import { el, failure, loading } from "./dom.js";
import { daysBetween, formatDay, formatDayTime, formatTime, parseDate, plural } from "./dates.js";
import { STATES, daysLate, describeDaysInShop, describeLate, formatPhone, nextStepLabel } from "./repairs.js";

export async function showDetail(page, id) {
  page.root.replaceChildren(loading("Chargement de la réparation…"));
  try {
    const repair = await api.getRepair(id);
    if (!page.isCurrent()) return;
    const view = buildView(page);
    fill(page, view, repair);
    page.root.replaceChildren(view.root);
  } catch (error) {
    if (!page.isCurrent()) return;
    if (error.status === 404) {
      page.root.replaceChildren(failure("Cette réparation n'existe pas."));
    } else {
      page.root.replaceChildren(
        failure("Cette réparation n'a pas pu être chargée.", () => showDetail(page, id)),
      );
    }
  }
}

/** Builds the screen once. `fill` then puts a repair in it, on arrival and after each change of state. */
function buildView(page) {
  const view = { repair: null, sending: false, requests: {} };

  view.title = el("h1", { class: "headline" });
  view.bike = el("p", { class: "lede" });
  view.steps = el("ol", { class: "steps" });
  view.facts = el("p", { class: "facts" });
  view.advance = el("button", { class: "button", type: "button", onclick: () => advance(page, view) });
  view.advanceNote = el("p", { class: "note", role: "alert" });
  view.problem = el("p", { class: "prose" });
  view.partBody = el("div", {});
  view.part = el("section", { class: "block" }, el("h2", {}, "Pièce commandée"), view.partBody);
  view.history = el("ol", { class: "history" });

  view.recipient = el("p", { class: "muted" });
  view.text = el("textarea", {
    class: "message__text",
    rows: "8",
    maxlength: "480",
    "aria-label": "Message au client",
    oninput: () => updateSendButton(view),
  });
  view.messageNote = el("p", { class: "note", role: "status" });
  view.send = el(
    "button",
    { class: "button button--primary", type: "button", onclick: () => send(view) },
    "Prévenir le client",
  );

  view.message = el(
    "section",
    { class: "message" },
    el("h2", {}, "Message au client"),
    view.recipient,
    view.text,
    view.messageNote,
    view.send,
  );

  view.root = el(
    "article",
    { class: "detail" },
    el("a", { class: "back", href: "#/" }, "← Toutes les réparations"),
    el(
      "header",
      { class: "detail__head" },
      view.title,
      view.bike,
      view.steps,
      view.facts,
      view.advance,
      view.advanceNote,
    ),
    el(
      "div",
      { class: "detail__body" },
      el(
        "div",
        { class: "detail__main" },
        el("section", { class: "block" }, el("h2", {}, "Ce qui ne va pas"), view.problem),
        view.part,
        el("section", { class: "block" }, el("h2", {}, "Historique"), view.history),
      ),
      view.message,
    ),
  );
  return view;
}

function fill(page, view, repair) {
  const today = new Date();
  const late = daysLate(repair, today);
  const closed = repair.state === "rendu";
  view.repair = repair;

  view.title.textContent = repair.client.name;
  view.bike.textContent = repair.bike;
  view.problem.textContent = repair.problem;
  view.recipient.textContent = `Par SMS au ${formatPhone(repair.client.phone)}`;

  view.steps.replaceChildren(
    ...STATES.map((state) =>
      el("li", state.id === repair.state ? { class: "steps__current", "aria-current": "step" } : {}, state.label),
    ),
  );
  view.facts.replaceChildren(
    ...(closed
      ? [el("span", {}, "Vélo rendu au client")]
      : [
          el("span", {}, describeDaysInShop(repair, today)),
          el("span", {}, `Promis pour le ${formatDay(parseDate(repair.promisedOn))}`),
          late > 0 && el("span", { class: "facts__late" }, describeLate(late)),
        ].filter(Boolean)),
  );
  if (!closed) view.advance.textContent = nextStepLabel(repair.state);
  view.advance.disabled = false;
  view.advance.hidden = closed;
  view.message.hidden = closed;
  setNote(view.advanceNote, "info", "");

  view.history.replaceChildren(
    ...repair.history.map((event) =>
      el(
        "li",
        {},
        el("span", { class: "history__date" }, formatDayTime(parseDate(event.at))),
        el("span", { class: "history__label" }, event.label),
      ),
    ),
  );

  view.part.hidden = !repair.partOrder;
  if (repair.partOrder) loadPart(page, view, repair);
  if (!closed) loadProposal(page, view, repair);
}

/**
 * The part and the proposal are asked again each time the repair changes state.
 * Starting a request cancels the one it replaces, so only the latest answer is drawn.
 */
function startRequest(view, name) {
  view.requests[name]?.abort();
  view.requests[name] = new AbortController();
  return view.requests[name].signal;
}

async function loadPart(page, view, repair) {
  const signal = startRequest(view, "part");
  view.partBody.replaceChildren(el("p", { class: "muted" }, "Interrogation du fournisseur…"));
  try {
    const order = await api.getPart(repair.partOrder, signal);
    if (!page.isCurrent()) return;
    view.partBody.replaceChildren(...describeOrder(order));
  } catch (error) {
    if (error.name === "AbortError" || !page.isCurrent()) return;
    view.partBody.replaceChildren(
      el(
        "p",
        { class: "muted" },
        "Le fournisseur ne répond pas. ",
        el("button", { class: "link", type: "button", onclick: () => loadPart(page, view, repair) }, "Réessayer"),
      ),
    );
  }
}

function describeOrder(order) {
  const lines = [el("p", { class: "part__name" }, order.part)];
  if (order.status === "livree") {
    lines.push(el("p", {}, `Livrée le ${formatDay(parseDate(order.deliveredOn))}.`));
  } else {
    const expected = parseDate(order.expectedOn);
    const wait = daysBetween(new Date(), expected);
    if (wait > 0) {
      lines.push(el("p", {}, `Attendue le ${formatDay(expected)}, dans ${plural(wait, "jour", "jours")}.`));
    } else if (wait === 0) {
      lines.push(el("p", {}, "Attendue aujourd'hui."));
    } else {
      lines.push(
        el(
          "p",
          { class: "part__overdue" },
          `Attendue le ${formatDay(expected)}, toujours pas arrivée (${plural(-wait, "jour", "jours")} de dépassement).`,
        ),
      );
    }
    if (order.delayDays > 0) {
      lines.push(el("p", {}, `Le fournisseur annonce ${plural(order.delayDays, "jour", "jours")} de retard.`));
    }
  }
  lines.push(
    el("p", { class: "muted" }, `Commande ${order.order} passée le ${formatDay(parseDate(order.orderedOn))}.`),
  );
  return lines;
}

/** Asks for a message that fits the repair's state and puts it in the text box. */
async function loadProposal(page, view, repair) {
  const signal = startRequest(view, "proposal");
  view.text.value = "";
  view.text.disabled = true;
  view.text.placeholder = "Rédaction de la proposition…";
  setNote(view.messageNote, "info", "");
  updateSendButton(view);

  const again = el(
    "button",
    { class: "link", type: "button", onclick: () => loadProposal(page, view, repair) },
    "Demander une autre proposition",
  );
  try {
    const proposal = await api.getProposal(repair.id, signal);
    if (!page.isCurrent()) return;
    // The service sometimes answers with a message written for another state.
    if (proposal.state === repair.state) {
      view.text.value = proposal.text;
    } else {
      setNote(view.messageNote, "info", "La proposition reçue ne correspondait pas à l'état de la réparation. ", again);
    }
  } catch (error) {
    if (error.name === "AbortError" || !page.isCurrent()) return;
    setNote(view.messageNote, "info", "Pas de proposition pour le moment, vous pouvez écrire le message vous-même. ", again);
  }
  view.text.disabled = false;
  view.text.placeholder = "Votre message au client";
  updateSendButton(view);
}

async function advance(page, view) {
  view.advance.disabled = true;
  setNote(view.advanceNote, "info", "");
  try {
    const updated = await api.advanceRepair(view.repair.id);
    if (!page.isCurrent()) return;
    if (updated.state === "rendu") {
      location.hash = "#/";
      return;
    }
    fill(page, view, updated);
  } catch {
    if (!page.isCurrent()) return;
    setNote(view.advanceNote, "error", "Le changement d'état n'a pas été enregistré. Réessayez.");
    view.advance.disabled = false;
  }
}

async function send(view) {
  const repair = view.repair;
  view.sending = true;
  updateSendButton(view);
  setNote(view.messageNote, "info", "Envoi en cours…");
  try {
    const sms = await api.sendSms({
      to: repair.client.phone,
      text: view.text.value.trim(),
      reference: String(repair.id),
    });
    // The provider answers 200 even when the message did not go out: only the status tells.
    if (sms.status === "delivered") {
      const when = formatTime(parseDate(sms.sentAt));
      setNote(view.messageNote, "info", `Message envoyé au ${formatPhone(sms.to)} à ${when}.`);
    } else {
      setNote(view.messageNote, "error", `Le message n'est pas parti. ${sms.error ?? ""}`);
    }
  } catch (error) {
    if (error.status === 400) {
      setNote(view.messageNote, "error", `Le message n'est pas parti. ${error.message}`);
    } else {
      setNote(view.messageNote, "error", "Le service SMS n'a pas répondu, le message n'est pas parti. Réessayez.");
    }
  }
  view.sending = false;
  updateSendButton(view);
}

function updateSendButton(view) {
  view.send.disabled = view.sending || view.text.disabled || view.text.value.trim() === "";
}

/** Writes a line under a control. `tone` is "info" or "error". */
function setNote(note, tone, ...content) {
  note.classList.toggle("note--error", tone === "error");
  note.replaceChildren(...content);
}
