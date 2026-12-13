begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 150),
  description text not null,
  city text not null,
  rent numeric(10,2) not null check (rent >= 0),
  status text not null default 'draft'
    check (status in ('draft','submitted','pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 150),
  description text not null,
  status text not null default 'draft'
    check (status in ('draft','pending','active','inactive','rejected')),
  created_at timestamptz not null default now()
);

create table public.property_sponsors (
  property_id uuid not null references public.properties(id) on delete cascade,
  sponsor_id uuid not null references public.sponsors(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (property_id, sponsor_id)
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  message text not null check (length(trim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index properties_owner_idx on public.properties(owner_id);
create index sponsors_owner_idx on public.sponsors(owner_id);
create index inquiries_user_idx on public.inquiries(user_id);
create index inquiries_property_idx on public.inquiries(property_id);

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.sponsors enable row level security;
alter table public.property_sponsors enable row level security;
alter table public.inquiries enable row level security;

revoke all on public.profiles, public.properties, public.sponsors,
  public.property_sponsors, public.inquiries from public, anon, authenticated;

grant select on public.properties, public.sponsors,
  public.property_sponsors to anon, authenticated;

grant insert, update, delete on public.properties,
  public.sponsors to authenticated;

grant select, insert on public.profiles to authenticated;
grant update(display_name) on public.profiles to authenticated;
grant select, insert on public.inquiries to authenticated;

grant all on public.profiles, public.properties, public.sponsors,
  public.property_sponsors, public.inquiries to service_role;

create policy properties_public_read
on public.properties for select
to anon, authenticated
using (status = 'approved');

create policy properties_owner_read
on public.properties for select
to authenticated
using (owner_id = (select auth.uid()));

create policy properties_owner_insert
on public.properties for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and status = 'draft'
);

create policy properties_owner_update
on public.properties for update
to authenticated
using (
  owner_id = (select auth.uid())
  and status <> 'approved'
)
with check (
  owner_id = (select auth.uid())
  and status in ('draft','submitted')
);

create policy properties_owner_delete
on public.properties for delete
to authenticated
using (
  owner_id = (select auth.uid())
  and status in ('draft','rejected')
);

create policy sponsors_public_read
on public.sponsors for select
to anon, authenticated
using (status = 'active');

create policy sponsors_owner_read
on public.sponsors for select
to authenticated
using (owner_id = (select auth.uid()));

create policy sponsors_owner_insert
on public.sponsors for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and status = 'draft'
);

create policy sponsors_owner_update
on public.sponsors for update
to authenticated
using (
  owner_id = (select auth.uid())
  and status <> 'active'
)
with check (
  owner_id = (select auth.uid())
  and status in ('draft','pending')
);

create policy sponsors_owner_delete
on public.sponsors for delete
to authenticated
using (
  owner_id = (select auth.uid())
  and status in ('draft','rejected')
);

create policy property_sponsors_public_read
on public.property_sponsors for select
to anon, authenticated
using (
  exists (
    select 1 from public.properties p
    where p.id = property_id and p.status = 'approved'
  )
  and exists (
    select 1 from public.sponsors s
    where s.id = sponsor_id and s.status = 'active'
  )
);

create policy profiles_self_read
on public.profiles for select
to authenticated
using (id = (select auth.uid()));

create policy profiles_self_insert
on public.profiles for insert
to authenticated
with check (id = (select auth.uid()));

create policy profiles_self_update
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy inquiries_self_read
on public.inquiries for select
to authenticated
using (user_id = (select auth.uid()));

create policy inquiries_self_insert
on public.inquiries for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.properties p
    where p.id = property_id and p.status = 'approved'
  )
);

commit;
