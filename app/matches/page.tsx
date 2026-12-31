import { Footer } from "@/components/Footer";
import { LiveRefresh } from "@/components/LiveRefresh";
import { MatchCard } from "@/components/MatchCard";
import { PageIntro } from "@/components/PageIntro";
import { SiteHeader } from "@/components/SiteHeader";
import { pageMetadata } from "@/lib/siteMetadata";
import { getMatches } from "@/lib/api";
import { formatLongDay } from "@/lib/matchPresentation";
import { groupByDay, hasActionToday, parseCategoryFilter, splitSchedule } from "@/lib/schedule";
import type { Match } from "@/types";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("Próximos partidos", "Fechas y horarios de los próximos partidos de Master y Libre.");

const filters = [
  { id: null, label: "Todas", href: "/matches" },
  { id: "master", label: "Master", href: "/matches?category=master" },
  { id: "libre", label: "Libre", href: "/matches?category=libre" },
] as const;

function MatchGroup({ title, matches }: { title: string; matches: Match[] }) {
  return <section>
    <div className="category-heading"><div><span className="category-heading__bar" /><h3>{title}</h3></div><span>{matches.length} {matches.length === 1 ? "partido" : "partidos"}</span></div>
    <div className="match-grid">{matches.map((match) => <MatchCard key={match.id} match={match} />)}</div>
  </section>;
}

export default async function UpcomingMatchesPage({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const category = parseCategoryFilter((await searchParams).category);
  const matches = ((await getMatches()) as Match[]).filter((match) => !category || match.categoryId === category);
  const { live, upcoming, overdue } = splitSchedule(matches);
  const days = groupByDay(upcoming);

  return (
    <div className="site-page">
      <LiveRefresh active={hasActionToday(matches)} />
      <SiteHeader active="upcoming" />
      <main>
        <PageIntro eyebrow="Fixture · Copa Atahualpa" title="Próximos partidos" description="Los encuentros que vienen en Master y Libre, ordenados por fecha." />
        <section className="site-container matches-page-content">
          <div className="section-heading"><div><p className="eyebrow">Agenda del torneo</p><h2>Qué se juega</h2></div>
            <nav className="category-jump" aria-label="Filtrar por categoría">{filters.map((filter) => <a key={filter.label} href={filter.href} aria-current={filter.id === category ? "page" : undefined}>{filter.label}</a>)}</nav>
          </div>
          <div className="results-groups">
            {live.length > 0 && <MatchGroup title="En juego" matches={live} />}
            {days.map((group) => <MatchGroup key={group.day} title={formatLongDay(group.matches[0].kickoffAt)} matches={group.matches} />)}
            {!live.length && !days.length && <div className="empty-state"><h3>Sin partidos programados</h3><p>Las próximas fechas aparecerán aquí cuando se confirmen.</p><a className="button button--blue" href="/matches/previous">Ver resultados <span aria-hidden="true">↗</span></a></div>}
            {overdue.length > 0 && <MatchGroup title="Por confirmar" matches={overdue} />}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
