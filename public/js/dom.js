// A tiny helper to build DOM nodes without a framework.
// el("p", { class: "muted" }, "Bonjour") gives <p class="muted">Bonjour</p>.

export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else if (value === true) node.setAttribute(name, "");
    else if (value !== false && value !== null && value !== undefined) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

/** The line shown while a page waits for the API. */
export function loading(text) {
  return el("p", { class: "waiting" }, text);
}

/** What a page shows when the API did not answer, with a way to try again. */
export function failure(text, retry) {
  return el(
    "div",
    { class: "failure" },
    el("p", {}, text),
    retry && el("button", { class: "button", type: "button", onclick: retry }, "Réessayer"),
  );
}
