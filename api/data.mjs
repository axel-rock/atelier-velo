// The demonstration data. Every date is written as a number of days from today
// (in Nantes time), so the workshop always looks like a normal week in progress.

/** Today in Nantes as "YYYY-MM-DD", moved by a number of days. */
export function day(offset = 0) {
  const paris = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const [year, month, date] = paris.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + offset)).toISOString().slice(0, 10);
}

/** ISO 8601 timestamp, as the repair database and the SMS provider write them. */
function timestamp(daysAgo, time) {
  return `${day(-daysAgo)}T${time}:00Z`;
}

/** DD/MM/YYYY, as the parts supplier writes its dates. */
export function supplierDate(isoDay) {
  const [year, month, date] = isoDay.split("-");
  return `${date}/${month}/${year}`;
}

// received, promised, ordered... are days: "received: 12" is twelve days ago,
// "promised: -2" is two days ago, "promised: 3" is in three days.
const REPAIRS = [
  {
    id: 1053, name: "Hugo Perrin", greeting: "Monsieur Perrin", phone: "0639982266",
    bike: "VTT électrique tout-suspendu noir",
    problem: "Claquement dans le pédalier dès que l'assistance est au maximum.",
    state: "diagnostic", received: 1, time: "09:05", promised: 6,
    partToOrder: { name: "Roue libre de moteur central", leadDays: 5 },
  },
  {
    id: 1052, name: "Inès Benali", greeting: "Madame Benali", phone: "06 39 98 41 07",
    bike: "VAE de ville bleu canard, moteur roue arrière",
    problem: "L'assistance se coupe après quelques minutes, surtout en montée. L'écran affiche une erreur puis s'éteint.",
    state: "diagnostic", received: 1, time: "14:40", promised: 4,
    partToOrder: { name: "Contrôleur moteur 36 V", leadDays: 6 },
  },
  {
    id: 1051, name: "Mamadou Diallo", greeting: "Monsieur Diallo", phone: "06 39 98 18 64",
    bike: "Vélo cargo longtail orange",
    problem: "Plus aucune assistance depuis une chute sur le côté droit. Le capteur de pédalage semble arraché.",
    state: "diagnostic", received: 2, time: "10:20", promised: 3,
    partToOrder: { name: "Capteur de pédalage", leadDays: 4 },
  },
  {
    id: 1050, name: "Léa Moreau", greeting: "Madame Moreau", phone: "06 39 98 60 33",
    bike: "VAE trekking bordeaux",
    problem: "Affichage qui clignote et autonomie annoncée de 5 km alors que la batterie est pleine.",
    state: "diagnostic", received: 2, time: "15:15", promised: 5,
    partToOrder: { name: "Carte de gestion de batterie", leadDays: 8 },
  },
  {
    id: 1049, name: "Nolwenn Le Bihan", greeting: "Madame Le Bihan", phone: "+33 6 39 98 73 15",
    bike: "Vélo cargo biporteur vert, moteur central",
    problem:
      "Depuis une mise à jour faite chez un autre réparateur au printemps, l'assistance décroche dès que le vélo est chargé (deux enfants et les courses, environ 70 kg dans la caisse). Le moteur repart après un arrêt complet de trente secondes, puis recoupe à la première côte. La cliente a déjà fait remplacer la batterie sans résultat. Elle signale aussi un grincement dans la direction quand elle braque à fond vers la gauche, et un frein de stationnement qui ne tient plus dans les pentes.",
    state: "diagnostic", received: 3, time: "08:50", promised: 2,
    partToOrder: { name: "Faisceau moteur renforcé", leadDays: 7 },
  },
  {
    id: 1044, name: "Karim Haddad", greeting: "Monsieur Haddad", phone: "06.39.98.52.90",
    bike: "Vélo pliant électrique 20 pouces",
    problem: "La batterie ne charge plus : le chargeur reste au vert même batterie vide.",
    state: "diagnostic", received: 6, time: "11:10", promised: -1,
    partToOrder: { name: "Connecteur de charge", leadDays: 3 },
  },
  {
    id: 1041, name: "Sophie Tessier", greeting: "Madame Tessier", phone: null,
    bike: "VAE de ville gris, cadre bas",
    problem: "Frein avant spongieux, le levier vient toucher le guidon. Passe à l'atelier le samedi, ne veut pas être appelée.",
    state: "diagnostic", received: 8, time: "09:30", promised: -3,
    partToOrder: { name: "Étrier de frein hydraulique avant", leadDays: 4 },
  },
  {
    id: 1047, name: "Anh Nguyen", greeting: "Monsieur Nguyen", phone: "06 39 98 34 58",
    bike: "VAE de route gris anthracite",
    problem: "Capteur de couple défaillant : l'assistance arrive par à-coups.",
    state: "attente_piece", received: 4, time: "10:05", promised: 6, diagnosis: "capteur de couple à remplacer",
    part: { order: "CMD-48327", name: "Capteur de couple de pédalier", ordered: 3, expected: 5, status: "en_commande", delayDays: 0 },
  },
  {
    id: 1046, name: "Camille Rousseau", greeting: "Madame Rousseau", phone: "06 39 98 77 02",
    bike: "VAE de ville rouge, moteur roue arrière",
    problem: "Roue arrière voilée après un nid-de-poule, le moteur frotte à chaque tour.",
    state: "attente_piece", received: 5, time: "16:00", promised: 4, diagnosis: "jante et rayons à remplacer",
    part: { order: "CMD-48311", name: "Roue arrière 28 pouces avec moteur", ordered: 4, expected: 3, status: "expediee", delayDays: 0 },
  },
  {
    id: 1043, name: "Anne-Charlotte Le Marchadour de Penfeunteun", greeting: "Madame Le Marchadour de Penfeunteun", phone: "06 39 98 90 44",
    bike: "VAE de ville crème, cadre col de cygne",
    problem: "Écran de commande fissuré, les boutons ne répondent plus.",
    state: "attente_piece", received: 7, time: "09:45", promised: 3, diagnosis: "console de commande à remplacer",
    part: { order: "CMD-48290", name: "Console de commande LCD", ordered: 6, expected: 2, status: "en_commande", delayDays: 0 },
  },
  {
    id: 1040, name: "Maëlle Le Goff", greeting: "Madame Le Goff", phone: "06 39 98 05 12",
    bike: "Vélo cargo longtail gris",
    problem: "Contrôleur moteur grillé après un trajet sous une forte pluie.",
    state: "attente_piece", received: 9, time: "08:40", promised: 1, diagnosis: "contrôleur moteur hors service",
    part: { order: "CMD-48262", name: "Contrôleur moteur 48 V", ordered: 8, expected: 1, status: "expediee", delayDays: 0 },
  },
  {
    id: 1038, name: "Yann Kervella", greeting: "Monsieur Kervella", phone: "06 39 98 27 81",
    bike: "VAE de ville noir, moteur central",
    problem: "Batterie en fin de vie : elle coupe sous 30 % de charge, autonomie divisée par trois.",
    state: "attente_piece", received: 12, time: "10:30", promised: -2, diagnosis: "batterie à remplacer",
    part: { order: "CMD-48213", name: "Batterie 500 Wh, fixation cadre", ordered: 11, expected: 4, status: "retardee", delayDays: 5 },
  },
  {
    id: 1037, name: "Julien Marchand", greeting: "Monsieur Marchand", phone: "06 39 98 11 39",
    bike: "VAE de ville vert sapin",
    problem: "Chargeur d'origine hors service, il chauffe puis disjoncte.",
    state: "attente_piece", received: 13, time: "15:30", promised: -4, diagnosis: "chargeur à remplacer",
    part: { order: "CMD-48198", name: "Chargeur 42 V 4 A", ordered: 12, expected: -2, status: "en_commande", delayDays: 0 },
  },
  {
    id: 1036, name: "Élodie Garnier", greeting: "Madame Garnier", phone: "02 61 91 44 20",
    bike: "Tricycle électrique adulte bleu",
    problem: "Faisceau électrique sectionné au niveau de la direction.",
    state: "attente_piece", received: 15, time: "11:20", promised: -1, diagnosis: "faisceau principal à remplacer",
    part: { order: "CMD-48171", name: "Faisceau électrique principal", ordered: 14, expected: 0, status: "expediee", delayDays: 3 },
  },
  {
    id: 1035, name: "Thomas Guérin", greeting: "Monsieur Guérin", phone: "06 39 98 46 70",
    bike: "VTT électrique semi-rigide",
    problem: "Moteur central qui grogne et se bloque à froid.",
    state: "attente_piece", received: 16, time: "09:15", promised: -5, diagnosis: "roulements du moteur usés",
    part: { order: "CMD-48150", name: "Kit de roulements pour moteur central", ordered: 15, expected: 6, status: "retardee", delayDays: 9 },
  },
  {
    id: 1048, name: "Chloé Lambert", greeting: "Madame Lambert", phone: "06 39 98 29 55",
    bike: "VAE de ville jaune moutarde",
    problem: "Mise à jour du moteur et réglage du capteur de vitesse.",
    state: "pret", received: 2, time: "09:20", promised: 1, ready: 1, diagnosis: "réglage sans pièce",
  },
  {
    id: 1045, name: "Margaux Chevalier", greeting: "Madame Chevalier", phone: "0639986418",
    bike: "VAE trekking noir mat",
    problem: "Révision complète avant l'hiver : freins, transmission, éclairage.",
    state: "pret", received: 3, time: "14:10", promised: 0, ready: 1, diagnosis: "révision sans pièce",
  },
  {
    id: 1042, name: "Émile Caradec", greeting: "Monsieur Caradec", phone: "06 39 98 83 21",
    bike: "Vélo cargo biporteur bois et noir",
    problem: "Béquille double cassée et garde-boue arrière arraché.",
    state: "pret", received: 6, time: "10:50", promised: 0, ready: 1, diagnosis: "béquille à remplacer",
    part: { order: "CMD-48301", name: "Béquille double renforcée", ordered: 5, expected: 2, status: "livree", delayDays: 0, delivered: 2 },
  },
  {
    id: 1039, name: "Clara Fontaine", greeting: "Madame Fontaine", phone: "06 39 98 57 08",
    bike: "VAE de ville blanc, moteur roue arrière",
    problem: "Crevaison à la roue arrière et patins de frein usés.",
    state: "pret", received: 4, time: "16:20", promised: -1, ready: 2, diagnosis: "chambre à air et patins",
  },
  {
    id: 1034, name: "Bastien Ricard", greeting: "Monsieur Ricard", phone: "+33 6 39 98 02 67",
    bike: "VTT électrique tout-suspendu kaki",
    problem: "Batterie à reconditionner : autonomie tombée à 15 km.",
    state: "pret", received: 14, time: "09:00", promised: -3, ready: 4, diagnosis: "cellules de batterie à remplacer",
    part: { order: "CMD-48185", name: "Jeu de cellules 36 V", ordered: 12, expected: 5, status: "livree", delayDays: 2, delivered: 5 },
  },
  {
    id: 1033, name: "Pierre-Yves Le Corre", greeting: "Monsieur Le Corre", phone: "06 39 98 14 93",
    bike: "VAE de ville bleu nuit",
    problem: "Dérailleur tordu et chaîne usée, les vitesses sautent en côte.",
    state: "pret", received: 10, time: "11:00", promised: -2, ready: 2, diagnosis: "dérailleur et chaîne à remplacer",
    part: { order: "CMD-48236", name: "Dérailleur arrière 9 vitesses", ordered: 9, expected: 3, status: "livree", delayDays: 0, delivered: 3 },
  },
  {
    id: 1032, name: "Salomé Vidal", greeting: "Madame Vidal", phone: "06 39 98 38 16",
    bike: "Vélo pliant électrique 16 pouces",
    problem: "Câble de frein arrière effiloché.",
    state: "rendu", received: 6, time: "10:15", promised: -2, ready: 3, returned: 1, diagnosis: "câble et gaine à remplacer",
  },
  {
    id: 1031, name: "Gaël Riou", greeting: "Monsieur Riou", phone: "06 39 98 69 40",
    bike: "VAE de ville gris perle",
    problem: "Éclairage avant en panne et pneu arrière fendu.",
    state: "rendu", received: 9, time: "15:45", promised: -3, ready: 4, returned: 2, diagnosis: "phare et pneu à remplacer",
  },
];

