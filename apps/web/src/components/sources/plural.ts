const RULES = new Intl.PluralRules("en");

export const countOf = (count: number, one: string, other: string): string =>
  `${count} ${RULES.select(count) === "one" ? one : other}`;
