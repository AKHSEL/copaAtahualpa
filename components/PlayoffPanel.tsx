"use client";

import { useState } from "react";
import { firstPhase } from "@/lib/playoffs";
import type { AdminMatch, AdminTeam, Mutate } from "./AdminDashboard";

type Category = AdminTeam["category"];
type Preview = { phase: AdminMatch["phase"]; pairs: Array<[number, number]>; names: Array<[string, string]> };

const phaseNames = { REGULAR: "fase regular", QUARTER_FINAL: "cuartos de final", SEMI_FINAL: "semifinales", FINAL: "final" } as const;

export function PlayoffPanel({ category, teams, matches, busy, mutate, onError }: { category: Category; teams: AdminTeam[]; matches: AdminMatch[]; busy: boolean; mutate: Mutate; onError: (text: string) => void }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(false);
  const own = matches.filter((match) => match.category === category);
  const current = (["FINAL", "SEMI_FINAL", "QUARTER_FINAL"] as const).find((phase) => own.some((match) => match.phase === phase));
  const next = current === "FINAL" ? null : current === "SEMI_FINAL" ? "FINAL" : current === "QUARTER_FINAL" ? "SEMI_FINAL" : firstPhase(teams.filter((team) => team.category === category).length) ?? "SEMI_FINAL";
  const canUndo = current && own.filter((match) => match.phase === current).every((match) => match.status === "PENDING");

  async function review() {
    setLoading(true);
    try {
      const response = await fetch(`/api/playoffs/advance?category=${category}`, { cache: "no-store" });
      const result = await response.json().catch(() => null);
      if (response.ok) setPreview(result);
      else onError(result?.error ?? `No se pudieron revisar los cruces (${response.status}).`);
    } catch {
      onError("Sin conexión. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmPhase(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const kickoff = new FormData(event.currentTarget).get("kickoffAt");
    if (!preview || typeof kickoff !== "string") return;
    await mutate("POST", "/api/playoffs/advance", { category, kickoffAt: new Date(kickoff).toISOString(), pairs: preview.pairs });
    setPreview(null);
  }

  function undo() {
    if (current && window.confirm(`¿Deshacer ${phaseNames[current]}? Se borrarán sus partidos, que aún no comenzaron. Podrás corregir los resultados anteriores y generarla otra vez.`)) {
      setPreview(null);
      void mutate("POST", "/api/playoffs/undo", { category });
    }
  }

  return <div className="admin-form">
    <h3>{category === "MASTER" ? "Master" : "Libre"}</h3>
    {!next && <p>Final generada. Registra el resultado para definir al campeón.</p>}
    {next && !preview && <button type="button" className="admin-button" disabled={busy || loading} onClick={() => void review()}>{loading ? "Revisando…" : `Revisar cruces de ${phaseNames[next]}`}</button>}
    {preview && <form className="admin-phase-preview" onSubmit={(event) => void confirmPhase(event)}>
      <p><strong>Se crearán estos partidos de {phaseNames[preview.phase]}:</strong></p>
      <ol>{preview.names.map(([a, b]) => <li key={`${a}-${b}`}>{a} vs {b}</li>)}</ol>
      <p>Los resultados anteriores de la categoría quedarán cerrados.</p>
      <label>Fecha y hora<input type="datetime-local" name="kickoffAt" required /></label>
      <button className="admin-button" disabled={busy}>{busy ? "Guardando…" : `Confirmar ${phaseNames[preview.phase]}`}</button>
      <button type="button" className="admin-cancel" disabled={busy} onClick={() => setPreview(null)}>Cancelar</button>
    </form>}
    {canUndo && <button type="button" className="admin-delete" disabled={busy} onClick={undo}>Deshacer {phaseNames[current]}</button>}
  </div>;
}
