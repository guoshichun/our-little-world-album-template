-- Schema for a new, empty Supabase project.
-- These tables and functions match the app's public types. There are no seed rows.
-- Review this file before storing anything real.

create extension if not exists pgcrypto;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.require_user()
returns uuid
language plpgsql
stable
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  return v_user;
end;
$$;

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  welcome_message text not null default '',
  partner_a_name text not null default '',
  partner_b_name text not null default '',
  partner_a_avatar_media_id uuid,
  partner_b_avatar_media_id uuid,
  relationship_start_date date,
  timezone text not null default 'Asia/Shanghai',
  theme text not null default 'minimal-luxury'
);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  name text not null,
  description text not null default '',
  cover_media_id uuid,
  sort_order integer not null default 0
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  album_id uuid references public.albums (id) on delete set null,
  storage_path text not null,
  thumbnail_path text,
  mime_type text not null,
  byte_size integer not null check (byte_size > 0 and byte_size <= 52428800),
  width integer,
  height integer,
  duration_ms integer,
  caption text not null default '',
  taken_on date,
  is_favorite boolean not null default false
);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  description text not null default '',
  happened_on date not null,
  cover_media_id uuid
);

create table public.memory_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  memory_id uuid not null references public.memories (id) on delete cascade,
  media_id uuid not null references public.media (id) on delete cascade,
  sort_order integer not null default 0
);

create table public.letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  body text not null default '',
  written_on date not null default current_date,
  cover_media_id uuid,
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_favorite boolean not null default false
);

create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  body_json jsonb not null default '{}'::jsonb,
  body_plain_text text not null default '',
  entry_on date not null
);

create table public.diary_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  diary_id uuid not null references public.diary_entries (id) on delete cascade,
  media_id uuid not null references public.media (id) on delete cascade,
  sort_order integer not null default 0
);

create table public.diary_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  diary_id uuid not null references public.diary_entries (id) on delete cascade,
  tag text not null
);

create table public.anniversaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  event_date date not null,
  repeat_rule text not null check (repeat_rule in ('none', 'yearly')),
  kind text not null check (kind in ('relationship', 'birthday', 'wedding', 'custom')),
  note text not null default ''
);

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  description text not null default '',
  category text not null default '',
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'completed')),
  completed_on date
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  destination text not null,
  started_on date not null,
  ended_on date,
  description text not null default ''
);

create table public.trip_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  trip_id uuid not null references public.trips (id) on delete cascade,
  media_id uuid not null references public.media (id) on delete cascade,
  sort_order integer not null default 0
);

create table public.songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  title text not null,
  artist text not null default '',
  official_url text,
  cover_media_id uuid,
  playlist text not null default '',
  note text not null default ''
);

do $$
declare
  t text;
