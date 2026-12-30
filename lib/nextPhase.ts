import { Category, MatchPhase, MatchStatus } from "@prisma/client";
import { AdminError } from "./adminValidation";
import type { Db } from "./adminWrite";
import { officialTable, winnerId } from "./competition";
import { firstPairs, firstPhase, MIN_TEAMS, missingPairs } from "./playoffs";

export type PhasePlan = { phase: MatchPhase; pairs: Array<[number, number]> };

/** Works out the next knockout phase, or explains why it cannot start yet. */
export async function planNextPhase(db: Db, seasonId: number, category: Category): Promise<PhasePlan> {
  const existing = await db.match.findMany({
    where: { seasonId, teamA: { category }, phase: { not: MatchPhase.REGULAR } },
    orderBy: { id: "asc" },
  });
  const semis = existing.filter((match) => match.phase === MatchPhase.SEMI_FINAL);
  const quarters = existing.filter((match) => match.phase === MatchPhase.QUARTER_FINAL);
  if (existing.some((match) => match.phase === MatchPhase.FINAL)) throw new AdminError("La final de esta categoría ya existe.", 409);

  if (semis.length) {
    const winners = semis.map(winnerId);
    if (winners.length !== 2 || winners.includes(null)) throw new AdminError("Finaliza ambas semifinales antes de generar la final.", 409);
    return { phase: MatchPhase.FINAL, pairs: [[winners[0]!, winners[1]!]] };
  }
  if (quarters.length) {
    const winners = quarters.map(winnerId);
    if (winners.length !== 4 || winners.includes(null)) throw new AdminError("Finaliza los cuatro cuartos antes de generar semifinales.", 409);
    return { phase: MatchPhase.SEMI_FINAL, pairs: [[winners[0]!, winners[3]!], [winners[1]!, winners[2]!]] };
  }

  const table = await officialTable(db, seasonId, category);
  const phase = firstPhase(table.length);
  if (!phase) throw new AdminError(`Se necesitan al menos ${MIN_TEAMS} equipos para comenzar las eliminatorias.`, 409);
  const regular = await db.match.findMany({ where: { seasonId, phase: MatchPhase.REGULAR, teamA: { category } } });
  if (regular.some((match) => match.status !== MatchStatus.FINISHED)) throw new AdminError("Finaliza todos los partidos de la fase regular antes de comenzar las eliminatorias.", 409);
  const teamIds = table.map((row) => row.teamId);
  const missing = missingPairs(teamIds, regular);
  if (missing.length) {
    const names = new Map(table.map((row) => [row.teamId, row.teamName]));
    const sample = missing.slice(0, 3).map(([a, b]) => `${names.get(a)} vs ${names.get(b)}`).join(", ");
    throw new AdminError(`Faltan ${missing.length} cruces del todos contra todos: ${sample}${missing.length > 3 ? "…" : "."}`, 409);
  }
  return { phase, pairs: firstPairs(teamIds) };
}
