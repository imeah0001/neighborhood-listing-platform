BEGIN;

ALTER TABLE public.properties
ADD CHECK (length(title) <= 150),
ADD CHECK (length(trim(description)) >= 1 AND length(description) <= 2000),
ADD CHECK (length(trim(city)) >= 1 AND length(city) <= 100);

ALTER TABLE public.sponsors
ADD CHECK (length(name) <= 150),
ADD CHECK (length(trim(description)) >= 1 AND length(description) <= 2000);

REVOKE UPDATE ON public.properties, public.sponsors FROM authenticated;

GRANT UPDATE (title, description, city, rent, status)
ON public.properties TO authenticated;

GRANT UPDATE (name, description, status)
ON public.sponsors TO authenticated;

REVOKE SELECT ON public.properties, public.sponsors FROM anon;

GRANT SELECT (id, title, description, city, rent, status, created_at)
ON public.properties TO anon;

GRANT SELECT (id, name, description, status, created_at)
ON public.sponsors TO anon;

DROP POLICY properties_owner_update ON public.properties;

CREATE POLICY properties_owner_update
ON public.properties FOR UPDATE TO authenticated
USING (owner_id = (SELECT auth.uid()) AND status = 'draft')
WITH CHECK (owner_id = (SELECT auth.uid()) AND status IN ('draft', 'submitted'));

DROP POLICY sponsors_owner_update ON public.sponsors;

CREATE POLICY sponsors_owner_update
ON public.sponsors FOR UPDATE TO authenticated
USING (owner_id = (SELECT auth.uid()) AND status = 'draft')
WITH CHECK (owner_id = (SELECT auth.uid()) AND status IN ('draft', 'pending'));

COMMIT;
