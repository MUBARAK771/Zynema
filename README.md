This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Movie sources and playback

Configure TMDB on the server with either `TMDB_API_KEY` or `TMDB_API_READ_ACCESS_TOKEN`. The search results, movie details, cast and crew, trailers, and official watch-provider links continue to use TMDB.

The movie details page looks up possible Internet Archive matches in the background. It requires a matching title and release year (including TMDB alternative titles) and an explicit, recognized license URL before enabling a file. Public Domain Mark, CC0, CC BY, and CC BY-SA licenses are supported; unrecognized, non-commercial, missing, or conflicting rights are excluded. Attribution is shown when required. An Internet Archive record is not by itself proof that a movie is authorized.

Compatible MP4, WebM, Ogg, and browser-native HLS files can be played in the browser. HLS support varies by browser; unsupported formats display an error and remain downloadable only when their license permits it. Playback and downloads are revalidated against current Internet Archive metadata and use the original provider URL. Zythea does not proxy or store movie files.

No Internet Archive API key is required. Internet Archive availability, file quality, metadata, licensing assertions, CORS behavior, and download links are controlled by that service and may change. TMDB official provider links remain available as legal alternatives when no verified playable source is found.

## TV schedule and My List

The TV schedule is served through `/api/schedule` using TVMaze's country schedule for Nigeria. Use `date=YYYY-MM-DD` to select a date and `days=1` or `days=7` for a single day or a seven-day view. TVMaze only returns listings it has for the selected country, so an empty result means no entries were provided for those dates.

Movies and TV shows can be added to My List from their detail pages. Items are stored in Supabase per authenticated user and protected by Row Level Security. Apply `supabase/migrations/20261117120000_create_watchlist_items.sql` in the Supabase SQL Editor before using the database-backed list.

## Supabase dashboard authentication

Set `NEXT_SUPABASE_URL`, `NEXT_SUPABASE_ANON_KEY`, `APP_URL`, and the server-only `LOGIN_URL` in the dashboard deployment. Set `APP_URL` to `https://app.zythea.site` and `LOGIN_URL` to `https://www.zythea.site/login.html`; the handoff validates the login site's origin. Existing deployments using `NEXT_PUBLIC_LOGIN_URL` are supported as a fallback, but prefer `LOGIN_URL`. Use the anon/publishable key for regular requests. The server-only service-role key is used only for the filmmaker signup provisioning described below.

After login, the HTML app submits a top-level HTTPS form POST to `https://app.zythea.site/api/auth/handoff`. The dashboard validates the submitted Supabase access token with Supabase Auth, compares the returned user ID, then sets a Secure, HttpOnly cookie on the dashboard origin and redirects to a safe dashboard path. The access and refresh tokens are in the POST body, never in a URL. The dashboard refreshes the session server-side and saves rotated tokens back to the cookie.

The HTML app should submit `access_token`, `refresh_token`, `expires_at`, `user_id`, and a same-origin dashboard path in that form. Its browser request must include the login site's `Origin` header; the dashboard rejects other origins. The login page and the dashboard must both be served over HTTPS in production.

## Filmmaker access and video uploads

Apply `supabase/migrations/20261126120000_create_creator_content.sql` first, then `supabase/migrations/20261201090000_filmmaker_accounts.sql`. The second migration restricts video uploads to accounts with a filmmaker profile, enforced by the API and Supabase row-level policies. Viewer accounts must enable filmmaker access before uploading, and the viewer navigation no longer shows an upload link.

Filmmakers use `/filmmaker/signup` to enable filmmaker access on their existing Zythea viewer account, then use `/filmmaker/login` and `/filmmaker/dashboard`. The setup verifies the existing Supabase email/password and adds a `filmmaker_profiles` row for that same `auth.users.id`; it does not create a second Supabase user. Users with an active dashboard session can also enable filmmaker access for that signed-in account. New users should first create a normal Zythea viewer account and confirm its email. Set `SUPABASE_SERVICE_ROLE_KEY` as a server-only Vercel environment variable so the server can assign filmmaker access after verifying the account. Never expose it with a `NEXT_PUBLIC_` prefix or use it in browser code. It is separate from the anon/publishable key used for normal authenticated requests.

Confirmation emails are sent by Supabase Auth, not by the dashboard app. For delivery to public users, configure a custom SMTP provider in Supabase **Authentication → SMTP Settings**, verify the sender/domain with that provider, and make sure email confirmations are enabled under **Authentication → Providers → Email**. Supabase's built-in mailer is for testing: it only sends to project team addresses and is limited to 2 emails per hour. A successful resend API response means Supabase accepted the request; it does not prove that the message reached an inbox. Check the Supabase Auth email logs and the SMTP provider's delivery/bounce logs when messages are missing. Already-confirmed accounts do not receive another signup confirmation; they should sign in.

Filmmakers can upload MP4, WebM, or QuickTime files up to 100 MB from their studio. Files are sent directly to the public Supabase Storage bucket using a signed upload URL. Users can opt in to appear in creator search from viewer-site Settings; email addresses are never included in search results.

The watchlist API uses the user's verified access token and never a service-role key. `watchlist_items` policies require `auth.uid() = user_id` for reads and writes, so a client-supplied user ID cannot access another user's items.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
