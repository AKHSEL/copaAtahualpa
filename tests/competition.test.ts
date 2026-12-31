import assert from "node:assert/strict";
import { test } from "node:test";
import { winnerId } from "../lib/competition";
import { calculateStandings, getStandingsByCategory } from "../lib/standings";
import { firstPairs, firstPhase, missingPairs } from "../lib/playoffs";
import { isSameOrigin } from "../lib/origin";
import { limaCalendarDate } from "../lib/matchPresentation";
import { groupByDay, splitSchedule } from "../lib/schedule";
import { filterMatches, workOrder } from "../lib/adminMatches";
import { parseDbId } from "../lib/ids";
import { clearFailures, clientAddress, isBlocked, recordFailure } from "../lib/loginLimit";
import type { AdminMatch } from "../components/AdminDashboard";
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

test("public table uses only real regular matches", () => {
  const matches = [game("A", "B", 1, 0), game("A", "H", 2, 0, { phase: "SEMI_FINAL" })];
  const played = (category: CategoryId) => getStandingsByCategory(matches, teams, category).reduce((sum, row) => sum + row.played, 0);
  assert.equal(played("master"), 2);
  assert.equal(played("libre"), 0);
});

test("head to head breaks a tie before the name", () => {
  // A and B both end with 3 points, 0 difference and 1 goal; B won their match.
  const rows = calculateStandings([game("B", "A", 1, 0), game("A", "C", 1, 0), game("C", "B", 1, 0), game("C", "D", 0, 5)], ["A", "B", "C", "D"]);
  assert.deepEqual(rows.map((row) => row.teamId), ["D", "B", "A", "C"]);
});

test("fully level teams fall back to the name", () => {
  const rows = calculateStandings([game("B", "A", 1, 0), game("A", "C", 1, 0), game("C", "B", 1, 0)], ["C", "B", "A"]);
  assert.deepEqual(rows.map((row) => row.teamId), ["A", "B", "C"]);
});

test("team count decides the first knockout phase and its pairs", () => {
  assert.deepEqual([3, 4, 7, 8, 12].map(firstPhase), [null, "SEMI_FINAL", "SEMI_FINAL", "QUARTER_FINAL", "QUARTER_FINAL"]);
  assert.deepEqual(firstPairs([1, 2, 3, 4, 5, 6]), [[1, 4], [2, 3]]);
  assert.deepEqual(firstPairs([1, 2, 3, 4, 5, 6, 7, 8, 9]), [[1, 8], [2, 7], [3, 6], [4, 5]]);
  assert.deepEqual(firstPairs([1, 2, 3]), []);
});

test("round robin needs every pair finished, in either order", () => {
  const matches = [{ teamAId: 2, teamBId: 1, status: "FINISHED" }, { teamAId: 1, teamBId: 3, status: "PENDING" }];
  assert.deepEqual(missingPairs([1, 2, 3], matches), [[1, 3], [2, 3]]);
});

test("winnerId resolves goals, penalties and undecided matches", () => {
  const base = { teamAId: 1, teamBId: 2, goalsA: 1, goalsB: 1, penaltyA: null, penaltyB: null, status: "FINISHED" as const };
  assert.equal(winnerId({ ...base, goalsA: 2 }), 1);
  assert.equal(winnerId({ ...base, goalsB: 2 }), 2);
  assert.equal(winnerId({ ...base, penaltyA: 3, penaltyB: 4 }), 2);
  assert.equal(winnerId(base), null);
  assert.equal(winnerId({ ...base, goalsA: 2, status: "LIVE" }), null);
});

