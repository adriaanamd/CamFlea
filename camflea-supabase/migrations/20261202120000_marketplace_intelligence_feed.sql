BEGIN;

CREATE OR REPLACE FUNCTION public.marketplace_intelligence_signals()
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
WITH positive_transactions AS (
  SELECT
    transaction_row.buyer_id,
    transaction_row.listing_id,
    listing.title,
    listing.description,
    listing.category,
    listing.condition,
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
  )
);
$function$;

REVOKE ALL ON FUNCTION public.marketplace_intelligence_signals() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_intelligence_signals() TO anon, authenticated;

COMMIT;
