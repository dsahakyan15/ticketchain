const months = [
  "հունվար", "փետրվար", "մարտ", "ապրիլ", "մայիս", "հունիս",
  "հուլիս", "օգոստոս", "սեպտեմբեր", "հոկտեմբեր", "նոյեմբեր", "դեկտեմբեր",
];
const shortMonths = ["հնվ", "փտր", "մրտ", "ապր", "մյս", "հնս", "հլս", "օգս", "սեպ", "հոկ", "նոյ", "դեկ"];

// Demo events and organiser inputs use Yerevan time regardless of the viewer's locale.
function localTime(timestamp: number) {
  return new Date(timestamp + 4 * 3600000);
}

export function shortDate(timestamp: number) {
  const d = localTime(timestamp);
  return `${d.getUTCDate()} ${shortMonths[d.getUTCMonth()]}`;
}

export function calendarDate(timestamp: number) {
  const d = localTime(timestamp);
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function clockTime(timestamp: number) {
  const d = localTime(timestamp);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export function dateTime(timestamp: number) {
  return `${shortDate(timestamp)} ${localTime(timestamp).getUTCFullYear()}, ${clockTime(timestamp)}`;
}
