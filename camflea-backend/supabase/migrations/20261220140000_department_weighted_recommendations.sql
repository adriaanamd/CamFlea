BEGIN;

-- Maps stored student_profiles.program values to canonical CamFlea department codes.
-- Mirrors camflea-backend/supabase/functions/_shared/department.ts.
CREATE OR REPLACE FUNCTION public.marketplace_department_code(_program TEXT)
RETURNS TEXT
LANGUAGE SQL
IMMUTABLE
SET search_path = pg_catalog, public
AS $function$
  SELECT CASE
    WHEN nullif(btrim(_program), '') IS NULL THEN NULL
    WHEN upper(btrim(_program)) ~ '^(CCS|CBA|CEAS|CAHS|CHTM)($|[^A-Z0-9])' THEN
      lower(substring(upper(btrim(_program)) FROM '^(CCS|CBA|CEAS|CAHS|CHTM)'))
    WHEN upper(btrim(_program)) ~ '(COMPUTER SCIENCE|INFORMATION TECHNOLOGY|INFORMATION SYSTEMS|ENTERTAINMENT AND MULTIMEDIA COMPUTING|\m(BSCS|BSIT|BSIS|BSEMC)\M)' THEN
      'ccs'
    WHEN upper(btrim(_program)) ~ '(ACCOUNTANCY|BUSINESS ADMINISTRATION|CUSTOMS ADMINISTRATION|ACCOUNTING INFORMATION SYSTEM|\m(BSA|BSBA|BSCA|BSAIS)\M)' THEN
      'cba'
    WHEN upper(btrim(_program)) ~ '\m(NURSING|MIDWIFERY|BSN|BSM)\M' THEN
      'cahs'
    WHEN upper(btrim(_program)) ~ '(HOSPITALITY MANAGEMENT|TOURISM MANAGEMENT|\m(BSHM|BSTM)\M)' THEN
      'chtm'
    WHEN upper(btrim(_program)) ~ '(COMMUNICATION|EDUCATION|PHYSICAL EDUCATION|TEACHER CERTIFICATE|\m(BEED|BSED|BPED|BACOMM|ABCOMM|TCP)\M)' THEN
      'ceas'
    ELSE NULL
  END;
$function$;

