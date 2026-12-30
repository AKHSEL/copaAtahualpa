import type { MatchPhase } from "@prisma/client";
import { adminWrite } from "@/lib/adminWrite";
import { AdminError, assertNewPair, errorResponse, parseId, parseMatch, readBody } from "@/lib/adminValidation";
import { matchResponse } from "@/lib/matchResponse";
import { getActiveSeason } from "@/lib/season";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const id = parseId((await params).id);
    const changes = await readBody(request);
    if (!Number.isSafeInteger(changes.version)) throw new AdminError("Falta la versión del partido. Actualiza la página.");
    const updated = await adminWrite(async (tx) => {
      const current = await tx.match.findUnique({ where: { id }, include: { teamA: true } });
      if (!current) throw new AdminError("Partido no encontrado.", 404);
      const season = await getActiveSeason(tx);
      if (current.seasonId !== season.id) throw new AdminError("La temporada está cerrada.", 409);
      if (current.version !== changes.version) throw new AdminError("Otro dispositivo cambió este partido. Revisa el marcador actual antes de guardar.", 409);
      // Regular matches lock with any knockout match: small categories skip the quarters.
      const laterPhases: MatchPhase[] = current.phase === "REGULAR" ? ["QUARTER_FINAL", "SEMI_FINAL", "FINAL"] : current.phase === "QUARTER_FINAL" ? ["SEMI_FINAL", "FINAL"] : current.phase === "SEMI_FINAL" ? ["FINAL"] : [];
      if (await tx.match.count({ where: { seasonId: season.id, teamA: { category: current.teamA.category }, phase: { in: laterPhases } } })) throw new AdminError("La siguiente fase ya inició; este resultado está cerrado.", 409);
      const data = await parseMatch(tx, {
        teamAId: current.teamAId,
        teamBId: current.teamBId,
        roundId: current.roundId,
        phase: current.phase,
        penaltyA: current.penaltyA,
        penaltyB: current.penaltyB,
        kickoffAt: current.kickoffAt.toISOString(),
        status: current.status,
        goalsA: current.goalsA,
        goalsB: current.goalsB,
        ...changes,
      }, current.roundId);
      if (data.phase !== current.phase) throw new AdminError("La fase del partido no se puede cambiar.", 409);
      if (current.phase !== "REGULAR" && (data.teamAId !== current.teamAId || data.teamBId !== current.teamBId || data.roundId !== current.roundId)) throw new AdminError("Los cruces eliminatorios no se pueden cambiar.", 409);
      const samePair = [current.teamAId, current.teamBId].includes(data.teamAId) && [current.teamAId, current.teamBId].includes(data.teamBId);
      if (current.phase === "REGULAR" && !samePair) await assertNewPair(tx, season.id, data.teamAId, data.teamBId);
      return matchResponse(await tx.match.update({ where: { id }, data: { ...data, version: { increment: 1 } } }));
    });
    return Response.json(updated);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const id = parseId((await params).id);
    await adminWrite(async (tx) => {
      const current = await tx.match.findUnique({ where: { id }, include: { teamA: true } });
      const season = await getActiveSeason(tx);
      if (!current || current.seasonId !== season.id) throw new AdminError("Partido no encontrado en la temporada activa.", 404);
      if (current.phase !== "REGULAR") throw new AdminError("Los cruces eliminatorios no se eliminan individualmente.", 409);
      if (await tx.match.count({ where: { seasonId: season.id, teamA: { category: current.teamA.category }, phase: { not: "REGULAR" } } })) throw new AdminError("La siguiente fase ya inició; no se puede eliminar este partido.", 409);
      await tx.match.delete({ where: { id } });
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
