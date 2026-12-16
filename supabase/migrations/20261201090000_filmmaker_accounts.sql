create table if not exists public.filmmaker_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.filmmaker_profiles enable row level security;

drop policy if exists "Filmmakers can read their own access" on public.filmmaker_profiles;
create policy "Filmmakers can read their own access"
  on public.filmmaker_profiles for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.filmmaker_profiles from anon, authenticated;
grant select on public.filmmaker_profiles to authenticated;
grant all on public.filmmaker_profiles, public.creator_profiles, public.videos to service_role;

drop policy if exists "Users can upload their own videos" on public.videos;
drop policy if exists "Filmmakers can upload their own videos" on public.videos;
create policy "Filmmakers can upload their own videos"
  on public.videos for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.filmmaker_profiles
      where filmmaker_profiles.user_id = auth.uid()
    )
  );

drop policy if exists "Users can remove their own videos" on public.videos;
drop policy if exists "Filmmakers can remove their own videos" on public.videos;
create policy "Filmmakers can remove their own videos"
  on public.videos for delete
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.filmmaker_profiles
      where filmmaker_profiles.user_id = auth.uid()
    )
  );

drop policy if exists "Users can upload videos to their own folder" on storage.objects;
drop policy if exists "Filmmakers can upload videos to their own folder" on storage.objects;
create policy "Filmmakers can upload videos to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'user-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1
      from public.filmmaker_profiles
      where filmmaker_profiles.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete videos from their own folder" on storage.objects;
drop policy if exists "Filmmakers can delete videos from their own folder" on storage.objects;
create policy "Filmmakers can delete videos from their own folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'user-videos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1
      from public.filmmaker_profiles
      where filmmaker_profiles.user_id = auth.uid()
    )
  );
