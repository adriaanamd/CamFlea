create function public.change_owned_listing(_id uuid, _changes jsonb, _media jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  item public.marketplace_listings;
  paths text[];
begin
  select * into item from public.marketplace_listings
    where id = _id and seller_id = auth.uid() and status = 'available' for update;
  if not found then raise exception 'Listing unavailable'; end if;
  if _changes is null then
    update public.marketplace_listings set status = 'removed', updated_at = now() where id = _id;
    return;
  end if;
  paths := array(select jsonb_array_elements_text(_changes->'photos'));
  if cardinality(paths) > 5 or exists (
    select from unnest(paths) p where p is null or
      (not (p = any(item.photos)) and p not like auth.uid()::text || '/' || _id::text || '/%')
  ) then raise exception 'Invalid photos'; end if;

  update public.marketplace_listings set
    title = _changes->>'title', description = _changes->>'description',
    category = _changes->>'category', condition = _changes->>'condition',
    meeting_place = _changes->>'meetingPlace', price_type = _changes->>'priceType',
    price = (_changes->>'price')::numeric, price_min = (_changes->>'priceMin')::numeric,
    price_max = (_changes->>'priceMax')::numeric, photos = paths, updated_at = now()
    where id = _id;
  delete from public.marketplace_listing_media where listing_id = _id and not (storage_path = any(paths));
  -- Retained media keep their relative order. Close gaps before appending new files.
  for i in 1..cardinality(paths) loop
    update public.marketplace_listing_media set ordering = i-1
      where listing_id = _id and storage_path = paths[i];
    if not found and not (paths[i] = any(item.photos)) then
      insert into public.marketplace_listing_media(listing_id, storage_path, ordering, mime_type, byte_size)
        values (_id, paths[i], i-1, _media->paths[i]->>'mime', (_media->paths[i]->>'size')::integer);
    end if;
  end loop;
end $$;
revoke all on function public.change_owned_listing(uuid,jsonb,jsonb) from public, anon;
grant execute on function public.change_owned_listing(uuid,jsonb,jsonb) to authenticated;
