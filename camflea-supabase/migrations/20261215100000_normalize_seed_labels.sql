-- Keep profile edits, repeat seeds and imported ordinals in the same dashboard groups.
create or replace function public.normalize_student_year()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.year_level := nullif(btrim(new.year_level), '');
  if new.year_level ~* '^(1st|2nd|3rd|[4-9]th)([[:space:]]+year)?$' then
    new.year_level := lower(left(new.year_level, 3)) || ' Year';
  end if;
  return new;
end;
$$;

drop trigger if exists normalize_student_year on public.student_profiles;
create trigger normalize_student_year before insert or update of year_level
on public.student_profiles for each row execute function public.normalize_student_year();

update public.student_profiles set year_level = year_level
where year_level is not null and year_level !~ '^(1st|2nd|3rd|[4-9]th) Year$';

-- Only replace untouched department codes. Fresh installs have no import history.
do $$
begin
  if to_regclass('camflea_history.records') is not null then
    update public.student_profiles p
    set program = regexp_replace(trim(h.payload->>'stud_course'), '^Bachelor of Science in ', 'BS ')
    from camflea_history.records h
    where h.source_table = 'student' and h.payload->>'user_id' = p.user_id::text
      and p.program = h.payload->>'stud_program'
      and p.program in ('CCS','CAHS','CBA','CEAS','CHTM')
      and nullif(trim(h.payload->>'stud_course'), '') is not null;
  end if;
end;
$$;

update public.marketplace_listings l set category = labels.canonical
from (values
  ('books & school supplies', 'Books & School Supplies'),
  ('clothes & accessories', 'Clothes & Accessories'),
  ('gadgets & electronics', 'Gadgets & Electronics'),
  ('sports & fitness', 'Sports & Outdoors'),
  ('crafted & collectibles', 'Crafted & Collectibles'),
  ('instruments & recreations', 'Instruments & Recreation')
) as labels(legacy, canonical)
where lower(trim(l.category)) = labels.legacy and l.category <> labels.canonical;

update public.marketplace_listings l set condition = labels.canonical
from (values ('brand new','New'), ('gently used','Good'), ('heavily used','Fair'))
as labels(legacy, canonical) where lower(trim(l.condition)) = labels.legacy;