// Text messages that left the workshop before today.
const SENT = [
  { reference: 1035, daysAgo: 13, time: "16:12", status: "delivered",
    text: "Bonjour Monsieur Guérin, pour réparer votre vélo nous avons commandé une pièce (kit de roulements pour moteur central). Nous vous prévenons dès que le vélo est prêt. L'Atelier Vélo" },
  { reference: 1036, daysAgo: 13, time: "16:40", status: "failed", error: "Ligne fixe : ce numéro ne peut pas recevoir de SMS.",
    text: "Bonjour Madame Garnier, pour réparer votre tricycle nous avons commandé une pièce (faisceau électrique principal). Nous vous prévenons dès qu'il est prêt. L'Atelier Vélo" },
  { reference: 1031, daysAgo: 4, time: "17:05", status: "delivered",
    text: "Bonjour Monsieur Riou, bonne nouvelle : votre vélo est prêt. Vous pouvez venir le récupérer à l'atelier du mardi au samedi, de 9 h 30 à 18 h 30. L'Atelier Vélo" },
  { reference: 1034, daysAgo: 4, time: "17:20", status: "delivered",
    text: "Bonjour Monsieur Ricard, bonne nouvelle : votre vélo est prêt. Vous pouvez venir le récupérer à l'atelier du mardi au samedi, de 9 h 30 à 18 h 30. L'Atelier Vélo" },
  { reference: 1032, daysAgo: 3, time: "16:55", status: "delivered",
    text: "Bonjour Madame Vidal, bonne nouvelle : votre vélo est prêt. Vous pouvez venir le récupérer à l'atelier du mardi au samedi, de 9 h 30 à 18 h 30. L'Atelier Vélo" },
  { reference: 1033, daysAgo: 2, time: "17:10", status: "delivered",
    text: "Bonjour Monsieur Le Corre, bonne nouvelle : votre vélo est prêt. Vous pouvez venir le récupérer à l'atelier du mardi au samedi, de 9 h 30 à 18 h 30. L'Atelier Vélo" },
];

