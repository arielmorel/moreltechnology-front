/**
 * Christmas / New Year campaign (/navidad). Update the dates and year each season.
 *
 * The page stays live after `endIso` (it keeps its ranking for the next season) and
 * switches to an "ended" message, same approach as lib/black-friday.ts.
 */
export const CHRISTMAS_CAMPAIGN = {
  slug: "/navidad",
  year: 2026,
  name: "Navidad y Año Nuevo 2026",
  startIso: "2026-12-16T00:00:00-04:00",
  endIso: "2027-01-06T23:59:59-04:00",
  endLabel: "6 de enero de 2027",
} as const;

export type ChristmasState = "upcoming" | "active" | "ended";

const campaignStart = new Date(CHRISTMAS_CAMPAIGN.startIso).getTime();
const campaignEnd = new Date(CHRISTMAS_CAMPAIGN.endIso).getTime();

export function getChristmasState(now: Date = new Date()): ChristmasState {
  const timestamp = now.getTime();
  if (timestamp < campaignStart) return "upcoming";
  if (timestamp > campaignEnd) return "ended";
  return "active";
}

export function isChristmasActive(now: Date = new Date()): boolean {
  return getChristmasState(now) === "active";
}
