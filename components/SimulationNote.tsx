export function SimulationNote({ closed }: { closed: boolean }) {
  return <p className="simulation-note"><span aria-hidden="true">ⓘ</span> {closed ? "La fase regular está cerrada; esta tabla usa solo resultados reales." : "Se completan hasta 5 partidos por equipo con resultados simulados. La clasificación a cuartos usa solo partidos reales."}</p>;
}
