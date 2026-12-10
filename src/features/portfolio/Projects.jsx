import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import usePageTitle from "../../design-system/hooks/usePageTitle";
import PageShell from "../../design-system/components/PageShell";
import ProjectCard from "../../design-system/components/ProjectCard";
import EmptyState from "../../design-system/components/EmptyState";
import { gameStudio, searchVisibleProjects, studioGames } from "../../config/project-registry";
import "./projects.css";

function GameCard({ game, lead }) {
  return (
    <a
      href={game.path}
      target="_blank"
      rel="noopener noreferrer"
      className={`studio-game ${lead ? "studio-game-lead" : "studio-game-compact"}`}
      aria-labelledby={`${game.id}-title`}
      aria-describedby={game.accessNote ? `${game.id}-access` : undefined}
    >
      <img src={game.cover} alt="" className="studio-game-cover" />
      <div className="studio-game-copy">
        <p className="mb-2 text-sm font-medium text-amber-200">{game.genre}</p>
        <h3 id={`${game.id}-title`} className="font-bold leading-tight tracking-tight text-white">
          {game.label}
        </h3>
        <p className="mt-2 leading-snug text-zinc-300">{game.description}</p>
        {game.accessNote && (
          <p id={`${game.id}-access`} className="mt-2 text-sm text-zinc-400">{game.accessNote}</p>
        )}
      </div>
    </a>
  );
}

export default function Projects() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  usePageTitle(
    "Projects — Thomas Starks",
    "Browse the BillSWEEZY Games catalog and selected education and communication apps by Thomas Starks.",
  );

  const matches = searchVisibleProjects(query);
  const games = matches.includes(gameStudio)
    ? studioGames
    : studioGames.filter((game) => matches.includes(game));
  const apps = filter === "All"
    ? matches.filter((project) => project !== gameStudio && !studioGames.includes(project))
    : [];
  const fullGallery = games.length === studioGames.length;

  return (
    <PageShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5 border-b border-zinc-800 pb-6">
        <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">Projects</h1>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <div role="group" aria-label="Project filters" className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-1">
            {["All", "Games"].map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  filter === name ? "bg-zinc-700 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="relative min-w-40 flex-1 sm:w-52">
            <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              aria-label="Search projects"
              placeholder="Search projects…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>
        </div>
      </div>

      {games.length > 0 && (
        <section aria-labelledby="studio-heading" className="mb-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="studio-heading" className="text-3xl font-semibold tracking-tight text-white">
                {gameStudio.label}
              </h2>
              <p className="mt-2 max-w-xl leading-relaxed text-zinc-400">{gameStudio.description}</p>
            </div>
            <a
              href={gameStudio.path}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded text-sm font-medium text-sky-300 hover:text-sky-200 hover:underline"
            >
              billsweezygames.com <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
          <div className={`studio-gallery ${fullGallery ? "studio-gallery-full" : ""}`}>
            {games.map((game, index) => (
              <GameCard key={game.id} game={game} lead={fullGallery && index === 0} />
            ))}
          </div>
        </section>
      )}

      {apps.length > 0 && (
        <section aria-labelledby="apps-heading">
          <h2 id="apps-heading" className="mb-5 text-2xl font-semibold tracking-tight text-white">
            Web applications
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {apps.map((project) => <ProjectCard key={project.id} project={project} />)}
          </div>
        </section>
      )}

      {!games.length && !apps.length && (
        <EmptyState title="No matches" description="Try another title, genre, or technology." />
      )}
    </PageShell>
  );
}
