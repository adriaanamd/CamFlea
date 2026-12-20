
alter table public.marketplace_feedback add column transaction_id uuid references public.marketplace_transactions(id) on delete set null;
create unique index feedback_per_transaction on public.marketplace_feedback(transaction_id);
revoke insert on public.marketplace_feedback from anon, authenticated, public;

create function public.submit_purchase_feedback(_transaction_id uuid, _rating integer, _message text)
returns void language plpgsql security definer set search_path = '' as $$
declare deal public.marketplace_transactions;
begin
  if _rating is null or _rating not between 1 and 5 or length(_message) > 1000 then
    raise exception 'Invalid feedback';
  end if;
  select t.* into deal from public.marketplace_transactions t
    join public.marketplace_listings l on l.id = t.listing_id and l.seller_id = t.seller_id
    where t.id = _transaction_id and t.buyer_id = auth.uid() and t.status = 'completed'
    for update of t;
  if not found then raise exception 'Completed purchase required'; end if;
  if exists (select from public.marketplace_feedback where user_id = deal.buyer_id
    and listing_id = deal.listing_id and transaction_id is null) then
    raise exception 'Already reviewed';
  end if;
  insert into public.marketplace_feedback(transaction_id, listing_id, seller_id, user_id, rating, message)
    values (deal.id, deal.listing_id, deal.seller_id, deal.buyer_id, _rating, trim(coalesce(_message,'')));
end $$;

create function public.seller_reviews(_seller_id uuid)
returns table(rating integer, message text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select f.rating, f.message, f.created_at from public.marketplace_feedback f
  where auth.uid() is not null and f.seller_id = _seller_id and f.rating between 1 and 5
  order by f.created_at desc limit 50
$$;
revoke all on function public.submit_purchase_feedback(uuid,integer,text), public.seller_reviews(uuid) from public, anon;
grant execute on function public.submit_purchase_feedback(uuid,integer,text), public.seller_reviews(uuid) to authenticated;
