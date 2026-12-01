import FilmmakerShell from "@/app/components/FilmmakerShell";

export default function FilmmakerLayout({ children }: { children: React.ReactNode }) {
  return <FilmmakerShell>{children}</FilmmakerShell>;
}
