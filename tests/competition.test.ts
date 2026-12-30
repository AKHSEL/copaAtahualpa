import assert from "node:assert/strict";
import { test } from "node:test";
import { winnerId } from "../lib/competition";
import { calculateStandings, getStandingsByCategory, hasPlayoffs } from "../lib/standings";
import type { CategoryId, Match } from "../types";

function game(home: string, away: string, homeScore: number, awayScore: number, extra: Partial<Match> = {}): Match {
  return { id: `${home}-${away}`, categoryId: "master", homeTeamId: home, awayTeamId: away, kickoffAt: "2026-04-01T18:00:00Z", status: "finished", homeScore, awayScore, phase: "REGULAR", ...extra };
}

const names = ["A", "B", "C", "D", "E", "F", "G", "H"];
const teams = (["master", "libre"] as CategoryId[]).flatMap((categoryId) => names.map((name) => ({ name, categoryId })));

test("standings award points and order by points, then goal difference", () => {
  const rows = calculateStandings([game("A", "B", 1, 0), game("C", "D", 3, 0), game("E", "F", 2, 2)], names);
  assert.deepEqual(rows.slice(0, 4).map((row) => [row.teamId, row.points]), [["C", 3], ["A", 3], ["E", 1], ["F", 1]]);
});

test("unfinished matches do not count", () => {
  const rows = calculateStandings([game("A", "B", 1, 0, { status: "live" })], names);
  assert.ok(rows.every((row) => row.played === 0));
});

test("playoffs in one category do not close the other", () => {
  const matches = [game("A", "B", 1, 0), game("A", "H", 2, 0, { phase: "QUARTER_FINAL" })];
  assert.equal(hasPlayoffs(matches, "master"), true);
  assert.equal(hasPlayoffs(matches, "libre"), false);
  const played = (category: CategoryId) => getStandingsByCategory(matches, teams, category).reduce((sum, row) => sum + row.played, 0);
  assert.equal(played("master"), 2);
  assert.equal(played("libre"), 40);
});

test("winnerId resolves goals, penalties and undecided matches", () => {
  const base = { teamAId: 1, teamBId: 2, goalsA: 1, goalsB: 1, penaltyA: null, penaltyB: null, status: "FINISHED" as const };
  assert.equal(winnerId({ ...base, goalsA: 2 }), 1);
  assert.equal(winnerId({ ...base, goalsB: 2 }), 2);
  assert.equal(winnerId({ ...base, penaltyA: 3, penaltyB: 4 }), 2);
  assert.equal(winnerId(base), null);
  assert.equal(winnerId({ ...base, goalsA: 2, status: "LIVE" }), null);
});
