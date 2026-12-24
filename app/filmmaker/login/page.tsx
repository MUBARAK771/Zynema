import { Suspense } from "react";
import FilmmakerAuthForm from "@/app/components/FilmmakerAuthForm";

export default function FilmmakerLoginPage() {
  return (
    <Suspense fallback={null}>
      <FilmmakerAuthForm mode="login" />
    </Suspense>
  );
}
