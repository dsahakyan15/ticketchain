const yerevanDate = (n: number) => new Date(n + 4 * 3600000);
export const shortDate = (n: number) => {
  const d = yerevanDate(n);
  const months = [
    "հնվ",
    "փտվ",
    "մրտ",
    "ապր",
    "մյս",
    "հնս",
    "հլս",
    "օգս",
    "սեպ",
    "հոկ",
    "նոյ",
    "դեկ",
  ];
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
};
export const dateTime = (n: number) => {
  const d = yerevanDate(n);
  return `${shortDate(n)} ${d.getUTCFullYear()}, ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; // taste-skill-ignore: a clock, not index numbering
};
