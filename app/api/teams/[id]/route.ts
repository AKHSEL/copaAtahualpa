import { adminWrite } from "@/lib/adminWrite";
import { AdminError, errorResponse, parseId, parseTeam, readBody } from "@/lib/adminValidation";
import { getActiveSeason } from "@/lib/season";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const id = parseId((await params).id);
    const data = parseTeam(await readBody(request));
    const updated = await adminWrite(async (tx) => {
      const current = await tx.team.findUnique({ where: { id } });
      const season = await getActiveSeason(tx);
      if (!current || current.seasonId !== season.id) throw new AdminError("Equipo no encontrado en la temporada activa.", 404);
      const duplicate = await tx.team.findFirst({ where: { seasonId: season.id, id: { not: id }, category: data.category, name: { equals: data.name, mode: "insensitive" } } });
      if (duplicate) throw new AdminError("Ya existe un equipo con ese nombre en la categoría.", 409);
      if (current.category !== data.category) {
        if (await tx.match.count({ where: { seasonId: season.id, teamA: { category: { in: [current.category, data.category] } }, phase: { not: "REGULAR" } } })) throw new AdminError("No puedes cambiar categorías después de iniciar eliminatorias.", 409);
        const matches = await tx.match.count({ where: { OR: [{ teamAId: id }, { teamBId: id }] } });
        if (matches) throw new AdminError("No puedes cambiar la categoría de un equipo que ya tiene partidos.", 409);
      }
      return await tx.team.update({ where: { id }, data });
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
      const current = await tx.team.findUnique({ where: { id } });
      const season = await getActiveSeason(tx);
      if (!current || current.seasonId !== season.id) throw new AdminError("Equipo no encontrado en la temporada activa.", 404);
      if (await tx.match.count({ where: { seasonId: season.id, teamA: { category: current.category }, phase: { not: "REGULAR" } } })) throw new AdminError("La categoría ya está en eliminatorias; no se pueden eliminar equipos.", 409);
      const matches = await tx.match.count({ where: { OR: [{ teamAId: id }, { teamBId: id }] } });
      if (matches) throw new AdminError("Elimina primero los partidos de este equipo.", 409);
      await tx.team.delete({ where: { id } });
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
