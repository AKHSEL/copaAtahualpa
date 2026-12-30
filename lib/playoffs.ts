// Pure tournament rules, shared by the API, the public pages and the admin panel.

export const MIN_TEAMS = 4;
export const QUARTER_FINAL_TEAMS = 8;

export type FirstPhase = "QUARTER_FINAL" | "SEMI_FINAL";

/** Categories with 8+ teams start in quarters, 4 to 7 in semifinals, fewer cannot start. */
export function firstPhase(teamCount: number): FirstPhase | null {
  if (teamCount >= QUARTER_FINAL_TEAMS) return "QUARTER_FINAL";
  return teamCount >= MIN_TEAMS ? "SEMI_FINAL" : null;
}

/** Seeds best against worst. Pair order matters: later phases cross them by position. */
export function firstPairs(rankedTeamIds: number[]): Array<[number, number]> {
  const phase = firstPhase(rankedTeamIds.length);
  if (!phase) return [];
  const size = phase === "QUARTER_FINAL" ? 8 : 4;
  return Array.from({ length: size / 2 }, (_, index) => [rankedTeamIds[index], rankedTeamIds[size - 1 - index]]);
}

type Fixture = { teamAId: number; teamBId: number; status: string };

function pairKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

/** Round-robin pairs that have not been played to the end yet. */
export function missingPairs(teamIds: number[], matches: Fixture[]): Array<[number, number]> {
  const played = new Set(matches.filter((match) => match.status === "FINISHED").map((match) => pairKey(match.teamAId, match.teamBId)));
  return teamIds.flatMap((a, index) => teamIds.slice(index + 1).filter((b) => !played.has(pairKey(a, b))).map((b): [number, number] => [a, b]));
}
