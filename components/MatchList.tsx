"use client";

import { type ReactNode, useState } from "react";
import { filterMatches, type MatchFilter, workOrder } from "@/lib/adminMatches";
import type { AdminMatch } from "./AdminDashboard";

const noFilter: MatchFilter = { text: "", category: "", status: "" };

export function MatchList({ matches, children }: { matches: AdminMatch[]; children: (match: AdminMatch) => ReactNode }) {
  const [filter, setFilter] = useState(noFilter);
  // Fixed until the filter changes, so a match does not jump away after saving it.
  const [order, setOrder] = useState(() => workOrder(matches));
  const position = new Map(order.map((id, index) => [id, index]));
  const sorted = [...matches].sort((a, b) => (position.get(a.id) ?? -1) - (position.get(b.id) ?? -1));
  const visible = new Set(filterMatches(sorted, filter).map((match) => match.id));

  function change(next: Partial<MatchFilter>) {
    setFilter({ ...filter, ...next });
    setOrder(workOrder(matches));
  }

  return <>
    <div className="admin-filters">
      <label>Buscar<input type="search" value={filter.text} placeholder="Equipo o jornada" onChange={(event) => change({ text: event.target.value })} /></label>
      <label>Categoría<select value={filter.category} onChange={(event) => change({ category: event.target.value as MatchFilter["category"] })}><option value="">Todas</option><option value="MASTER">Master</option><option value="LIBRE">Libre</option></select></label>
      <label>Estado<select value={filter.status} onChange={(event) => change({ status: event.target.value as MatchFilter["status"] })}><option value="">Todos</option><option value="LIVE">En juego</option><option value="PENDING">Programado</option><option value="FINISHED">Finalizado</option></select></label>
    </div>
    <p className="admin-filters__count" role="status">{visible.size} de {matches.length} partidos</p>
    {/* Filtered matches stay mounted, so text being edited is not lost. */}
    <div className="admin-list">{sorted.map((match) => <div key={match.id} hidden={!visible.has(match.id)}>{children(match)}</div>)}</div>
  </>;
}
