import type { CategoryId, Match } from "@/types";
import { isMatchToday, limaDay } from "./matchPresentation";

export type Schedule = {
  live: Match[];
  /** Scheduled from today on (Lima), soonest first. */
  upcoming: Match[];
  /** Scheduled for a past day, or without a usable date. */
  overdue: Match[];
  /** Finished, most recent first. */
  results: Match[];
};

const time = (match: Match) => Date.parse(match.kickoffAt) || 0;

export function splitSchedule(matches: Match[], now = new Date()): Schedule {
  const today = limaDay(now);
  const sorted = [...matches].sort((a, b) => time(a) - time(b));
  const scheduled = sorted.filter((match) => match.status === "scheduled");
  const isUpcoming = (match: Match) => time(match) > 0 && limaDay(new Date(match.kickoffAt)) >= today;
  return {
    live: sorted.filter((match) => match.status === "live"),
    upcoming: scheduled.filter(isUpcoming),
    overdue: scheduled.filter((match) => !isUpcoming(match)),
    results: sorted.filter((match) => match.status === "finished").reverse(),
  };
}

/** True while a match is being played or is still to be played today. */
export function hasActionToday(matches: Match[], now = new Date()): boolean {
  const { live, upcoming } = splitSchedule(matches, now);
  return live.length > 0 || (upcoming.length > 0 && isMatchToday(upcoming[0], now));
}

/** Groups already sorted matches by Lima calendar day, keeping their order. */
export function groupByDay(matches: Match[]): Array<{ day: string; matches: Match[] }> {
  const groups = new Map<string, Match[]>();
  for (const match of matches) {
    const day = limaDay(new Date(match.kickoffAt));
    groups.set(day, [...(groups.get(day) ?? []), match]);
  }
  return [...groups].map(([day, items]) => ({ day, matches: items }));
}

export function parseCategoryFilter(value: string | string[] | undefined): CategoryId | null {
  return value === "master" || value === "libre" ? value : null;
}
