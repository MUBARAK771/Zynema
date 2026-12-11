"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  ChevronDown,
  LayoutGrid,
  List,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import {
  movieGenres,
  movieSortOptions,
  parseMovieGenreIds,
} from "@/lib/movie-genres";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const contentId = `filter-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section className="border-b border-[#242529] py-5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between text-xs font-semibold tracking-wide text-zinc-400"
      >
        {title}
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={`transition-transform ${open ? "" : "-rotate-90"}`}
        />
      </button>
      {open ? <div id={contentId} className="mt-3">{children}</div> : null}
    </section>
  );
}

function updateDiscoverUrl(
  router: ReturnType<typeof useRouter>,
  currentSearch: string,
  update: (params: URLSearchParams) => void,
  replace = false,
) {
  const params = new URLSearchParams(currentSearch);
  update(params);
  params.delete("page");
  const query = params.toString();
  const url = query ? `/discover?${query}` : "/discover";
  if (replace) router.replace(url, { scroll: false });
  else router.push(url, { scroll: false });
}

function getMinRating(search: URLSearchParams): number {
  const value = Number(search.get("minRating"));
  return Number.isFinite(value) && value >= 0 && value <= 10 ? value : 0;
}

export default function Filters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.toString();
  const selectedGenresFromUrl = parseMovieGenreIds(searchParams.getAll("genre"));
  const minRatingFromUrl = getMinRating(searchParams);
  const [selectedGenreIds, setSelectedGenreIds] = useState(selectedGenresFromUrl);
  const [minRating, setMinRating] = useState(minRatingFromUrl);

  useEffect(() => {
    setSelectedGenreIds(parseMovieGenreIds(new URLSearchParams(currentSearch).getAll("genre")));
    setMinRating(minRatingFromUrl);
  }, [currentSearch, minRatingFromUrl]);

  function toggleGenre(genreId: number, checked: boolean) {
    const ids = new Set(selectedGenreIds);
    if (checked) ids.add(genreId);
    else ids.delete(genreId);

    const nextGenreIds = [...ids];
    setSelectedGenreIds(nextGenreIds);
    updateDiscoverUrl(router, currentSearch, (params) => {
      if (nextGenreIds.length) params.set("genre", nextGenreIds.join(","));
      else params.delete("genre");
    });
  }

  function applyMinRating(value: number) {
    updateDiscoverUrl(router, currentSearch, (params) => {
      if (value > 0) params.set("minRating", value.toFixed(1));
      else params.delete("minRating");
    }, true);
  }

  function resetFilters() {
    setSelectedGenreIds([]);
    setMinRating(0);
    updateDiscoverUrl(router, currentSearch, (params) => {
      params.delete("genre");
      params.delete("minRating");
    });
  }

  return (
    <aside className="w-full shrink-0 border-b border-[#242529] lg:w-[270px] lg:border-b-0 lg:border-r">
      <details open className="group lg:contents">
        <summary className="cursor-pointer list-none px-4 py-4 text-base font-semibold lg:hidden">
          Filters
        </summary>
        <div className="px-4 pb-4 lg:px-5 lg:py-5">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="hidden items-center gap-2 text-base font-semibold lg:flex">
              <SlidersHorizontal size={16} className="text-accent" aria-hidden="true" />
              Filters
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              disabled={selectedGenreIds.length === 0 && minRatingFromUrl === 0}
              className="ml-auto text-xs text-muted hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset
            </button>
          </div>

          <Section title="GENRES">
            <div className="space-y-2.5">
              {movieGenres.map(({ id, name }) => (
                <label
                  key={id}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-zinc-300"
                >
                  <input
                    type="checkbox"
                          checked={selectedGenreIds.includes(id)}
                    onChange={(event) => toggleGenre(id, event.currentTarget.checked)}
                    className="h-4 w-4 rounded border-zinc-600 accent-[#FF3D00]"
                  />
                  {name}
                </label>
              ))}
            </div>
          </Section>

          <Section title="MINIMUM RATING">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-accent">
                {minRating === 0 ? "Any rating" : `${minRating.toFixed(1)}+`}
              </span>
              <Star size={14} className="fill-accent text-accent" aria-hidden="true" />
            </div>
            <input
              aria-label="Minimum movie rating"
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={minRating}
              onChange={(event) => setMinRating(Number(event.currentTarget.value))}
              onPointerUp={(event) => applyMinRating(Number(event.currentTarget.value))}
              onKeyUp={(event) => applyMinRating(Number(event.currentTarget.value))}
              style={{ ["--fill" as string]: `${(minRating / 10) * 100}%` }}
              className="range-accent w-full"
            />
            <div className="mt-1 flex justify-between text-[11px] text-muted">
              <span>0.0</span>
              <span>5.0</span>
              <span>10.0</span>
            </div>
          </Section>
        </div>
      </details>
    </aside>
  );
}

export function SortControl() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.toString();
  const sortBy =
    movieSortOptions.find(({ value }) => value === searchParams.get("sort"))?.value ??
    movieSortOptions[0].value;

  return (
    <label className="flex items-center gap-2 rounded-lg border border-[#242529] bg-base-panel px-3 text-sm text-zinc-300">
      <ArrowUpDown size={14} aria-hidden="true" />
      <span className="sr-only">Sort movies</span>
      <select
        value={sortBy}
        onChange={(event) =>
          updateDiscoverUrl(router, currentSearch, (params) => {
            params.set("sort", event.currentTarget.value);
          })
        }
        className="bg-transparent py-2 outline-none"
      >
        {movieSortOptions.map(({ value, label }) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
    </label>
  );
}

export function ViewModeControl() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.toString();
  const view = searchParams.get("view") === "list" ? "list" : "grid";

  function setView(nextView: "grid" | "list") {
    updateDiscoverUrl(router, currentSearch, (params) => {
      if (nextView === "grid") params.delete("view");
      else params.set("view", nextView);
    });
  }

  return (
    <div className="flex items-center rounded-lg border border-[#242529] bg-base-panel p-1">
      <button
        type="button"
        aria-label="Grid view"
        aria-pressed={view === "grid"}
        onClick={() => setView("grid")}
        className={`rounded-md p-1.5 ${view === "grid" ? "bg-base-panelBorder" : "text-muted"}`}
      >
        <LayoutGrid size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="List view"
        aria-pressed={view === "list"}
        onClick={() => setView("list")}
        className={`rounded-md p-1.5 ${view === "list" ? "bg-base-panelBorder" : "text-muted"}`}
      >
        <List size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ActiveFilterPills() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.toString();
  const genreIds = parseMovieGenreIds(searchParams.getAll("genre"));
  const minRating = getMinRating(searchParams);
  const country = searchParams.get("country");
  const countryName =
    country === "NG"
      ? "Nigeria"
      : country === "IN" && searchParams.get("originalLanguage") === "hi"
        ? "Bollywood"
        : country === "IN"
          ? "India"
          : null;
  const activeGenres = movieGenres.filter(({ id }) => genreIds.includes(id));

  if (!activeGenres.length && minRating === 0 && !countryName) return null;

  function removeGenre(genreId: number) {
    updateDiscoverUrl(router, currentSearch, (params) => {
      const ids = genreIds.filter((id) => id !== genreId);
      if (ids.length) params.set("genre", ids.join(","));
      else params.delete("genre");
    });
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs tracking-wide text-muted">ACTIVE FILTERS:</span>
      {countryName ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/15 py-1 pl-3 pr-2 text-xs text-accent">
          {countryName}
          <button
            type="button"
            aria-label={`Remove ${countryName} filter`}
            onClick={() => updateDiscoverUrl(router, currentSearch, (params) => {
              params.delete("country");
              params.delete("originalLanguage");
            })}
            className="hover:text-white"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </span>
      ) : null}
      {activeGenres.map(({ id, name }) => (
        <span
          key={id}
          className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/15 py-1 pl-3 pr-2 text-xs text-accent"
        >
          {name}
          <button
            type="button"
            aria-label={`Remove ${name} filter`}
            onClick={() => removeGenre(id)}
            className="hover:text-white"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </span>
      ))}
      {minRating > 0 ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/15 py-1 pl-3 pr-2 text-xs text-accent">
          Rating {minRating.toFixed(1)}+
          <button
            type="button"
            aria-label="Remove minimum rating filter"
            onClick={() => updateDiscoverUrl(router, currentSearch, (params) => {
              params.delete("minRating");
            })}
            className="hover:text-white"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </span>
      ) : null}
      <button
        type="button"
        onClick={() => router.push("/discover", { scroll: false })}
        className="ml-1 text-xs text-muted hover:text-white"
      >
        Clear All
      </button>
    </div>
  );
}
