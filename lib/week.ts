export type IssueWindow = {
  publishOn: string;
  weekStart: string;
  weekEnd: string;
  startPublishedDate: string;
  endPublishedDate: string;
};

function zurichDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zurich",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekday(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Zurich",
    weekday: "short",
  }).format(date);
}

export function zurichOffset(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  const label = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Zurich",
    timeZoneName: "longOffset",
  }).format(date);
  return label.match(/GMT([+-]\d{2}:\d{2})/)?.[1] ?? "+01:00";
}

export function issueWindow(now = new Date()): IssueWindow {
  let publishOn = zurichDate(now);
  while (weekday(publishOn) !== "Sat") {
    publishOn = addDays(publishOn, -1);
  }
  const weekStart = addDays(publishOn, -7);
  const weekEnd = addDays(publishOn, -1);
  const offset = zurichOffset(weekStart);
  return {
    publishOn,
    weekStart,
    weekEnd,
    startPublishedDate: `${weekStart}T00:00:00${offset}`,
    endPublishedDate: `${weekEnd}T23:59:59${offset}`,
  };
}

export function formatRange(weekStart: string, weekEnd: string): string {
  const start = formatDay(weekStart);
  const end = formatDay(weekEnd);
  return `${start} – ${end}`;
}

function formatDay(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
