import { redirect } from "next/navigation";
import { Clapperboard } from "lucide-react";
import UploadVideoForm from "@/app/components/UploadVideoForm";
import { getRequestSession } from "@/lib/auth";
import { getFilmmakerProfile } from "@/lib/user-content";

export default async function FilmmakerUploadPage() {
  const session = await getRequestSession();
  if (!session) redirect("/filmmaker/login");
  if (!(await getFilmmakerProfile(session.user.id, session.session.access_token))) {
    redirect("/filmmaker/login?account=regular");
  }

  return (
    <main className="mx-auto min-h-full max-w-3xl p-4 pb-24 sm:p-6 md:pb-8">
      <header className="mb-6">
        <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-[0.2em] text-[#ff765c]">
          <Clapperboard size={17} />
          Creator studio
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">Upload a video</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Upload original work you have rights to publish. Published videos are public.
        </p>
      </header>
      <UploadVideoForm />
    </main>
  );
}
