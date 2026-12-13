BEGIN;

ALTER TABLE public.properties
ADD COLUMN zip_code text
CHECK (zip_code ~ '^[0-9]{5}$');

GRANT SELECT (zip_code) ON public.properties TO anon;

CREATE TABLE public.sponsor_campaigns (
    sponsor_id uuid PRIMARY KEY
        REFERENCES public.sponsors(id) ON DELETE CASCADE,
    status text NOT NULL
        CHECK (status IN ('approved','pending','rejected')),
    active boolean NOT NULL DEFAULT false,
    zip_code text NOT NULL
        CHECK (zip_code ~ '^[0-9]{5}$'),
    placement text NOT NULL DEFAULT 'property-card',
    tier text NOT NULL
        CHECK (tier IN ('Silver','Gold','Platinum')),
    start_date date NOT NULL,
    end_date date NOT NULL,
    destination_url text NOT NULL,
    daily_cap integer NOT NULL DEFAULT 500
        CHECK (daily_cap > 0),
    CHECK (end_date >= start_date)
);

CREATE TABLE public.sponsor_zip_neighbors (
    property_zip text NOT NULL,
    sponsor_zip text NOT NULL,
    distance_miles numeric NOT NULL
        CHECK (distance_miles > 0),
    PRIMARY KEY (property_zip, sponsor_zip)
);

CREATE TABLE public.sponsor_impressions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sponsor_id uuid NOT NULL
        REFERENCES public.sponsor_campaigns(sponsor_id),
    placement text NOT NULL,
    property_zip text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.sponsor_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_zip_neighbors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_impressions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.sponsor_campaigns,
    public.sponsor_zip_neighbors,
    public.sponsor_impressions
FROM PUBLIC, anon, authenticated;

GRANT ALL ON public.sponsor_campaigns,
    public.sponsor_zip_neighbors,
    public.sponsor_impressions TO service_role;

UPDATE public.properties
SET zip_code = '90032'
WHERE id = '10000000-0000-4000-8000-000000000001';

INSERT INTO public.properties
(id, owner_id, title, description, city, rent, status, zip_code)
SELECT
    v.id::uuid, u.id, v.title,
    'Fictional Lab 6 demonstration listing.',
    'Los Angeles', v.rent, 'approved', v.zip
FROM auth.users u
CROSS JOIN (VALUES
    ('10000000-0000-4000-8000-000000000003',
     'Cedar Park Apartments', 1950, '90031'),
    ('10000000-0000-4000-8000-000000000004',
     'Sunset Garden Apartments', 2050, '90063')
) AS v(id, title, rent, zip)
WHERE u.email = 'lab5-owner@example.com';

INSERT INTO public.sponsors
(id, owner_id, name, description, status)
SELECT
    ('30000000-0000-4000-8000-' ||
     lpad(v.n::text,12,'0'))::uuid,
    u.id, v.name,
    'Fictional neighborhood sponsor.',
    'active'
FROM auth.users u
CROSS JOIN (VALUES
    (1,'Maple Coffee'),
    (2,'Eastside Market'),
    (3,'Cedar Bookshop'),
    (4,'Lincoln Bicycle Shop'),
    (5,'Sunset Bakery'),
    (6,'Neighborhood Flower Shop')
) AS v(n,name)
WHERE u.email = 'lab5-owner@example.com';

INSERT INTO public.sponsor_campaigns
(sponsor_id,status,active,zip_code,tier,
 start_date,end_date,destination_url)
SELECT
    ('30000000-0000-4000-8000-' ||
     lpad(n::text,12,'0'))::uuid,
    approval,true,zip,tier,
    DATE '2026-01-01',DATE '2030-12-31',
    'https://example.com/' || slug
FROM (VALUES
    (1,'approved','90032','Silver','maple-coffee'),
    (2,'approved','90032','Gold','eastside-market'),
    (3,'approved','90031','Gold','cedar-bookshop'),
    (4,'pending','90031','Platinum','lincoln-bicycles'),
    (5,'approved','90063','Gold','sunset-bakery'),
    (6,'approved','90063','Silver','flower-shop')
) AS v(n,approval,zip,tier,slug);

-- Fictional proximity fixtures, not measured geography.
INSERT INTO public.sponsor_zip_neighbors VALUES
('90032','90031',1.2),
('90031','90032',1.2),
('90032','90063',0.8),
('90063','90032',0.8),
('90031','90063',1.5),
('90063','90031',1.5);

CREATE FUNCTION public.lab6_eligible_sponsors(
    p_property_id uuid,
    p_placement text
)
RETURNS TABLE (
    sponsor_id uuid,
    name text,
    description text,
    tier text,
    destination_url text,
    exact_zip boolean,
    distance_miles numeric,
    impressions bigint,
    daily_cap integer
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        s.id,s.name,s.description,c.tier,
        c.destination_url,
        c.zip_code = p.zip_code,
        CASE WHEN c.zip_code = p.zip_code
            THEN 0 ELSE z.distance_miles END,
        i.total,c.daily_cap
    FROM public.properties p
    CROSS JOIN public.sponsor_campaigns c
    JOIN public.sponsors s ON s.id = c.sponsor_id
    LEFT JOIN public.sponsor_zip_neighbors z
        ON z.property_zip = p.zip_code
        AND z.sponsor_zip = c.zip_code
    CROSS JOIN LATERAL (
        SELECT count(*) AS total
        FROM public.sponsor_impressions e
        WHERE e.sponsor_id = c.sponsor_id
        AND e.created_at >= date_trunc('day',now(),'UTC')
    ) i
    WHERE p.id = p_property_id
    AND p.status = 'approved'
    AND s.status = 'active'
    AND c.status = 'approved'
    AND c.active = true
    AND c.placement = p_placement
    AND CURRENT_DATE BETWEEN c.start_date AND c.end_date
    AND (
        c.zip_code = p.zip_code
        OR z.distance_miles <= 2
    )
    AND i.total < c.daily_cap;
$$;

REVOKE ALL ON FUNCTION
public.lab6_eligible_sponsors(uuid,text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
public.lab6_eligible_sponsors(uuid,text)
TO anon,authenticated;

CREATE FUNCTION public.lab6_record_impression(
    p_property_id uuid,
    p_sponsor_id uuid,
    p_placement text
)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM 1 FROM public.sponsor_campaigns c
    WHERE c.sponsor_id = p_sponsor_id
    FOR UPDATE;

    IF NOT EXISTS (
        SELECT 1
        FROM public.lab6_eligible_sponsors(
            p_property_id,p_placement
        ) e
        WHERE e.sponsor_id = p_sponsor_id
    ) THEN
        RETURN false;
    END IF;

    INSERT INTO public.sponsor_impressions
        (sponsor_id,placement,property_zip)
    SELECT p_sponsor_id,p_placement,p.zip_code
    FROM public.properties p
    WHERE p.id = p_property_id;

    RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION
public.lab6_record_impression(uuid,uuid,text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
public.lab6_record_impression(uuid,uuid,text)
TO anon,authenticated;

COMMIT;
