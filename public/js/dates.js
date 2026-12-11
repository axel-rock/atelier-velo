// The API speaks two date formats: ISO 8601 for the repair database and the
// SMS provider, DD/MM/YYYY for the parts supplier. Everything is turned into
// a Date here, and displayed the French way.

const DAY = 24 * 60 * 60 * 1000;
const SUPPLIER_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDate(value) {
  const supplier = SUPPLIER_DATE.exec(value);
  if (supplier) return new Date(Number(supplier[3]), Number(supplier[2]) - 1, Number(supplier[1]));
  // A day without a time is a day here, in Nantes, not midnight in Greenwich.
  const day = ISO_DAY.exec(value);
  if (day) return new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3]));
  return new Date(value);
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Whole calendar days from one date to another, negative if `to` is earlier. */
export function daysBetween(from, to) {
  return Math.round((startOfDay(to) - startOfDay(from)) / DAY);
}

const dayFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });
const timeFormat = new Intl.DateTimeFormat("fr-FR", { hour: "numeric", minute: "2-digit" });
const todayFormat = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** "9 décembre", "1er décembre" */
export function formatDay(date) {
  return dayFormat.format(date).replace(/^1 /, "1er ");
}

/** "14 h 32" */
export function formatTime(date) {
  return timeFormat.format(date).replace(":", " h ");
}

/** "9 décembre à 14 h 32" */
export function formatDayTime(date) {
  return `${formatDay(date)} à ${formatTime(date)}`;
}

/** "vendredi 11 décembre" */
export function formatToday(date = new Date()) {
  return todayFormat.format(date);
}

/** plural(1, "jour", "jours") gives "1 jour", plural(3, ...) gives "3 jours". */
export function plural(count, one, many) {
  return `${count} ${count > 1 ? many : one}`;
}
