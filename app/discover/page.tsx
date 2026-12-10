import Link from "next/link";
import { ArrowRight, ArrowUpDown, LayoutGrid, List } from "lucide-react";
import Filters, { ActiveFilterPills } from "../components/Filter";
import { getMovies, getRegionalMovies, type Movie } from "@/lib/tmdb";
import ShowCard from "../components/ShowCard";
import Pagination from "../components/Pagination";
import { getRequestSession } from "@/lib/auth";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams?: Promise<{
    page?: string;
    country?: string;
    originalLanguage?: string;
  }>;
}) {
  const params = (await searchParams) ?? {};
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isNaN(requestedPage) ? 1 : Math.min(Math.max(requestedPage, 1), 10);
  const country = params.country === "NG" || params.country === "IN" ? params.country : undefined;
  const originalLanguage =
    country === "IN" && params.originalLanguage === "hi" ? "hi" : undefined;
  const session = await getRequestSession();
  const language = session?.user.language ?? "en-US";
  const title =
    country === "NG" ? "Nollywood movies" :
      country === "IN" && originalLanguage === "hi" ? "Bollywood movies" :
        country === "IN" ? "Indian movies" : "Discover";
  const query = {
    ...(country ? { country } : {}),
    ...(originalLanguage ? { originalLanguage } : {}),
  };
  const movieRequest = country
    ? getRegionalMovies(country, page, language, originalLanguage)
    : getMovies(page, language);
  const nollywoodRequest = country ? Promise.resolve(undefined) : getRegionalMovies("NG", 1, language);
  const [movieResult, nollywoodResult] = await Promise.allSettled([movieRequest, nollywoodRequest]);
  let movies: Movie[] = [];
  let totalPages = 1;
  let loadError: string | null = null;
  let nollywoodMovies: Movie[] = [];
  let nollywoodError = false;
  if (movieResult.status === "fulfilled") {
    movies = movieResult.value.movies;
    totalPages = movieResult.value.totalPages;
  } else {
    loadError = movieResult.reason instanceof Error ? movieResult.reason.message : "Unable to load movies";
  }
  if (nollywoodResult.status === "fulfilled") {
    nollywoodMovies = nollywoodResult.value?.movies ?? [];
  } else {
    nollywoodError = true;
    console.error("Nollywood movies could not be loaded on Discover.", nollywoodResult.reason);
  }

  return (
    <div className="flex min-h-screen">
      <Filters />

      <main className="flex-1 min-w-0 px-4 py-5 lg:px-6">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h1 className="text-2xl font-bold">{title}</h1>

            <p className="text-sm text-muted mt-1">
              {loadError ? "Movie discovery is temporarily unavailable" : `Found ${movies.length} movies matching your criteria`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 bg-base-panel border border-[#242529] rounded-lg px-3 py-2 text-sm text-zinc-300">
              <ArrowUpDown size={14} />
              Popularity
            </button>

            <div className="flex items-center bg-base-panel border border-[#242529] rounded-lg p-1">
              <button className="p-1.5 rounded-md bg-base-panelBorder">
                <LayoutGrid size={16} />
              </button>

              <button className="p-1.5 rounded-md text-muted">
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <ActiveFilterPills />
        </div>

        {!country ? (
          <section className="mb-9" aria-labelledby="nollywood-movies-title">
            <div className="mb-4 flex items-end justify-between border-b border-[#25262a] pb-3">
              <h2 id="nollywood-movies-title" className="text-lg font-bold sm:text-xl">
                Nollywood movies
              </h2>
              <Link
                href="/discover?country=NG"
                className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
              >
                Browse all <ArrowRight size={13} />
              </Link>
            </div>
            {nollywoodError ? (
              <p className="rounded-lg border border-[#242529] bg-base-card p-4 text-sm text-zinc-400">
                Nollywood movies are temporarily unavailable. Try again shortly.
              </p>
            ) : nollywoodMovies.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                {nollywoodMovies.slice(0, 10).map((movie, index) => (
                  <ShowCard key={movie.id} show={movie} priority={index === 0} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-500">No Nollywood movies are available right now.</p>
            )}
          </section>
        ) : null}

        {!country ? (
          <h2 className="mb-4 text-lg font-bold sm:text-xl">Other popular movies</h2>
        ) : null}

        {loadError ? (
          <div className="mt-8 rounded-lg border border-[#242529] bg-base-card p-6 text-sm text-zinc-400">
            {loadError.includes("401")
              ? "TMDB rejected the API credential. Replace TMDB_API_KEY or TMDB_API_READ_ACCESS_TOKEN in .env, then restart the dev server."
              : loadError.includes("connect") || loadError.includes("aborted")
                ? "We could not connect to TMDB right now. Check your network connection or try again shortly."
                : "TMDB could not load movies right now. Try again shortly."}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {movies.map((movie, index) => (
              <ShowCard
                key={movie.id}
                show={movie}
                priority={country !== undefined && index === 0}
              />
            ))}
          </div>
        )}

        <Pagination currentPage={page} totalPages={totalPages} query={query} />
      </main>
    </div>
  );
}