test("writes are accepted only from the host that serves the panel", () => {
  const check = (values: Record<string, string>) => isSameOrigin(new Headers(values));
  assert.equal(check({ host: "copa.pe", origin: "https://copa.pe" }), true);
  assert.equal(check({ host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" }), true);
  assert.equal(check({ host: "10.0.0.5:3000", "x-forwarded-host": "copa.pe", origin: "https://copa.pe" }), true);
  assert.equal(check({ host: "copa.pe", origin: "https://otro.pe" }), false);
  assert.equal(check({ host: "copa.pe", origin: "https://copa.pe.otro.pe" }), false);
  assert.equal(check({ host: "copa.pe", origin: "null" }), false);
  assert.equal(check({ host: "copa.pe" }), true);
});

test("an evening kickoff in Lima keeps its calendar day", () => {
  assert.equal(limaCalendarDate(new Date("2026-05-02T01:00:00Z")).toISOString(), "2026-05-01T00:00:00.000Z");
});

test("schedule separates live, upcoming, overdue and finished in Lima time", () => {
  const at = (id: string, kickoffAt: string, status: Match["status"]) => game(id, "Z", 0, 0, { id, kickoffAt, status });
  // 23:30 on 9 January in Lima.
  const now = new Date("2027-01-10T04:30:00Z");
  const split = splitSchedule([
    at("later", "2027-01-16T20:00:00Z", "scheduled"),
    at("today", "2027-01-09T20:00:00Z", "scheduled"),
    at("past", "2027-01-08T20:00:00Z", "scheduled"),
    at("nodate", "1970-01-01T00:00:00Z", "scheduled"),
    at("live", "2027-01-10T04:00:00Z", "live"),
    at("old", "2027-01-01T20:00:00Z", "finished"),
    at("recent", "2027-01-02T20:00:00Z", "finished"),
  ], now);
  const ids = (matches: Match[]) => matches.map((match) => match.id);
  assert.deepEqual(ids(split.live), ["live"]);
  assert.deepEqual(ids(split.upcoming), ["today", "later"]);
  assert.deepEqual(ids(split.overdue), ["nodate", "past"]);
  assert.deepEqual(ids(split.results), ["recent", "old"]);
  assert.deepEqual(groupByDay(split.upcoming).map((group) => group.day), ["2027-01-09", "2027-01-16"]);
});

test("ids outside the database range are rejected", () => {
  assert.deepEqual(["1", 7, "2147483647"].map(parseDbId), [1, 7, 2147483647]);
  assert.deepEqual(["0", "-1", "1e3", " 1", "2147483648", "99999999999", 1.5, true, null].map(parseDbId), Array(9).fill(null));
});

test("ten failed logins block one address for fifteen minutes", () => {
  for (let i = 0; i < 9; i++) recordFailure("a", 0);
  assert.equal(isBlocked("a", 1), false);
  recordFailure("a", 0);
  assert.equal(isBlocked("a", 1), true);
  assert.equal(isBlocked("b", 1), false);
  assert.equal(isBlocked("a", 15 * 60_000), false);
  recordFailure("c", 0);
  clearFailures("c");
  assert.equal(isBlocked("c", 1), false);
  assert.equal(clientAddress(new Headers({ "x-forwarded-for": "1.1.1.1, 9.9.9.9" })), "9.9.9.9");
});

test("admin list puts live first and searches without accents", () => {
  const item = (id: number, status: AdminMatch["status"], day: number, teamAName = "A"): AdminMatch => ({ id, status, teamAName, teamBName: "B", teamAId: 1, teamBId: 2, category: "MASTER", roundId: 1, roundName: "Fecha 1", kickoffAt: `2027-01-${day}T20:00:00Z`, goalsA: null, goalsB: null, phase: "REGULAR", penaltyA: null, penaltyB: null, version: 0 });
  const matches = [item(1, "FINISHED", 10), item(2, "PENDING", 20), item(3, "FINISHED", 11), item(4, "LIVE", 15), item(5, "PENDING", 18, "Talleres del Rímac")];
  assert.deepEqual(workOrder(matches), [4, 5, 2, 3, 1]);
  assert.deepEqual(filterMatches(matches, { text: "rimac fecha", category: "", status: "" }).map((match) => match.id), [5]);
  assert.deepEqual(filterMatches(matches, { text: "", category: "LIBRE", status: "" }), []);
});
