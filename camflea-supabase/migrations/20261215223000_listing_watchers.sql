BEGIN;

CREATE TABLE IF NOT EXISTS public.marketplace_listing_watchers (
  listing_id UUID NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  watcher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (listing_id, watcher_id)
);

ALTER TABLE public.marketplace_listing_watchers ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.marketplace_listing_watchers TO authenticated;
GRANT ALL ON public.marketplace_listing_watchers TO service_role;

CREATE POLICY "Students manage their own listing watches"
ON public.marketplace_listing_watchers FOR ALL TO authenticated
USING (watcher_id = auth.uid())
WITH CHECK (watcher_id = auth.uid());

CREATE INDEX IF NOT EXISTS marketplace_listing_watchers_listing_idx
  ON public.marketplace_listing_watchers(listing_id, created_at);

CREATE OR REPLACE FUNCTION public.marketplace_watch_listing(_listing_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE listing_row public.marketplace_listings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR public.marketplace_effective_account_status(auth.uid()) <> 'active' THEN
    RAISE EXCEPTION 'This account cannot use marketplace actions';
  END IF;
  SELECT * INTO listing_row FROM public.marketplace_listings WHERE id = _listing_id;
  IF NOT FOUND OR listing_row.status <> 'reserved' THEN
    RAISE EXCEPTION 'This listing is not currently reserved';
  END IF;
  IF listing_row.seller_id = auth.uid() THEN
    RAISE EXCEPTION 'Sellers cannot watch their own listing';
  END IF;
  INSERT INTO public.marketplace_listing_watchers(listing_id, watcher_id)
  VALUES (_listing_id, auth.uid())
  ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.marketplace_unwatch_listing(_listing_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.marketplace_listing_watchers
  WHERE listing_id = _listing_id AND watcher_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.marketplace_watch_listing(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.marketplace_unwatch_listing(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marketplace_watch_listing(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_unwatch_listing(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_listing_watchers_when_available()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status <> 'available' AND NEW.status = 'available' THEN
    INSERT INTO public.marketplace_notifications(recipient_id, sender_id, listing_id, kind, content)
    SELECT watcher.watcher_id, NEW.seller_id, NEW.id, 'listing_available',
      'A listing you were watching is available again.'
    FROM public.marketplace_listing_watchers AS watcher
    WHERE watcher.listing_id = NEW.id;
    DELETE FROM public.marketplace_listing_watchers WHERE listing_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS marketplace_listing_watchers_available ON public.marketplace_listings;
CREATE TRIGGER marketplace_listing_watchers_available
AFTER UPDATE OF status ON public.marketplace_listings
FOR EACH ROW EXECUTE FUNCTION public.notify_listing_watchers_when_available();

COMMIT;