/** "06 39 98 41 07", "+33 6 39 98 41 07", "0639984107"... become "+33639984107". */
export function toE164(phone) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) return `+33${digits.slice(1)}`;
  if (digits.length === 11 && digits.startsWith("33")) return `+${digits}`;
  return null;
}

function history(row) {
  const events = [{ at: timestamp(row.received, row.time), label: "Vélo déposé au comptoir" }];
  if (row.state !== "diagnostic") {
    events.push({ at: timestamp(row.received - 1, "11:40"), label: `Diagnostic terminé : ${row.diagnosis}` });
  }
  if (row.part) {
    events.push({ at: timestamp(row.part.ordered, "14:20"), label: `Pièce commandée : ${row.part.name}` });
    if (row.part.delivered !== undefined) {
      events.push({ at: timestamp(row.part.delivered, "10:05"), label: "Pièce reçue à l'atelier" });
    }
  }
  if (row.ready !== undefined) {
    events.push({ at: timestamp(row.ready, "16:30"), label: "Réparation terminée, vélo prêt à récupérer" });
  }
  if (row.returned !== undefined) {
    events.push({ at: timestamp(row.returned, "17:15"), label: "Vélo rendu au client" });
  }
  return events.sort((a, b) => a.at.localeCompare(b.at));
}

