// The fake API. It stands for three systems the workshop does not own:
// the repair database, the parts supplier and the SMS provider.
import { buildWorld, day, supplierDate, toE164 } from "./data.mjs";
import { isDown, isLost, isOffTopic, draw, latency, sleep } from "./quirks.mjs";

const NEXT_STATE = { diagnostic: "attente_piece", attente_piece: "pret", pret: "rendu" };

let world = buildWorld();
let calls = new Map();

function reset() {
  world = buildWorld();
  calls = new Map();
}

function json(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** What the app receives for a repair. The list leaves the history out. */
function publicRepair(repair, withHistory) {
  const { greeting, partToOrder, history, ...visible } = repair;
  return withHistory ? { ...visible, history } : visible;
}

function proposedText(state, repair) {
  const order = repair.partOrder ? world.orders.get(repair.partOrder) : null;
  if (state === "diagnostic") {
    return `Bonjour ${repair.greeting}, nous avons bien pris en charge votre vélo. Le diagnostic est en cours : nous revenons vers vous dès que nous savons quelle réparation prévoir. L'Atelier Vélo`;
  }
  if (state === "attente_piece") {
    const part = order ? ` (${order.part[0].toLowerCase()}${order.part.slice(1)})` : "";
    const date = order ? ` Elle est attendue le ${order.expectedOn.slice(0, 5)}.` : "";
    return `Bonjour ${repair.greeting}, pour réparer votre vélo nous avons commandé une pièce${part}.${date} Nous vous prévenons dès que le vélo est prêt. L'Atelier Vélo`;
  }
  return `Bonjour ${repair.greeting}, bonne nouvelle : votre vélo est prêt. Vous pouvez venir le récupérer à l'atelier du mardi au samedi, de 9 h 30 à 18 h 30. L'Atelier Vélo`;
}

function advance(repair) {
  const now = new Date().toISOString();
  if (repair.state === "diagnostic") {
    const order = `CMD-${world.nextOrder}`;
    world.nextOrder += 7;
    world.orders.set(order, {
      order,
      part: repair.partToOrder.name,
      status: "en_commande",
      orderedOn: supplierDate(day()),
      expectedOn: supplierDate(day(repair.partToOrder.leadDays)),
      delayDays: 0,
      deliveredOn: null,
    });
    repair.partOrder = order;
    repair.history.push({ at: now, label: `Pièce commandée : ${repair.partToOrder.name}` });
  } else if (repair.state === "attente_piece") {
    const order = world.orders.get(repair.partOrder);
    order.status = "livree";
    order.deliveredOn = supplierDate(day());
    repair.history.push({ at: now, label: "Réparation terminée, vélo prêt à récupérer" });
  } else {
    repair.history.push({ at: now, label: "Vélo rendu au client" });
  }
  repair.state = NEXT_STATE[repair.state];
}

function sendSms(body, call) {
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const to = toE164(body.to);
  if (!to) return [400, { error: "Le champ « to » doit être un numéro de téléphone français." }];
  if (!text) return [400, { error: "Le champ « text » est vide." }];
  if (text.length > 480) return [400, { error: "Le message dépasse 480 caractères." }];

  let error = null;
  if (!/^\+33[67]/.test(to)) error = "Ligne fixe : ce numéro ne peut pas recevoir de SMS.";
  else if (isLost(call)) error = "L'opérateur du destinataire n'a pas accepté le message.";

  const message = {
    id: `sms_${String(world.messages.length + 1).padStart(4, "0")}`,
    to,
    text,
    reference: body.reference === undefined ? null : String(body.reference),
    sentAt: new Date().toISOString(),
    status: error ? "failed" : "delivered",
    error,
  };
  world.messages.push(message);
  console.log(`[SMS ${message.status}] ${message.to} : ${message.text}`);
  return [200, message];
}

function respond(method, pathname, body, call) {
  const route = `${method} ${pathname}`;
  if (route === "GET /api/repairs") {
    return [200, [...world.repairs.values()].map((repair) => publicRepair(repair, false))];
  }
  if (route === "GET /api/sms") return [200, world.messages];
  if (route === "POST /api/sms") return sendSms(body, call);

  const order = /^\/api\/parts\/([\w-]+)$/.exec(pathname);
  if (order && method === "GET") {
    const found = world.orders.get(order[1]);
    return found ? [200, found] : [404, { error: "Commande inconnue." }];
  }

  const match = /^\/api\/repairs\/(\d+)(\/advance|\/message)?$/.exec(pathname);
  if (!match) return [404, { error: "Cette adresse n'existe pas." }];
  const repair = world.repairs.get(Number(match[1]));
  if (!repair) return [404, { error: "Réparation inconnue." }];
  const action = `${method} ${match[2] ?? ""}`;

  if (action === "GET ") return [200, publicRepair(repair, true)];
  if (action === "POST /advance") {
    if (repair.state === "rendu") return [409, { error: "Ce vélo a déjà été rendu." }];
    advance(repair);
    return [200, publicRepair(repair, true)];
  }
  if (action === "GET /message") {
    if (repair.state === "rendu") return [409, { error: "Ce vélo a déjà été rendu." }];
    let state = repair.state;
    if (isOffTopic(call)) {
      const others = Object.keys(NEXT_STATE).filter((other) => other !== repair.state);
      state = others[Math.floor(draw(call, "autre") * others.length)];
    }
    return [200, { repairId: repair.id, state, text: proposedText(state, repair) }];
  }
  return [404, { error: "Cette adresse n'existe pas." }];
}

export async function handleApi(req, res, url) {
  // A new day starts from a fresh workshop, so the dates always make sense.
  if (world.builtOn !== day()) reset();

  const route = `${req.method} ${url.pathname}`;
  if (route === "POST /api/reset") {
    reset();
    json(res, 200, { ok: true });
    return;
  }

  const count = (calls.get(route) ?? 0) + 1;
  calls.set(route, count);
  const call = `${route} #${count}`;
  res.setHeader("X-Appel", call);

  // The systems behind the API work at once; it is the answer that takes its time.
  const body = req.method === "POST" ? await readBody(req) : {};
  let answer;
  if (isDown(call)) {
    answer = [503, { error: "Service momentanément indisponible. Rien n'a été fait, vous pouvez réessayer." }];
  } else if (body === null || typeof body !== "object") {
    answer = [400, { error: "Le corps de la requête doit être du JSON." }];
  } else {
    answer = respond(req.method, url.pathname, body, call);
  }
  const [status, payload] = structuredClone(answer);
  await sleep(latency(call));
  json(res, status, payload);
}
