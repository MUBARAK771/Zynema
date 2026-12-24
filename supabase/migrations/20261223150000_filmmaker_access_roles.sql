do $$
begin
  create type public.zythea_role as enum (
    'viewer',
    'filmmaker',
    'reviewer',
    'admin',
    'super_admin'
  );
exception when duplicate_object then
  null;
end $$;

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.zythea_role not null default 'viewer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

drop policy if exists "Users can read their own role" on public.user_roles;
create policy "Users can read their own role"
  on public.user_roles for select
  to authenticated
  using (auth.uid() = user_id);

revoke insert, update, delete on public.user_roles from authenticated;
grant select on public.user_roles to authenticated;

create table if not exists public.filmmaker_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 80),
  professional_email text not null,
  status text not null default 'pending'
    check (status in ('pending', 'under_review', 'approved', 'rejected', 'suspended')),
  review_notes text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.filmmaker_applications enable row level security;

drop policy if exists "Users can read their own filmmaker application" on public.filmmaker_applications;
create policy "Users can read their own filmmaker application"
  on public.filmmaker_applications for select
  to authenticated
  using (auth.uid() = user_id);

revoke insert, update, delete on public.filmmaker_applications from authenticated;
grant select on public.filmmaker_applications to authenticated;

grant all on public.user_roles, public.filmmaker_applications to service_role;
