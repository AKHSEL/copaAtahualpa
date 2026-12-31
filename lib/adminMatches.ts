import type { AdminMatch } from "@/components/AdminDashboard";

export type MatchFilter = { text: string; category: "" | AdminMatch["category"]; status: "" | AdminMatch["status"] };

const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Live first, then pending by date, then finished with the latest on top. */
export function workOrder(matches: AdminMatch[]): number[] {
  const rank = { LIVE: 0, PENDING: 1, FINISHED: 2 } as const;
  return [...matches].sort((a, b) => {
    const byDate = Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt);
    return rank[a.status] - rank[b.status] || (a.status === "FINISHED" ? -byDate : byDate) || a.id - b.id;
  }).map((match) => match.id);
}

export function filterMatches(matches: AdminMatch[], filter: MatchFilter): AdminMatch[] {
  const words = plain(filter.text).split(/\s+/).filter(Boolean);
  return matches.filter((match) => {
    const haystack = plain(`${match.teamAName} ${match.teamBName} ${match.roundName}`);
    return (!filter.category || match.category === filter.category) && (!filter.status || match.status === filter.status) && words.every((word) => haystack.includes(word));
  });
}
