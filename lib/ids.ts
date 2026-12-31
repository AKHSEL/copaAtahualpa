const MAX_DB_ID = 2_147_483_647;

/** Database ids are 32-bit integers; anything else can never match a record. */
export function parseDbId(value: unknown): number | null {
  if (typeof value !== "number" && !(typeof value === "string" && /^\d{1,10}$/.test(value))) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= MAX_DB_ID ? id : null;
}
