-- Nimto: free weddings get one gallery photo. Paste into Supabase > SQL Editor > Run, once, after 0006.
--   * Free wedding: cover + 1 gallery ("moment") photo. Paid: cover + up to 10 gallery photos.
--   * Only the cap function changes; the trigger, the 'photo limit reached' error (P0001) and the one-cover index stay.
--   * Keep in step with FREE_GALLERY_CAP / PAID_GALLERY_CAP in src/lib/photos.ts.
begin;

create or replace function public.photos_check_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  paid boolean;
  taken integer;
begin
  if new.kind <> 'gallery' then
    return new;
  end if;
  -- Lock the wedding: a second upload waits here until this insert is committed, then counts again.
  select w.is_paid into paid from public.weddings w where w.id = new.wedding_id for update;
  select count(*) into taken from public.photos p where p.wedding_id = new.wedding_id and p.kind = 'gallery';
  -- Keep in step with galleryCap() in src/lib/photos.ts: free = 1 gallery photo, paid = 10.
  if taken >= (case when coalesce(paid, false) then 10 else 1 end) then
    raise exception 'photo limit reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

commit;
