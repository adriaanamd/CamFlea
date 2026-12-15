insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('message-photos','message-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false;

create policy "Upload own message photos" on storage.objects for insert to authenticated
with check (bucket_id = 'message-photos' and (storage.foldername(name))[1] = auth.uid()::text
  and public.marketplace_effective_account_status(auth.uid()) = 'active');

-- The read policy uses message membership. Direct RPC callers must not be
-- able to grant themselves access by supplying another sender's object key.
create function public.validate_message_photos() returns trigger
language plpgsql security definer set search_path = '' as $$
declare path text;
begin
  if auth.uid() is null then return new; end if;
  foreach path in array coalesce(new.attachments, array[]::text[]) loop
    if path is null or path not like 'message-photos/' || auth.uid()::text || '/%'
      or not exists (select from storage.objects where bucket_id='message-photos'
        and 'message-photos/' || name = path and owner_id = auth.uid()::text)
    then raise exception 'Invalid message attachment'; end if;
  end loop;
  return new;
end $$;
create trigger check_message_photos before insert or update of attachments on public.marketplace_messages
for each row execute function public.validate_message_photos();
