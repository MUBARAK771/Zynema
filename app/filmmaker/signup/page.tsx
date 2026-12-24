import { Suspense } from "react";
import FilmmakerAuthForm from "@/app/components/FilmmakerAuthForm";

export default function FilmmakerSignupPage() {
  return (
    <Suspense fallback={null}>
      <FilmmakerAuthForm mode="signup" />
    </Suspense>
  );
}
