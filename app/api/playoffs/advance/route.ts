import { MatchPhase } from "@prisma/client";
import { AdminError, errorResponse, parseCategory, readBody } from "@/lib/adminValidation";
import { adminWrite } from "@/lib/adminWrite";
import { limaCalendarDate } from "@/lib/matchPresentation";
import { planNextPhase } from "@/lib/nextPhase";
import { prisma } from "@/lib/prisma";
import { getActiveSeason } from "@/lib/season";

/** Preview of the next phase. Writes nothing. */
export async function GET(request: Request) {
  try {
    const category = parseCategory(new URL(request.url).searchParams.get("category"));
    const season = await getActiveSeason();
    const { phase, pairs } = await planNextPhase(prisma, season.id, category);
    const teams = await prisma.team.findMany({ where: { id: { in: pairs.flat() } } });
    const names = new Map(teams.map((team) => [team.id, team.name]));
    return Response.json({ phase, pairs, names: pairs.map(([a, b]) => [names.get(a), names.get(b)]) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readBody(request);
    const category = parseCategory(body.category);
    if (typeof body.kickoffAt !== "string") throw new AdminError("Indica la fecha de los partidos.");
    const kickoffAt = new Date(body.kickoffAt);
    if (Number.isNaN(kickoffAt.getTime())) throw new AdminError("La fecha no es válida.");
    if (!Array.isArray(body.pairs)) throw new AdminError("Revisa los cruces antes de confirmarlos.");

    const result = await adminWrite(async (tx) => {
      const season = await getActiveSeason(tx);
      const { phase, pairs } = await planNextPhase(tx, season.id, category);
      if (JSON.stringify(pairs) !== JSON.stringify(body.pairs)) throw new AdminError("Los cruces cambiaron desde que los revisaste. Vuelve a revisarlos.", 409);

      const name = phase === MatchPhase.QUARTER_FINAL ? "Cuartos de final" : phase === MatchPhase.SEMI_FINAL ? "Semifinales" : "Final";
      const round = await tx.round.create({ data: { seasonId: season.id, category, name, date: limaCalendarDate(kickoffAt) } });
      // Created one by one: the next phase pairs winners by match id order.
      for (const [teamAId, teamBId] of pairs) {
        await tx.match.create({ data: { seasonId: season.id, roundId: round.id, teamAId, teamBId, phase, kickoffAt } });
      }
      return { phase, category, count: pairs.length };
    });
    return Response.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
