BEGIN;

CREATE TEMP TABLE lab6_results (
    test text,
    result text
) ON COMMIT DROP;

DO $$
DECLARE
    p uuid := '10000000-0000-4000-8000-000000000001';
    s uuid := '30000000-0000-4000-8000-000000000002';
    original public.sponsor_campaigns%ROWTYPE;
    query_body text;
    plan_line text;
    plan_output text := '';
BEGIN
    SELECT * INTO STRICT original
    FROM public.sponsor_campaigns
    WHERE sponsor_id = s;

    SELECT prosrc INTO query_body
    FROM pg_proc
    WHERE oid = 'public.lab6_eligible_sponsors(uuid,text)'::regprocedure;

    FOR plan_line IN EXECUTE
        'EXPLAIN (ANALYZE, BUFFERS) ' ||
        replace(
            replace(query_body,
                'p_property_id', quote_literal(p) || '::uuid'),
            'p_placement', quote_literal('property-card'))
    LOOP
        plan_output := plan_output || plan_line || chr(10);
    END LOOP;

    INSERT INTO lab6_results VALUES (
        '01 - Active approved campaign',
        CASE WHEN EXISTS (
            SELECT 1 FROM public.lab6_eligible_sponsors(p,'property-card')
            WHERE sponsor_id = s
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    UPDATE public.sponsor_campaigns
    SET active = false WHERE sponsor_id = s;

    INSERT INTO lab6_results VALUES (
        '02 - Inactive campaign excluded',
        CASE WHEN NOT EXISTS (
            SELECT 1 FROM public.lab6_eligible_sponsors(p,'property-card')
            WHERE sponsor_id = s
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    UPDATE public.sponsor_campaigns
    SET active = true,
        start_date = CURRENT_DATE - 30,
        end_date = CURRENT_DATE - 1
    WHERE sponsor_id = s;

    INSERT INTO lab6_results VALUES (
        '03 - Expired campaign excluded',
        CASE WHEN NOT EXISTS (
            SELECT 1 FROM public.lab6_eligible_sponsors(p,'property-card')
            WHERE sponsor_id = s
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    UPDATE public.sponsor_campaigns
    SET start_date = CURRENT_DATE + 1,
        end_date = CURRENT_DATE + 30
    WHERE sponsor_id = s;

    INSERT INTO lab6_results VALUES (
        '04 - Future campaign excluded',
        CASE WHEN NOT EXISTS (
            SELECT 1 FROM public.lab6_eligible_sponsors(p,'property-card')
            WHERE sponsor_id = s
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    UPDATE public.sponsor_campaigns
    SET start_date = CURRENT_DATE,
        end_date = CURRENT_DATE
    WHERE sponsor_id = s;

    INSERT INTO lab6_results VALUES (
        '05 - Inclusive date boundaries',
        CASE WHEN EXISTS (
            SELECT 1 FROM public.lab6_eligible_sponsors(p,'property-card')
            WHERE sponsor_id = s
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    INSERT INTO lab6_results VALUES (
        '06 - Wrong placement excluded',
        CASE WHEN NOT EXISTS (
            SELECT 1 FROM public.lab6_eligible_sponsors(p,'unknown')
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    UPDATE public.sponsor_campaigns
    SET daily_cap = 1 WHERE sponsor_id = s;

    INSERT INTO public.sponsor_impressions
        (sponsor_id,placement,property_zip)
    VALUES (s,'property-card','90032');

    INSERT INTO lab6_results VALUES (
        '07 - Impression cap enforced',
        CASE WHEN NOT EXISTS (
            SELECT 1 FROM public.lab6_eligible_sponsors(p,'property-card')
            WHERE sponsor_id = s
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    INSERT INTO lab6_results VALUES (
        '08 - Anonymous direct telemetry access denied',
        CASE WHEN NOT has_table_privilege(
            'anon','public.sponsor_impressions','SELECT'
        ) THEN 'PASS' ELSE 'FAIL' END
    );

    INSERT INTO lab6_results
    VALUES ('09 - Query execution plan', plan_output);
END;
$$;

SELECT * FROM lab6_results ORDER BY test;

ROLLBACK;
