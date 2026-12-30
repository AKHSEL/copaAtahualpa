import { adminWrite } from "@/lib/adminWrite";
import { AdminError, errorResponse, parseId, parseRound, readBody } from "@/lib/adminValidation";
import { getActiveSeason } from "@/lib/season";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const id = parseId((await params).id);
    const data = parseRound(await readBody(request));
    const updated = await adminWrite(async (tx) => {
      const current = await tx.round.findUnique({ where: { id } });
      const season = await getActiveSeason(tx);
      if (!current || current.seasonId !== season.id) throw new AdminError("Jornada no encontrada en la temporada activa.", 404);
      if (current.category !== data.category && await tx.match.count({ where: { roundId: id } })) {
        throw new AdminError("No puedes cambiar la categoría de una jornada que ya tiene partidos.", 409);
      }
      return await tx.round.update({ where: { id }, data });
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
      const current = await tx.round.findUnique({ where: { id } });
      const season = await getActiveSeason(tx);
      if (!current || current.seasonId !== season.id) throw new AdminError("Jornada no encontrada en la temporada activa.", 404);
      if (await tx.match.count({ where: { roundId: id } })) throw new AdminError("Elimina primero los partidos de esta jornada.", 409);
      await tx.round.delete({ where: { id } });
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
