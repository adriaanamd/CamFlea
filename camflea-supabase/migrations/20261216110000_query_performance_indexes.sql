-- Query performance: cover the hot filter/sort paths used by the edge functions.
CREATE INDEX IF NOT EXISTS marketplace_listings_status_created_idx
  ON public.marketplace_listings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_listings_created_idx
  ON public.marketplace_listings (created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_listings_seller_idx
  ON public.marketplace_listings (seller_id);
CREATE INDEX IF NOT EXISTS marketplace_transactions_buyer_created_idx
  ON public.marketplace_transactions (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_transactions_seller_created_idx
  ON public.marketplace_transactions (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_transactions_status_idx
  ON public.marketplace_transactions (status, buyer_id, listing_id);
CREATE INDEX IF NOT EXISTS marketplace_messages_recipient_created_idx
  ON public.marketplace_messages (recipient_id, created_at);
CREATE INDEX IF NOT EXISTS marketplace_feedback_user_idx
  ON public.marketplace_feedback (user_id);
CREATE INDEX IF NOT EXISTS user_roles_user_role_idx
  ON public.user_roles (user_id, role);
ANALYZE public.marketplace_listings;
ANALYZE public.marketplace_transactions;
ANALYZE public.marketplace_messages;
