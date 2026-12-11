// What makes the fake API behave like a real one: slow at times, sometimes down.
// Nothing here is truly random. Every decision is drawn from the seed and from
// the call it concerns, so the n-th call to a given URL always behaves the same.

const SEED = 6000;

// FNV-1a, then a final mix so that close inputs give unrelated outputs.
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

/** A number in [0, 1) that only depends on the seed and on the given words. */
export function draw(...words) {
  return hash([SEED, ...words].join("|")) / 4294967296;
}

/** How long a call takes, in milliseconds. About one call in six is slow. */
export function latency(call) {
  const share = draw(call, "duree");
  if (draw(call, "lenteur") < 1 / 6) return Math.round(3000 + share * 3000);
  return Math.round(120 + share * 400);
}

/** About one call in twelve fails before doing anything. */
export function isDown(call) {
  return draw(call, "panne") < 1 / 12;
}

/** About one proposed message in five is written for another state. */
export function isOffTopic(call) {
  return draw(call, "modele") < 1 / 5;
}

/** About one text message in seven is accepted but never reaches the phone. */
export function isLost(call) {
  return draw(call, "operateur") < 1 / 7;
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
