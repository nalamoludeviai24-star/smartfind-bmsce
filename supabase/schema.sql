create extension if not exists pgcrypto;
create or replace function public.is_verified_bmsce_user() returns boolean language sql stable as $$
 select auth.uid() is not null and coalesce(auth.jwt()->>'email','') ilike '%@bmsce.ac.in'
 and coalesce(auth.jwt()->>'email_confirmed_at','') <> '';
$$;
create table if not exists public.items(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 item_type text not null check(item_type in('lost','found')), title text not null, category text not null,
 item_date date, location text not null, description text not null, image_url text,
 status text not null default 'open' check(status in('open','returned','closed')), created_at timestamptz not null default now()
);
create table if not exists public.messages(
 id uuid primary key default gen_random_uuid(), sender_id uuid not null references auth.users(id) on delete cascade,
 recipient_id uuid not null references auth.users(id) on delete cascade, item_id uuid references public.items(id) on delete set null,
 body text not null, created_at timestamptz not null default now(), check(sender_id<>recipient_id)
);
alter table public.items enable row level security; alter table public.messages enable row level security;
create policy "verified can read items" on public.items for select to authenticated using(public.is_verified_bmsce_user());
create policy "verified can create own items" on public.items for insert to authenticated with check(user_id=auth.uid() and public.is_verified_bmsce_user());
create policy "owners update items" on public.items for update to authenticated using(user_id=auth.uid() and public.is_verified_bmsce_user()) with check(user_id=auth.uid() and public.is_verified_bmsce_user());
create policy "owners delete items" on public.items for delete to authenticated using(user_id=auth.uid() and public.is_verified_bmsce_user());
create policy "participants read messages" on public.messages for select to authenticated using(public.is_verified_bmsce_user() and (sender_id=auth.uid() or recipient_id=auth.uid()));
create policy "verified send messages" on public.messages for insert to authenticated with check(sender_id=auth.uid() and public.is_verified_bmsce_user());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('item-photos','item-photos',true,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy "verified upload photos" on storage.objects for insert to authenticated with check(bucket_id='item-photos' and public.is_verified_bmsce_user());
create policy "public view photos" on storage.objects for select using(bucket_id='item-photos');
