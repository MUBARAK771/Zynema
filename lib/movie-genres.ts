export const movieGenres = [
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 16, name: "Animation" },
  { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" },
  { id: 18, name: "Drama" },
  { id: 14, name: "Fantasy" },
  { id: 27, name: "Horror" },
  { id: 9648, name: "Mystery" },
  { id: 878, name: "Sci-Fi" },
  { id: 99, name: "Documentary" },
  { id: 10749, name: "Romance" },
  { id: 53, name: "Thriller" },
  { id: 37, name: "Western" },
] as const;

export const movieSortOptions = [
  { value: "popularity.desc", label: "Popularity" },
  { value: "vote_average.desc", label: "Top rated" },
  { value: "primary_release_date.desc", label: "Newest" },
] as const;

export type MovieSort = (typeof movieSortOptions)[number]["value"];

const movieGenreIdsByName = new Map(
  movieGenres.map(({ id, name }) => [name.toLowerCase().replace(/[^a-z0-9]/g, ""), id]),
);

export function parseMovieGenreIds(value: string | string[] | undefined): number[] {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  const validIds = new Set<number>(movieGenres.map(({ id }) => id));
  const selectedIds = new Set<number>();

  for (const item of values) {
    for (const candidate of item.split(",")) {
      const normalized = candidate.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
      const numericId = Number(normalized);
      const id = Number.isSafeInteger(numericId) && validIds.has(numericId)
        ? numericId
        : movieGenreIdsByName.get(normalized);
      if (id !== undefined) {
        selectedIds.add(id);
      }
    }
  }

  return [...selectedIds];
}
