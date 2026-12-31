import { Footer } from "@/components/Footer";
import { LiveRefresh } from "@/components/LiveRefresh";
import { MatchCard } from "@/components/MatchCard";
import { PageIntro } from "@/components/PageIntro";
import { SiteHeader } from "@/components/SiteHeader";
import { pageMetadata } from "@/lib/siteMetadata";
import { getMatches } from "@/lib/api";
import { formatLongDay, isMatchToday } from "@/lib/matchPresentation";
import { hasActionToday, splitSchedule } from "@/lib/schedule";
import type { Match } from "@/types";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("Partidos de hoy", "Horarios y marcadores de los partidos de hoy.");

export default async function TodayMatchesPage() {
  const allMatches = (await getMatches()) as Match[];
  const next = splitSchedule(allMatches).upcoming[0];
  // A match still being played after midnight belongs here too.
  const matches = allMatches
    .filter((match) => match.status === "live" || isMatchToday(match))
    .sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt));
  const today = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Lima" }).format(new Date());

  return (
    <div className="site-page">
      <LiveRefresh active={hasActionToday(allMatches)} />
      <SiteHeader active="today" />
      <main>
        <PageIntro eyebrow="Fixture · Copa Atahualpa" title="Partidos de hoy" description="Horarios, marcadores y estado de los encuentros programados para esta fecha." aside={<div className="intro-counter"><strong>{matches.length.toString().padStart(2, "0")}</strong><span>partidos hoy</span></div>} />
        <section className="site-container matches-page-content">
          <div className="section-heading"><div><p className="eyebrow">Agenda del torneo</p><h2>{today}</h2><p>{matches.length ? "Todos los encuentros de hoy, en orden de inicio." : "No hay encuentros registrados para hoy."}</p></div><a className="text-link" href="/matches">Ver próximos partidos <span aria-hidden="true">↗</span></a></div>
          {matches.length ? <div className="match-grid">{matches.map((match) => <MatchCard key={match.id} match={match} />)}</div> : <div className="empty-state"><span className="empty-state__icon" aria-hidden="true">CA</span><h3>Sin partidos para hoy</h3>{next ? <><p>La próxima fecha es el {formatLongDay(next.kickoffAt)}.</p><a className="button button--blue" href="/matches">Ver próximos partidos <span aria-hidden="true">↗</span></a></> : <><p>Las próximas fechas aparecerán cuando se confirmen.</p><a className="button button--blue" href="/matches/previous">Ver resultados <span aria-hidden="true">↗</span></a></>}</div>}
        </section>
      </main>
      <Footer />
    </div>
  );
}
