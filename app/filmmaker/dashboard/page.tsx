import Link from "next/link";
import { redirect } from "next/navigation";
import { Clapperboard, Eye, Upload } from "lucide-react";
import { getRequestSession } from "@/lib/auth";
import { getFilmmakerProfile, getCreatorVideos, getPublicVideoUrl } from "@/lib/user-content";

export default async function FilmmakerDashboardPage() {
  const session = await getRequestSession();
  if (!session) redirect("/filmmaker/access");
  if (!(await getFilmmakerProfile(session.user.id, session.session.access_token))) {
    redirect("/filmmaker/login?account=regular");
  }

  const videos = await getCreatorVideos(session.user.id, session.session.access_token);
  const displayName = session.user.name || session.user.email?.split("@")[0] || "Filmmaker";

  return (
    <main className="mx-auto max-w-6xl p-4 pb-24 sm:p-6 md:pb-8">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#ff765c]">Filmmaker Studio</p>
          <h1 className="mt-2 text-3xl font-bold text-white">Welcome, {displayName}</h1>
          <p className="mt-2 text-sm text-zinc-400">Manage your published work and share your next film.</p>
        </div>
        <Link
          href="/filmmaker/upload"
          className="inline-flex items-center gap-2 rounded-lg bg-[#f04427] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ff6040]"
        >
          <Upload size={16} />
          Upload video
        </Link>
      </header>

      <section className="mt-7 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#292b30] bg-[#15171a] p-5">
          <p className="flex items-center gap-2 text-sm text-zinc-400">
            <Clapperboard size={16} className="text-[#ff765c]" />
            Published videos
          </p>
          <p className="mt-3 text-3xl font-bold text-white">{videos.length}</p>
        </div>
        <div className="rounded-xl border border-[#292b30] bg-[#15171a] p-5">
          <Link href={`/creators/${session.user.id}`} className="inline-flex items-center gap-2 text-sm text-zinc-300 hover:text-white">
            <Eye size={16} className="text-[#ff765c]" />
            View your public channel
          </Link>
          <p className="mt-3 text-xs leading-5 text-zinc-500">
            Your channel lists your published videos. Manage whether it appears in search from viewer-site Settings.
          </p>
        </div>
      </section>

      <section className="mt-9" aria-labelledby="published-videos-title">
        <div className="mb-4 flex items-center justify-between border-b border-[#25262a] pb-3">
          <h2 id="published-videos-title" className="text-xl font-bold text-white">Your videos</h2>
          <Link href="/filmmaker/upload" className="text-sm text-[#ff765c] hover:text-white">
            Upload new
          </Link>
        </div>
        {videos.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.map((video) => (
              <article key={video.id} className="overflow-hidden rounded-xl border border-[#292b30] bg-[#15171a]">
                <video
                  controls
                  preload="metadata"
                  className="aspect-video w-full bg-black"
                  src={getPublicVideoUrl(video.object_path)}
                >
                  Your browser does not support embedded video.
                </video>
                <div className="p-4">
                  <h3 className="font-semibold text-white">{video.title}</h3>
                  {video.description ? (
                    <p className="mt-2 line-clamp-3 text-sm text-zinc-400">{video.description}</p>
                  ) : null}
                  <p className="mt-3 text-xs text-zinc-500">
                    Published {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(video.created_at))}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#34363a] p-10 text-center">
            <Clapperboard size={28} className="mx-auto text-zinc-600" />
            <p className="mt-3 font-semibold text-white">Your studio is ready</p>
            <p className="mt-1 text-sm text-zinc-500">Upload your first video to get started.</p>
            <Link href="/filmmaker/upload" className="mt-4 inline-flex text-sm font-semibold text-[#ff765c] hover:text-white">
              Upload a video
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
