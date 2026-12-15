-- Additional hot-path indexes for staff reports, unread notifications and message threads.
CREATE INDEX IF NOT EXISTS marketplace_reports_status_created_idx
  ON public.marketplace_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_reports_created_idx
  ON public.marketplace_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_notifications_unread_idx
  ON public.marketplace_notifications (recipient_id) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS marketplace_messages_sender_created_idx
  ON public.marketplace_messages (sender_id, created_at);
CREATE INDEX IF NOT EXISTS marketplace_listings_seller_status_idx
  ON public.marketplace_listings (seller_id, status, created_at DESC);
ANALYZE public.marketplace_reports;
ANALYZE public.marketplace_notifications;
