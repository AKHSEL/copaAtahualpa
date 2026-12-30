import type { CategoryId, Match, StandingsRow } from "@/types";

export type StandingTeam = { name: string; categoryId: CategoryId };

type TeamStats = {
  teamId: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  recentForm: Array<"W" | "D" | "L">;
};

export function calculateStandings(matches: Match[], teamNames: string[] = []): TeamStats[] {
  const table: Record<string, TeamStats> = {};

  teamNames.forEach((teamId) => {
    table[teamId] = {
      teamId,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
      recentForm: [],
    };
  });

  [...matches].sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt)).forEach((m) => {
    if (m.status !== "finished") return;

    if (m.homeScore == null || m.awayScore == null) return;
    if (!Number.isInteger(m.homeScore) || !Number.isInteger(m.awayScore)) return;
    if (m.homeScore < 0 || m.awayScore < 0) return;
    if (m.homeTeamId == null || m.awayTeamId == null) return;

    const home = m.homeTeamId;
    const away = m.awayTeamId;

    if (!table[home]) {
      table[home] = {
        teamId: home,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        recentForm: [],
      };
    }

    if (!table[away]) {
      table[away] = {
        teamId: away,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        recentForm: [],
      };
    }

    table[home].played++;
    table[away].played++;

    table[home].goalsFor += m.homeScore;
    table[home].goalsAgainst += m.awayScore;

    table[away].goalsFor += m.awayScore;
    table[away].goalsAgainst += m.homeScore;

    if (m.homeScore > m.awayScore) {
      table[home].wins++;
      table[home].points += 3;
      table[away].losses++;
      table[home].recentForm.push("W");
      table[away].recentForm.push("L");
    } else if (m.homeScore < m.awayScore) {
      table[away].wins++;
      table[away].points += 3;
      table[home].losses++;
      table[home].recentForm.push("L");
      table[away].recentForm.push("W");
    } else {
      table[home].draws++;
      table[away].draws++;
      table[home].points++;
      table[away].points++;
      table[home].recentForm.push("D");
      table[away].recentForm.push("D");
    }
  });

  const rows = Object.values(table).map((t) => ({
    ...t,
    goalDifference: t.goalsFor - t.goalsAgainst,
    recentForm: t.recentForm.slice(-5),
  }));

  const compare = (a: TeamStats, b: TeamStats) =>
    b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor;
  rows.sort((a, b) => compare(a, b) || a.teamId.localeCompare(b.teamId));

  // Teams still level are ordered by the matches played among themselves.
  // If every team is level, that would be the same table again: keep the name order.
  const ordered: typeof rows = [];
  for (let start = 0; start < rows.length;) {
    let end = start + 1;
    while (end < rows.length && compare(rows[start], rows[end]) === 0) end++;
    const tied = rows.slice(start, end);
    if (tied.length > 1 && tied.length < rows.length) {
      const names = tied.map((row) => row.teamId);
      const between = matches.filter((m) => names.includes(m.homeTeamId) && names.includes(m.awayTeamId));
      const order = calculateStandings(between, names).map((row) => row.teamId);
      tied.sort((a, b) => order.indexOf(a.teamId) - order.indexOf(b.teamId));
    }
    ordered.push(...tied);
    start = end;
  }
  return ordered;
}

export function getStandingsByCategory(matches: Match[], teams: StandingTeam[], category: CategoryId): StandingsRow[] {
  const filtered = matches.filter((m) => m.categoryId === category && (!m.phase || m.phase === "REGULAR"));
  const teamNames = teams.filter((team) => team.categoryId === category).map((team) => team.name);
  return calculateStandings(filtered, teamNames).map((row, index) => ({
    ...row,
    categoryId: category,
    position: index + 1,
  }));
}