begin
  foreach t in array array[
    'site_settings', 'albums', 'media', 'memories', 'memory_media', 'letters',
    'diary_entries', 'diary_media', 'diary_tags', 'anniversaries', 'wishes',
    'trips', 'trip_photos', 'songs'
  ]
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy owner_all on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('revoke all on public.%I from public, anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

insert into storage.buckets (id, name, public)
values ('private-media', 'private-media', false)
on conflict (id) do update set public = false;

create policy private_media_owner_select on storage.objects
  for select to authenticated
  using (bucket_id = 'private-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy private_media_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'private-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy private_media_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'private-media' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'private-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy private_media_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'private-media' and (storage.foldername(name))[1] = auth.uid()::text);

create or replace function public.save_memory(
  p_id uuid, p_revision timestamptz, p_title text, p_description text, p_happened_on date, p_media_ids uuid[]
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
begin
  if p_id is null then
    insert into public.memories (user_id, title, description, happened_on)
    values (v_user, p_title, coalesce(p_description, ''), p_happened_on)
    returning id into v_id;
  else
    update public.memories
      set title = p_title, description = coalesce(p_description, ''), happened_on = p_happened_on
      where id = p_id and user_id = v_user and deleted_at is null and updated_at = p_revision
      returning id into v_id;
    if v_id is null then raise exception 'conflict' using errcode = 'PT409'; end if;
    update public.memory_media set deleted_at = now() where memory_id = v_id and user_id = v_user and deleted_at is null;
  end if;
  insert into public.memory_media (user_id, memory_id, media_id, sort_order)
  select v_user, v_id, media_id, ordinality::integer - 1
  from unnest(coalesce(p_media_ids, '{}'::uuid[])) with ordinality as item(media_id, ordinality);
  return v_id;
end;
$$;

create or replace function public.save_letter(
  p_id uuid, p_revision timestamptz, p_title text, p_body text, p_written_on date, p_cover_media_id uuid, p_status text
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
begin
  if p_id is null then
    insert into public.letters (user_id, title, body, written_on, cover_media_id, status)
    values (v_user, p_title, coalesce(p_body, ''), p_written_on, p_cover_media_id, p_status)
    returning id into v_id;
  else
    update public.letters
      set title = p_title, body = coalesce(p_body, ''), written_on = p_written_on, cover_media_id = p_cover_media_id, status = p_status
      where id = p_id and user_id = v_user and deleted_at is null and updated_at = p_revision
      returning id into v_id;
    if v_id is null then raise exception 'conflict' using errcode = 'PT409'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.save_diary(
  p_id uuid, p_revision timestamptz, p_title text, p_source text, p_entry_on date, p_media_ids uuid[], p_tags text[]
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
  v_body jsonb := jsonb_build_object('format', 'olw-markdown-v1', 'source', coalesce(p_source, ''));
begin
  if p_id is null then
    insert into public.diary_entries (user_id, title, body_json, body_plain_text, entry_on)
    values (v_user, p_title, v_body, coalesce(p_source, ''), p_entry_on)
    returning id into v_id;
  else
    update public.diary_entries
      set title = p_title, body_json = v_body, body_plain_text = coalesce(p_source, ''), entry_on = p_entry_on
      where id = p_id and user_id = v_user and deleted_at is null and updated_at = p_revision
      returning id into v_id;
    if v_id is null then raise exception 'conflict' using errcode = 'PT409'; end if;
    update public.diary_media set deleted_at = now() where diary_id = v_id and user_id = v_user and deleted_at is null;
    update public.diary_tags set deleted_at = now() where diary_id = v_id and user_id = v_user and deleted_at is null;
  end if;
  insert into public.diary_media (user_id, diary_id, media_id, sort_order)
  select v_user, v_id, media_id, ordinality::integer - 1
  from unnest(coalesce(p_media_ids, '{}'::uuid[])) with ordinality as item(media_id, ordinality);
  insert into public.diary_tags (user_id, diary_id, tag)
  select v_user, v_id, tag from unnest(coalesce(p_tags, '{}'::text[])) as item(tag);
  return v_id;
end;
$$;

create or replace function public.list_diaries(
  p_search text, p_tag text, p_from date, p_to date, p_cursor_date date, p_cursor_id uuid, p_limit integer, p_trash boolean
) returns setof public.diary_entries
language sql
stable
security invoker
set search_path = public
as $$
  select entry.*
  from public.diary_entries entry
  where entry.user_id = auth.uid()
    and (p_trash is true and entry.deleted_at is not null or p_trash is not true and entry.deleted_at is null)
    and (coalesce(p_search, '') = '' or entry.title ilike '%' || p_search || '%' or entry.body_plain_text ilike '%' || p_search || '%')
    and (coalesce(p_tag, '') = '' or exists (
      select 1 from public.diary_tags tag
      where tag.diary_id = entry.id and tag.user_id = entry.user_id and tag.deleted_at is null and tag.tag = p_tag
    ))
    and (p_from is null or entry.entry_on >= p_from)
    and (p_to is null or entry.entry_on <= p_to)
    and (
      p_cursor_date is null or entry.entry_on < p_cursor_date
      or (entry.entry_on = p_cursor_date and entry.id < p_cursor_id)
    )
  order by entry.entry_on desc, entry.id desc
  limit least(coalesce(p_limit, 25), 100);
$$;

create or replace function public.save_wish(
  p_id uuid, p_revision timestamptz, p_title text, p_description text, p_category text, p_status text, p_completed_on date
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
begin
  if p_id is null then
    insert into public.wishes (user_id, title, description, category, status, completed_on)
    values (v_user, p_title, coalesce(p_description, ''), coalesce(p_category, ''), p_status, p_completed_on)
    returning id into v_id;
  else
    update public.wishes
      set title = p_title, description = coalesce(p_description, ''), category = coalesce(p_category, ''), status = p_status, completed_on = p_completed_on
      where id = p_id and user_id = v_user and deleted_at is null and updated_at = p_revision
      returning id into v_id;
    if v_id is null then raise exception 'conflict' using errcode = 'PT409'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.save_trip(
  p_id uuid, p_revision timestamptz, p_title text, p_destination text, p_started_on date, p_ended_on date, p_description text, p_media_ids uuid[]
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
begin
  if p_id is null then
    insert into public.trips (user_id, title, destination, started_on, ended_on, description)
    values (v_user, p_title, p_destination, p_started_on, p_ended_on, coalesce(p_description, ''))
    returning id into v_id;
  else
    update public.trips
      set title = p_title, destination = p_destination, started_on = p_started_on, ended_on = p_ended_on, description = coalesce(p_description, '')
      where id = p_id and user_id = v_user and deleted_at is null and updated_at = p_revision
      returning id into v_id;
    if v_id is null then raise exception 'conflict' using errcode = 'PT409'; end if;
    update public.trip_photos set deleted_at = now() where trip_id = v_id and user_id = v_user and deleted_at is null;
  end if;
  insert into public.trip_photos (user_id, trip_id, media_id, sort_order)
  select v_user, v_id, media_id, ordinality::integer - 1
  from unnest(coalesce(p_media_ids, '{}'::uuid[])) with ordinality as item(media_id, ordinality);
  return v_id;
end;
$$;

create or replace function public.save_song(
  p_id uuid, p_revision timestamptz, p_title text, p_artist text, p_official_url text, p_cover_media_id uuid, p_playlist text, p_note text
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
begin
  if p_id is null then
    insert into public.songs (user_id, title, artist, official_url, cover_media_id, playlist, note)
    values (v_user, p_title, coalesce(p_artist, ''), p_official_url, p_cover_media_id, coalesce(p_playlist, ''), coalesce(p_note, ''))
    returning id into v_id;
  else
    update public.songs
      set title = p_title, artist = coalesce(p_artist, ''), official_url = p_official_url, cover_media_id = p_cover_media_id, playlist = coalesce(p_playlist, ''), note = coalesce(p_note, '')
      where id = p_id and user_id = v_user and deleted_at is null and updated_at = p_revision
      returning id into v_id;
    if v_id is null then raise exception 'conflict' using errcode = 'PT409'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.save_appearance(p_revision timestamptz, p_theme text, p_avatar_a uuid, p_avatar_b uuid)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_at timestamptz;
begin
  update public.site_settings
    set theme = p_theme, partner_a_avatar_media_id = p_avatar_a, partner_b_avatar_media_id = p_avatar_b
    where user_id = v_user and deleted_at is null and updated_at = p_revision
    returning updated_at into v_at;
  if v_at is null then raise exception 'conflict' using errcode = 'PT409'; end if;
  return v_at::text;
end;
$$;

create or replace function public.restore_private(p_kind text, p_id uuid, p_revision timestamptz)
returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
  v_id uuid;
begin
  if p_kind not in ('albums', 'media', 'memories', 'letters', 'diary_entries', 'anniversaries', 'wishes', 'trips', 'songs') then
    raise exception 'unknown kind' using errcode = '22023';
  end if;
  execute format(
    'update public.%I set deleted_at = null where id = $1 and user_id = $2 and updated_at = $3 and deleted_at is not null returning id',
    p_kind
  ) into v_id using p_id, v_user, p_revision;
  if v_id is null then raise exception 'conflict' using errcode = 'PT409'; end if;
  return v_id::text;
end;
$$;

create or replace function public.browse_private(
  p_query text, p_kind text, p_trash boolean, p_cursor_at timestamptz, p_cursor_kind text, p_cursor_id uuid, p_limit integer
) returns table (kind text, id uuid, title text, excerpt text, sort_at timestamptz, revision timestamptz, deleted_at timestamptz, restorable boolean)
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
begin
  return query
  with found as (
    select 'albums'::text as kind, albums.id, albums.name as title, left(albums.description, 180) as excerpt, albums.updated_at as sort_at, albums.updated_at as revision, albums.deleted_at
    from public.albums where albums.user_id = v_user
    union all
    select 'media', media.id, coalesce(nullif(media.caption, ''), '未命名'), media.mime_type, media.updated_at, media.updated_at, media.deleted_at
    from public.media where media.user_id = v_user
    union all
    select 'memories', memories.id, memories.title, left(memories.description, 180), memories.updated_at, memories.updated_at, memories.deleted_at
    from public.memories where memories.user_id = v_user
    union all
    select 'letters', letters.id, letters.title, left(letters.body, 180), letters.updated_at, letters.updated_at, letters.deleted_at
    from public.letters where letters.user_id = v_user
    union all
    select 'diary_entries', diary_entries.id, diary_entries.title, left(diary_entries.body_plain_text, 180), diary_entries.updated_at, diary_entries.updated_at, diary_entries.deleted_at
    from public.diary_entries where diary_entries.user_id = v_user
    union all
    select 'anniversaries', anniversaries.id, anniversaries.title, left(anniversaries.note, 180), anniversaries.updated_at, anniversaries.updated_at, anniversaries.deleted_at
    from public.anniversaries where anniversaries.user_id = v_user
    union all
    select 'wishes', wishes.id, wishes.title, left(wishes.description, 180), wishes.updated_at, wishes.updated_at, wishes.deleted_at
    from public.wishes where wishes.user_id = v_user
    union all
    select 'trips', trips.id, trips.title, trips.destination, trips.updated_at, trips.updated_at, trips.deleted_at
    from public.trips where trips.user_id = v_user
    union all
    select 'songs', songs.id, songs.title, songs.artist, songs.updated_at, songs.updated_at, songs.deleted_at
    from public.songs where songs.user_id = v_user
  )
  select found.kind, found.id, found.title, found.excerpt, found.sort_at, found.revision, found.deleted_at,
    found.deleted_at is not null and found.deleted_at > now() - interval '30 days'
  from found
  where (p_trash is true and found.deleted_at is not null or p_trash is not true and found.deleted_at is null)
    and (coalesce(p_kind, '') = '' or found.kind = p_kind)
    and (coalesce(p_query, '') = '' or found.title ilike '%' || p_query || '%' or found.excerpt ilike '%' || p_query || '%')
    and (
      p_cursor_at is null
      or found.sort_at < p_cursor_at
      or (found.sort_at = p_cursor_at and (found.kind > p_cursor_kind or (found.kind = p_cursor_kind and found.id < p_cursor_id)))
    )
  order by found.sort_at desc, found.kind, found.id desc
  limit least(coalesce(p_limit, 25), 100);
end;
$$;

create or replace function public.export_private()
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := public.require_user();
begin
  return jsonb_build_object(
    'format', 'our-little-world',
    'version', 1,
    'exported_at', now(),
    'owner_id', v_user,
    'tables', jsonb_build_object(
      'site_settings', coalesce((select jsonb_agg(to_jsonb(t)) from public.site_settings t where t.user_id = v_user), '[]'::jsonb),
      'albums', coalesce((select jsonb_agg(to_jsonb(t)) from public.albums t where t.user_id = v_user), '[]'::jsonb),
      'media', coalesce((select jsonb_agg(to_jsonb(t)) from public.media t where t.user_id = v_user), '[]'::jsonb),
      'memories', coalesce((select jsonb_agg(to_jsonb(t)) from public.memories t where t.user_id = v_user), '[]'::jsonb),
      'memory_media', coalesce((select jsonb_agg(to_jsonb(t)) from public.memory_media t where t.user_id = v_user), '[]'::jsonb),
      'diary_entries', coalesce((select jsonb_agg(to_jsonb(t)) from public.diary_entries t where t.user_id = v_user), '[]'::jsonb),
      'diary_media', coalesce((select jsonb_agg(to_jsonb(t)) from public.diary_media t where t.user_id = v_user), '[]'::jsonb),
      'diary_tags', coalesce((select jsonb_agg(to_jsonb(t)) from public.diary_tags t where t.user_id = v_user), '[]'::jsonb),
      'letters', coalesce((select jsonb_agg(to_jsonb(t)) from public.letters t where t.user_id = v_user), '[]'::jsonb),
      'anniversaries', coalesce((select jsonb_agg(to_jsonb(t)) from public.anniversaries t where t.user_id = v_user), '[]'::jsonb),
      'wishes', coalesce((select jsonb_agg(to_jsonb(t)) from public.wishes t where t.user_id = v_user), '[]'::jsonb),
      'trips', coalesce((select jsonb_agg(to_jsonb(t)) from public.trips t where t.user_id = v_user), '[]'::jsonb),
      'trip_photos', coalesce((select jsonb_agg(to_jsonb(t)) from public.trip_photos t where t.user_id = v_user), '[]'::jsonb),
      'songs', coalesce((select jsonb_agg(to_jsonb(t)) from public.songs t where t.user_id = v_user), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.save_memory(uuid, timestamptz, text, text, date, uuid[]) from public, anon;
revoke all on function public.save_letter(uuid, timestamptz, text, text, date, uuid, text) from public, anon;
revoke all on function public.save_diary(uuid, timestamptz, text, text, date, uuid[], text[]) from public, anon;
revoke all on function public.list_diaries(text, text, date, date, date, uuid, integer, boolean) from public, anon;
revoke all on function public.save_wish(uuid, timestamptz, text, text, text, text, date) from public, anon;
revoke all on function public.save_trip(uuid, timestamptz, text, text, date, date, text, uuid[]) from public, anon;
revoke all on function public.save_song(uuid, timestamptz, text, text, text, uuid, text, text) from public, anon;
revoke all on function public.save_appearance(timestamptz, text, uuid, uuid) from public, anon;
revoke all on function public.restore_private(text, uuid, timestamptz) from public, anon;
revoke all on function public.browse_private(text, text, boolean, timestamptz, text, uuid, integer) from public, anon;
revoke all on function public.export_private() from public, anon;

grant execute on function public.save_memory(uuid, timestamptz, text, text, date, uuid[]) to authenticated;
grant execute on function public.save_letter(uuid, timestamptz, text, text, date, uuid, text) to authenticated;
grant execute on function public.save_diary(uuid, timestamptz, text, text, date, uuid[], text[]) to authenticated;
grant execute on function public.list_diaries(text, text, date, date, date, uuid, integer, boolean) to authenticated;
grant execute on function public.save_wish(uuid, timestamptz, text, text, text, text, date) to authenticated;
grant execute on function public.save_trip(uuid, timestamptz, text, text, date, date, text, uuid[]) to authenticated;
grant execute on function public.save_song(uuid, timestamptz, text, text, text, uuid, text, text) to authenticated;
grant execute on function public.save_appearance(timestamptz, text, uuid, uuid) to authenticated;
grant execute on function public.restore_private(text, uuid, timestamptz) to authenticated;
grant execute on function public.browse_private(text, text, boolean, timestamptz, text, uuid, integer) to authenticated;
grant execute on function public.export_private() to authenticated;
