import type { Db } from "./adminWrite";
import { prisma } from "./prisma";

export async function getActiveSeason(db: Db = prisma) {
  const season = await db.season.findFirst({ where: { active: true } });
  if (!season) throw new Error("No hay una temporada activa.");
  return season;
}
