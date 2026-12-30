import { MatchPhase, MatchStatus } from "@prisma/client";
import { AdminError, errorResponse, parseCategory, readBody } from "@/lib/adminValidation";
import { adminWrite } from "@/lib/adminWrite";
import { getActiveSeason } from "@/lib/season";

/** Removes the latest knockout phase while none of its matches has started. */
export async function POST(request: Request) {
  try {
    const category = parseCategory((await readBody(request)).category);
    const result = await adminWrite(async (tx) => {
      const season = await getActiveSeason(tx);
      const knockout = await tx.match.findMany({ where: { seasonId: season.id, teamA: { category }, phase: { not: MatchPhase.REGULAR } } });
      const phase = [MatchPhase.FINAL, MatchPhase.SEMI_FINAL, MatchPhase.QUARTER_FINAL].find((candidate) => knockout.some((match) => match.phase === candidate));
      if (!phase) throw new AdminError("Esta categoría no tiene eliminatorias que deshacer.", 409);
      const matches = knockout.filter((match) => match.phase === phase);
      if (matches.some((match) => match.status !== MatchStatus.PENDING)) throw new AdminError("No se puede deshacer: ya hay partidos iniciados o finalizados en esta fase.", 409);
      await tx.match.deleteMany({ where: { id: { in: matches.map((match) => match.id) } } });
      await tx.round.deleteMany({ where: { id: { in: matches.map((match) => match.roundId) }, matches: { none: {} } } });
      return { phase, category, count: matches.length };
    });
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
