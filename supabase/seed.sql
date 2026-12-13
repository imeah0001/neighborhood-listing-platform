-- Fictional development records only.
-- Requires a confirmed development Auth user:
-- lab5-owner@example.com

begin;

do $$
begin
  if not exists (
    select 1 from auth.users
    where email = 'lab5-owner@example.com'
  ) then
    raise exception 'Create the Lab 5 owner test account before seeding';
  end if;
end $$;

insert into public.profiles (id, display_name)
select id, 'Fictional Lab 5 Owner'
from auth.users
where email = 'lab5-owner@example.com'
on conflict do nothing;

insert into public.properties
(id, owner_id, title, description, city, rent, status)
select
  '10000000-0000-4000-8000-000000000001',
  id,
  'Maple Court Apartments',
  'Fictional approved apartment listing.',
  'Los Angeles',
  1800,
  'approved'
from auth.users
where email = 'lab5-owner@example.com'
on conflict do nothing;

insert into public.properties
(id, owner_id, title, description, city, rent, status)
select
  '10000000-0000-4000-8000-000000000002',
  id,
  'Oak Street Draft',
  'Fictional unpublished listing for RLS testing.',
  'Los Angeles',
  2100,
  'draft'
from auth.users
where email = 'lab5-owner@example.com'
on conflict do nothing;

insert into public.sponsors
(id, owner_id, name, description, status)
select
  '20000000-0000-4000-8000-000000000001',
  id,
  'Maple Neighborhood Cafe',
  'Fictional local sponsor.',
  'active'
from auth.users
where email = 'lab5-owner@example.com'
on conflict do nothing;

insert into public.property_sponsors
(property_id, sponsor_id)
values (
  '10000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001'
)
on conflict do nothing;

commit;
