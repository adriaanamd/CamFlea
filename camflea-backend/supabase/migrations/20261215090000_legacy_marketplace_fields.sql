-- Keep historical fields and unlinked records outside the API schemas.
create schema if not exists camflea_history;
revoke all on schema camflea_history from public, anon, authenticated;
create table if not exists camflea_history.records (
  source_table text not null,
  source_id text not null,
  payload jsonb not null check (not (payload ? 'stud_password')),
  primary key (source_table, source_id)
);
revoke all on camflea_history.records from public, anon, authenticated;
alter table camflea_history.records enable row level security;

alter table public.marketplace_messages add column if not exists legacy_conversation_id bigint;
alter table public.marketplace_reports add column if not exists attachments text[] not null default '{}';

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('report-photo','report-photo',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Upload own report evidence" on storage.objects;
create policy "Upload own report evidence" on storage.objects for insert to authenticated
with check (bucket_id = 'report-photo'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.marketplace_effective_account_status(auth.uid()) = 'active');
alter table public.marketplace_feedback
  add column if not exists listing_id uuid references public.marketplace_listings on delete set null,
  add column if not exists seller_id uuid references auth.users on delete set null;

drop policy if exists "Read imported message files" on storage.objects;
create policy "Read imported message files" on storage.objects for select to authenticated
using (bucket_id = 'message-photos' and exists (
  select 1 from public.marketplace_messages m
  where auth.uid() in (m.sender_id, m.recipient_id)
    and ('message-photos/' || storage.objects.name) = any(m.attachments)
));
drop policy if exists "Read imported report files" on storage.objects;
create policy "Read imported report files" on storage.objects for select to authenticated
using (bucket_id = 'report-photo' and exists (
  select 1 from public.marketplace_reports r
  where (r.reporter_id = auth.uid() or public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'moderator'))
    and ('report-photo/' || storage.objects.name) = any(r.attachments)
));

alter table public.marketplace_listings alter column price type numeric(14,2);
alter table public.marketplace_transactions alter column price_snapshot type numeric(14,2);
