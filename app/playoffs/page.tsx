import { Footer } from "@/components/Footer";
import { PageIntro } from "@/components/PageIntro";
import { PlayoffBracket } from "@/components/PlayoffBracket";
import { SiteHeader } from "@/components/SiteHeader";
import { getActiveSeason } from "@/lib/season";
import { getMatches, getTeams } from "@/lib/api";
import { firstPhase } from "@/lib/playoffs";
import type { Match } from "@/types";

export const dynamic = "force-dynamic";

export default async function PlayoffsPage() {
  const [season, matches, teams] = await Promise.all([getActiveSeason(), getMatches(), getTeams()]);
  const directSemis = (["master", "libre"] as const).filter((category) => firstPhase(teams.filter((team) => team.categoryId === category).length) === "SEMI_FINAL");
  return <div className="site-page"><SiteHeader active="playoffs" /><main><PageIntro eyebrow={`Temporada ${season.name}`} title="Fase eliminatoria" description="Con ocho o más equipos, los ocho mejores juegan cuartos; con menos, los cuatro mejores van directo a semifinales. Los empates se definen por penales." /><section className="site-container standings-page-content"><PlayoffBracket matches={matches as Match[]} directSemis={directSemis} /></section></main><Footer /></div>;
}