/** A fresh copy of the three systems: repair database, supplier orders, sent messages. */
export function buildWorld() {
  const repairs = new Map();
  const orders = new Map();

  for (const row of REPAIRS) {
    repairs.set(row.id, {
      id: row.id,
      client: { name: row.name, phone: row.phone },
      bike: row.bike,
      problem: row.problem,
      state: row.state,
      receivedAt: timestamp(row.received, row.time),
      promisedOn: day(row.promised),
      partOrder: row.part?.order ?? null,
      history: history(row),
      // Kept on our side only, never sent to the app.
      greeting: row.greeting,
      partToOrder: row.partToOrder ?? null,
    });
    if (row.part) {
      orders.set(row.part.order, {
        order: row.part.order,
        part: row.part.name,
        status: row.part.status,
        orderedOn: supplierDate(day(-row.part.ordered)),
        expectedOn: supplierDate(day(row.part.expected)),
        delayDays: row.part.delayDays,
        deliveredOn: row.part.delivered === undefined ? null : supplierDate(day(-row.part.delivered)),
      });
    }
  }

  const messages = SENT.map((sent, index) => ({
    id: `sms_${String(index + 1).padStart(4, "0")}`,
    to: toE164(repairs.get(sent.reference).client.phone),
    text: sent.text,
    reference: String(sent.reference),
    sentAt: timestamp(sent.daysAgo, sent.time),
    status: sent.status,
    error: sent.error ?? null,
  }));

  return { builtOn: day(), repairs, orders, messages, nextOrder: 48340 };
}
