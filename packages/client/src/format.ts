const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The words of Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" }), which phones don't have. */
const UNITS: { ms: number; short: string; last: string; next: string }[] = [
  { ms: 365 * DAY, short: "yr.", last: "last yr.", next: "next yr." },
  { ms: 30 * DAY, short: "mo.", last: "last mo.", next: "next mo." },
  { ms: 7 * DAY, short: "wk.", last: "last wk.", next: "next wk." },
  { ms: DAY, short: "days", last: "yesterday", next: "tomorrow" },
  { ms: HOUR, short: "hr.", last: "1 hr. ago", next: "in 1 hr." },
  { ms: MINUTE, short: "min.", last: "1 min. ago", next: "in 1 min." },
];

export const relativeTime = (
  date: Date | null | undefined,
  now = Date.now()
): string => {
  if (!date) {
    return "";
  }
  const diff = date.getTime() - now;
  for (const { ms, short, last, next } of UNITS) {
    if (Math.abs(diff) >= ms) {
      const count = Math.round(Math.abs(diff) / ms);
      if (count === 1) {
        return diff < 0 ? last : next;
      }
      return diff < 0 ? `${count} ${short} ago` : `in ${count} ${short}`;
    }
  }
  return "just now";
};

const CLOCK = new Intl.DateTimeFormat("en", {
  hour: "numeric",
  minute: "2-digit",
});
const WEEKDAY_CLOCK = new Intl.DateTimeFormat("en", {
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
});
const DATE_TIME = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const SHORT_DATE = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
});

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const shortTime = (date: Date | null | undefined): string => {
  if (!date) {
    return "";
  }
  const sameDay = new Date().toDateString() === date.toDateString();
  return sameDay ? CLOCK.format(date) : DATE_TIME.format(date);
};

export const compactAge = (date: Date, now = Date.now()): string => {
  const elapsed = now - date.getTime();
  if (elapsed < MINUTE) {
    return "now";
  }
  if (elapsed < HOUR) {
    return `${Math.floor(elapsed / MINUTE)}m`;
  }
  if (elapsed < DAY) {
    return `${Math.floor(elapsed / HOUR)}h`;
  }
  if (elapsed < 7 * DAY) {
    return `${Math.floor(elapsed / DAY)}d`;
  }
  return SHORT_DATE.format(date);
};

export const countdown = (ms: number): string => {
  if (ms < MINUTE) {
    return "<1m";
  }
  if (ms < HOUR) {
    return `${Math.floor(ms / MINUTE)}m`;
  }
  if (ms < DAY) {
    const hours = Math.floor(ms / HOUR);
    const minutes = Math.floor((ms % HOUR) / MINUTE);
    return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  return hours ? `${days}d ${hours}h` : `${days}d`;
};

export const dueLabel = (expiresAt: Date, now = Date.now()): string => {
  const left = expiresAt.getTime() - now;
  return left <= 0 ? "Overdue" : `Due in ${countdown(left)}`;
};

export const dueUrgency = (
  expiresAt: Date,
  now = Date.now()
): "overdue" | "soon" | "later" => {
  const left = expiresAt.getTime() - now;
  if (left <= HOUR) {
    return left <= 0 ? "overdue" : "soon";
  }
  return left <= DAY ? "soon" : "later";
};

export const wakeLabel = (date: Date, now = new Date()): string => {
  const days = Math.round((startOfDay(date) - startOfDay(now)) / DAY);
  if (days === 0) {
    return `Today ${CLOCK.format(date)}`;
  }
  if (days === 1) {
    return `Tomorrow ${CLOCK.format(date)}`;
  }
  return days < 7 ? WEEKDAY_CLOCK.format(date) : DATE_TIME.format(date);
};

/** Two letters for a name: "Home lab" is HL, "OpenBot" is OB, "Claude" is Cl. */
export const initials = (name: string): string => {
  const words =
    name.match(/\p{Lu}?[\p{Ll}\p{Lo}\p{M}]+|\p{Lu}+|\p{N}+/gu) ?? [];
  const [first = "?", second] = words;
  const letters = [...first];
  return second
    ? `${letters[0]}${[...second][0]}`.toUpperCase()
    : `${letters[0]?.toUpperCase()}${letters[1] ?? ""}`;
};

/** What fits on one line of a card, on a phone. */
const LONGEST_HOST = 24;

/** Where a link leads, or nothing for an address without a site, such as an email's. */
const hostOf = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./u, "");
  } catch {
    return "";
  }
};

/** What the link of an item says. Its site is named, because it is rarely the bot's own platform. */
export const openLabel = (url: string): string => {
  const host = hostOf(url);
  if (!host) {
    return "Open link";
  }
  // The end is what says whose site it is: "accounts.bank.example.evil.example" is evil's.
  return host.length > LONGEST_HOST
    ? `Open …${host.slice(1 - LONGEST_HOST)}`
    : `Open ${host}`;
};

/** What to call someone. Signing in with a code asks for no name, so it is read from their address. */
export const personName = ({
  name,
  email,
}: {
  name: string;
  email: string;
}) => {
  if (name.trim()) {
    return name.trim();
  }
  const [local = ""] = email.split("@");
  const [address = ""] = local.split("+");
  const words = address.split(/[._-]+/u).flatMap((word) => {
    // "joly36" is Joly, but "007" has nothing else to go by.
    const letters = word.replace(/\d+$/u, "") || word;
    return letters ? `${letters[0]?.toUpperCase()}${letters.slice(1)}` : [];
  });
  return words.join(" ") || email;
};

export const inOneHour = (now = new Date()) => new Date(now.getTime() + HOUR);

export const tomorrowMorning = (now = new Date()): Date => {
  const next = new Date(now);
  next.setDate(next.getDate() + 1);
  next.setHours(9, 0, 0, 0);
  return next;
};

export const nextMonday = (now = new Date()): Date => {
  const next = new Date(now);
  const days = (8 - next.getDay()) % 7 || 7;
  next.setDate(next.getDate() + days);
  next.setHours(9, 0, 0, 0);
  return next;
};

export const countOf = (count: number, one: string, other: string): string =>
  `${count} ${count === 1 ? one : other}`;

/** Whether anything picks up the answers of a source without a webhook. */
export const pickupLine = (answersCheckedAt: Date | null, now?: number) =>
  answersCheckedAt
    ? `Your agents last checked for answers ${relativeTime(answersCheckedAt, now)}.`
    : "No agent has checked for answers yet.";