CREATE OR REPLACE FUNCTION public.marketplace_intelligence_signals()
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
WITH viewer_profile AS (
  SELECT public.marketplace_department_code(profile.program) AS department
  FROM public.student_profiles AS profile
  WHERE auth.uid() IS NOT NULL AND profile.user_id = auth.uid()
),
viewer_department AS (
  SELECT (SELECT department FROM viewer_profile LIMIT 1) AS department
),
positive_transactions AS (
  SELECT
    transaction_row.buyer_id,
    transaction_row.listing_id,
    listing.title,
    listing.description,
    listing.category,
    listing.condition,
    public.marketplace_department_code(buyer_profile.program) AS buyer_department,
    CASE
      WHEN transaction_row.price_snapshot IS NOT NULL THEN transaction_row.price_snapshot
      WHEN transaction_row.price_min_snapshot IS NOT NULL AND transaction_row.price_max_snapshot IS NOT NULL
        THEN (transaction_row.price_min_snapshot + transaction_row.price_max_snapshot) / 2
      ELSE COALESCE(listing.price, listing.price_min, listing.price_max)
    END AS price,
    (
      CASE transaction_row.status
        WHEN 'completed' THEN 1.0
        WHEN 'received' THEN 0.9
        WHEN 'sent' THEN 0.8
        WHEN 'requested' THEN 0.7
        WHEN 'cart' THEN 0.45
        ELSE 0.0
      END
      * exp(
        -greatest(extract(epoch FROM (now() - transaction_row.created_at)), 0)
        / 10368000.0
      )
    )::DOUBLE PRECISION AS weight
  FROM public.marketplace_transactions AS transaction_row
  JOIN public.marketplace_listings AS listing ON listing.id = transaction_row.listing_id
  LEFT JOIN public.student_profiles AS buyer_profile ON buyer_profile.user_id = transaction_row.buyer_id
  WHERE transaction_row.status IN ('cart', 'requested', 'sent', 'received', 'completed')
),
viewer_items AS (
  SELECT *
  FROM positive_transactions
  WHERE buyer_id = auth.uid()
),
viewer_categories AS (
  SELECT category, sum(weight) AS affinity
  FROM viewer_items
  GROUP BY category
),
peer_categories AS (
  SELECT buyer_id, category, sum(weight) AS affinity
  FROM positive_transactions
  WHERE buyer_id IS DISTINCT FROM auth.uid()
  GROUP BY buyer_id, category
),
peer_similarity AS (
  SELECT
    peer.buyer_id,
    sum(viewer.affinity * peer.affinity)
      / nullif(sqrt(viewer_norm.norm * peer_norm.norm), 0)
      AS similarity
  FROM peer_categories AS peer
  JOIN viewer_categories AS viewer USING (category)
  JOIN (
    SELECT buyer_id, sqrt(sum(affinity * affinity)) AS norm
    FROM peer_categories
    GROUP BY buyer_id
  ) AS peer_norm USING (buyer_id)
  CROSS JOIN (
    SELECT sqrt(sum(affinity * affinity)) AS norm
    FROM viewer_categories
  ) AS viewer_norm
  GROUP BY peer.buyer_id, peer_norm.norm, viewer_norm.norm
),
collaborative_categories AS (
  SELECT
    peer.category,
    sum(similarity.similarity * peer.affinity) / nullif(sum(similarity.similarity), 0) AS score,
    count(DISTINCT peer.buyer_id) AS neighbor_count
  FROM peer_categories AS peer
  JOIN peer_similarity AS similarity USING (buyer_id)
  WHERE similarity.similarity > 0
  GROUP BY peer.category
  HAVING count(DISTINCT peer.buyer_id) >= 3
),
collaborative_normalized AS (
  SELECT
    category,
    (score / nullif(max(score) OVER (), 0))::DOUBLE PRECISION AS score
  FROM collaborative_categories
),
community_categories AS (
  SELECT category, sum(weight) AS score
  FROM positive_transactions
  GROUP BY category
  HAVING count(DISTINCT buyer_id) >= 3
),
community_normalized AS (
  SELECT
    category,
    (score / nullif(max(score) OVER (), 0))::DOUBLE PRECISION AS score
  FROM community_categories
),
seller_departments AS (
  SELECT DISTINCT
    listing.seller_id,
    public.marketplace_department_code(seller_profile.program) AS department
  FROM public.marketplace_listings AS listing
  JOIN public.student_profiles AS seller_profile ON seller_profile.user_id = listing.seller_id
  WHERE auth.uid() IS NOT NULL
    AND listing.status IN ('available', 'reserved', 'sold')
    AND public.marketplace_department_code(seller_profile.program) IS NOT NULL
),
department_listing_raw AS (
  SELECT
    tx.listing_id,
    sum(tx.weight) AS score
  FROM positive_transactions AS tx
  CROSS JOIN viewer_department AS vd
  WHERE vd.department IS NOT NULL
    AND tx.buyer_department = vd.department
    AND tx.buyer_id IS DISTINCT FROM auth.uid()
  GROUP BY tx.listing_id
),
department_listings_normalized AS (
  SELECT
    listing_id,
    (score / nullif(max(score) OVER (), 0))::DOUBLE PRECISION AS score
  FROM department_listing_raw
),
department_category_totals AS (
  SELECT
    coalesce(sum(tx.weight) FILTER (WHERE tx.buyer_department = vd.department), 0) AS dept_total,
    coalesce(sum(tx.weight), 0) AS all_total
  FROM positive_transactions AS tx
  CROSS JOIN viewer_department AS vd
  WHERE vd.department IS NOT NULL
    AND tx.buyer_id IS DISTINCT FROM auth.uid()
),
department_category_raw AS (
  SELECT
    tx.category,
    coalesce(sum(tx.weight) FILTER (WHERE tx.buyer_department = vd.department), 0) AS dept_weight,
    coalesce(sum(tx.weight), 0) AS all_weight,
    count(DISTINCT tx.buyer_id) FILTER (WHERE tx.buyer_department = vd.department) AS dept_peer_count
  FROM positive_transactions AS tx
  CROSS JOIN viewer_department AS vd
  WHERE vd.department IS NOT NULL
    AND tx.buyer_id IS DISTINCT FROM auth.uid()
  GROUP BY tx.category, vd.department
),
department_category_lift AS (
  SELECT
    raw.category,
    raw.dept_weight
      * least(
        (
          (raw.dept_weight / nullif(totals.dept_total, 0))
          / nullif(raw.all_weight / nullif(totals.all_total, 0), 0)
        ) / 1.5,
        1.0
      ) AS score
  FROM department_category_raw AS raw
  CROSS JOIN department_category_totals AS totals
  WHERE raw.dept_peer_count >= 2
    AND (
      (raw.dept_weight / nullif(totals.dept_total, 0))
      / nullif(raw.all_weight / nullif(totals.all_total, 0), 0)
    ) >= 1.15
),
department_categories_normalized AS (
  SELECT
    category,
    (score / nullif(max(score) OVER (), 0))::DOUBLE PRECISION AS score
  FROM department_category_lift
)
SELECT jsonb_build_object(
  'interactions', COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'listing_id', listing_id,
          'title', title,
          'description', description,
          'category', category,
          'condition', condition,
          'price', price,
          'weight', weight
        )
        ORDER BY weight DESC
      )
      FROM viewer_items
    ),
    '[]'::JSONB
  ),
  'collaborative', COALESCE(
    (SELECT jsonb_object_agg(category, score) FROM collaborative_normalized),
    '{}'::JSONB
  ),
  'community', COALESCE(
    (SELECT jsonb_object_agg(category, score) FROM community_normalized),
    '{}'::JSONB
  ),
  'viewer_department', (SELECT department FROM viewer_department),
  'seller_departments', COALESCE(
    (SELECT jsonb_object_agg(seller_id::TEXT, department) FROM seller_departments),
    '{}'::JSONB
  ),
  'department_listings', COALESCE(
    (SELECT jsonb_object_agg(listing_id::TEXT, score) FROM department_listings_normalized),
    '{}'::JSONB
  ),
  'department_categories', COALESCE(
    (SELECT jsonb_object_agg(category, score) FROM department_categories_normalized),
    '{}'::JSONB
  )
);
$function$;

REVOKE ALL ON FUNCTION public.marketplace_department_code(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_department_code(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.marketplace_intelligence_signals() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_intelligence_signals() TO anon, authenticated;

COMMIT;
