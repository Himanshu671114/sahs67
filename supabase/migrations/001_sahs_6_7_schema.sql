-- ============================================================================
-- SAHS 6-7 Real-Time Class Chat Schema, Table Grants, RLS & Realtime Setup
-- Zero-login cryptographic anonymous identity (no Supabase Auth providers needed)
-- Paste and Run this entire script in your Supabase SQL Editor.
-- ============================================================================

-- 1. PROFILES TABLE (UUID-based identity, no auth.users dependency)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  avatar_id text not null,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_length_chk check (
    char_length(trim(username)) between 2 and 24
  ),
  constraint profiles_avatar_id_chk check (
    avatar_id in (
      'fox',
      'frog',
      'duck',
      'bunny',
      'bot',
      'cat',
      'shiba',
      'owl',
      'axolotl',
      'bear'
    )
  )
);

alter table public.profiles
  alter column id set default gen_random_uuid();
alter table public.profiles
  add column if not exists last_seen timestamptz not null default now();
alter table public.profiles
  add column if not exists created_at timestamptz not null default now();
alter table public.profiles
  add column if not exists updated_at timestamptz not null default now();

-- Drop any legacy auth.users FK on profiles
do $$
declare
  fk_name text;
begin
  for fk_name in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'f'
  loop
    execute format('alter table public.profiles drop constraint %I', fk_name);
  end loop;
end;
$$;

drop index if exists public.profiles_username_lower_uidx;

-- 2. PRIVATE PROFILE SECRETS TABLE (strictly inaccessible to clients)
create table if not exists public.profile_secrets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  secret_hash text not null,
  created_at timestamptz not null default now()
);

-- 3. ROOMS TABLE
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_name text not null unique,
  description text not null default 'A place for classmates to talk',
  created_at timestamptz not null default now()
);

alter table public.rooms
  add column if not exists description text not null default 'A place for classmates to talk';

insert into public.rooms (room_name, description)
values ('SAHS 6-7', 'A place for classmates to talk')
on conflict (room_name) do nothing;

-- 4. ROOM MEMBERS TABLE
create table if not exists public.room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  constraint room_members_unique_member unique (room_id, user_id)
);

-- Ensure room_members.user_id references public.profiles(id) even if migrated from old auth.users FK
do $$
declare
  fk_name text;
begin
  for fk_name in
    select c.conname
    from pg_constraint c
    join pg_class rel on rel.oid = c.confrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where c.conrelid = 'public.room_members'::regclass
      and c.contype = 'f'
      and nsp.nspname = 'auth'
  loop
    execute format('alter table public.room_members drop constraint %I', fk_name);
  end loop;

  if not exists (
    select 1
    from pg_constraint c
    join pg_class rel on rel.oid = c.confrelid
    where c.conrelid = 'public.room_members'::regclass
      and c.contype = 'f'
      and rel.relname = 'profiles'
      and rel.relnamespace = 'public'::regnamespace
  ) then
    alter table public.room_members
      add constraint room_members_user_id_fkey
      foreign key (user_id) references public.profiles (id) on delete cascade;
  end if;
end;
$$;

create index if not exists room_members_room_id_idx
  on public.room_members (room_id);

create index if not exists room_members_user_id_idx
  on public.room_members (user_id);

-- 5. MESSAGES TABLE
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null,
  reply_to_id uuid null references public.messages (id) on delete set null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  constraint messages_content_chk check (
    char_length(trim(content)) between 1 and 2000
  )
);

alter table public.messages
  add column if not exists reply_to_id uuid null references public.messages (id) on delete set null;
alter table public.messages
  add column if not exists is_pinned boolean not null default false;

do $$
declare
  fk_name text;
begin
  for fk_name in
    select c.conname
    from pg_constraint c
    join pg_class rel on rel.oid = c.confrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where c.conrelid = 'public.messages'::regclass
      and c.contype = 'f'
      and nsp.nspname = 'auth'
  loop
    execute format('alter table public.messages drop constraint %I', fk_name);
  end loop;

  if not exists (
    select 1
    from pg_constraint c
    join pg_class rel on rel.oid = c.confrelid
    where c.conrelid = 'public.messages'::regclass
      and c.contype = 'f'
      and rel.relname = 'profiles'
      and rel.relnamespace = 'public'::regnamespace
  ) then
    alter table public.messages
      add constraint messages_user_id_fkey
      foreign key (user_id) references public.profiles (id) on delete cascade;
  end if;
end;
$$;

create index if not exists messages_room_created_idx
  on public.messages (room_id, created_at asc);

create index if not exists messages_user_id_idx
  on public.messages (user_id);

-- 6. MESSAGE REACTIONS TABLE
create table if not exists public.message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  constraint message_reactions_emoji_chk check (char_length(emoji) between 1 and 16),
  constraint message_reactions_unique unique (message_id, user_id, emoji)
);

do $$
declare
  fk_name text;
begin
  for fk_name in
    select c.conname
    from pg_constraint c
    join pg_class rel on rel.oid = c.confrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where c.conrelid = 'public.message_reactions'::regclass
      and c.contype = 'f'
      and nsp.nspname = 'auth'
  loop
    execute format('alter table public.message_reactions drop constraint %I', fk_name);
  end loop;

  if not exists (
    select 1
    from pg_constraint c
    join pg_class rel on rel.oid = c.confrelid
    where c.conrelid = 'public.message_reactions'::regclass
      and c.contype = 'f'
      and rel.relname = 'profiles'
      and rel.relnamespace = 'public'::regnamespace
  ) then
    alter table public.message_reactions
      add constraint message_reactions_user_id_fkey
      foreign key (user_id) references public.profiles (id) on delete cascade;
  end if;
end;
$$;

create index if not exists message_reactions_message_id_idx
  on public.message_reactions (message_id);

-- ============================================================================
-- TRIGGERS & CRYPTOGRAPHIC VERIFICATION HELPERS
-- ============================================================================

create or replace function public.handle_profile_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_profile_updated_at();

create or replace function public.handle_new_profile_join_sahs()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sahs_room_id uuid;
begin
  select r.id into sahs_room_id
  from public.rooms r
  where r.room_name = 'SAHS 6-7'
  limit 1;

  if sahs_room_id is not null then
    insert into public.room_members (room_id, user_id)
    values (sahs_room_id, new.id)
    on conflict (room_id, user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profile_join_sahs on public.profiles;
create trigger trg_profile_join_sahs
  after insert on public.profiles
  for each row
  execute function public.handle_new_profile_join_sahs();

create or replace function public.verify_user_secret(
  p_user_id uuid,
  p_secret text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_user_id is not null
    and p_secret is not null
    and char_length(p_secret) >= 32
    and exists (
      select 1
      from public.profile_secrets ps
      where ps.user_id = p_user_id
        and ps.secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
    );
$$;

-- ============================================================================
-- SERVER-VALIDATED RPC API (Prevents impersonation & unauthorized mutations)
-- ============================================================================

create or replace function public.register_anonymous_profile(
  p_username text,
  p_avatar_id text
)
returns table (
  id uuid,
  username text,
  avatar_id text,
  last_seen timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  secret_token text
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_username text;
  v_user_id uuid;
  v_secret text;
  v_hash text;
  v_room_id uuid;
begin
  v_username := trim(regexp_replace(coalesce(p_username, ''), '\s+', ' ', 'g'));
  if char_length(v_username) < 2 or char_length(v_username) > 24 then
    raise exception 'Username must be between 2 and 24 characters.';
  end if;

  if p_avatar_id not in ('fox','frog','duck','bunny','bot','cat','shiba','owl','axolotl','bear') then
    raise exception 'Invalid avatar selection.';
  end if;

  v_user_id := gen_random_uuid();
  v_secret := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_hash := encode(sha256(convert_to(v_secret, 'UTF8')), 'hex');

  insert into public.profiles (id, username, avatar_id, last_seen)
  values (v_user_id, v_username, p_avatar_id, now());

  insert into public.profile_secrets (user_id, secret_hash)
  values (v_user_id, v_hash);

  select r.id into v_room_id
  from public.rooms r
  where r.room_name = 'SAHS 6-7'
  limit 1;

  if v_room_id is null then
    insert into public.rooms (room_name, description)
    values ('SAHS 6-7', 'A place for classmates to talk')
    on conflict (room_name) do nothing
    returning rooms.id into v_room_id;

    if v_room_id is null then
      select r.id into v_room_id from public.rooms r where r.room_name = 'SAHS 6-7' limit 1;
    end if;
  end if;

  insert into public.room_members (room_id, user_id)
  values (v_room_id, v_user_id)
  on conflict (room_id, user_id) do nothing;

  return query
  select p.id, p.username, p.avatar_id, p.last_seen, p.created_at, p.updated_at, v_secret
  from public.profiles p
  where p.id = v_user_id;
end;
$$;

create or replace function public.get_verified_profile(
  p_user_id uuid,
  p_secret text
)
returns table (
  id uuid,
  username text,
  avatar_id text,
  last_seen timestamptz,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if not public.verify_user_secret(p_user_id, p_secret) then
    return;
  end if;

  return query
  select p.id, p.username, p.avatar_id, p.last_seen, p.created_at, p.updated_at
  from public.profiles p
  where p.id = p_user_id;
end;
$$;

create or replace function public.update_anonymous_profile(
  p_user_id uuid,
  p_secret text,
  p_username text,
  p_avatar_id text
)
returns table (
  id uuid,
  username text,
  avatar_id text,
  last_seen timestamptz,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_username text;
begin
  if not public.verify_user_secret(p_user_id, p_secret) then
    raise exception 'Invalid profile credentials.';
  end if;

  v_username := trim(regexp_replace(coalesce(p_username, ''), '\s+', ' ', 'g'));
  if char_length(v_username) < 2 or char_length(v_username) > 24 then
    raise exception 'Username must be between 2 and 24 characters.';
  end if;

  if p_avatar_id not in ('fox','frog','duck','bunny','bot','cat','shiba','owl','axolotl','bear') then
    raise exception 'Invalid avatar selection.';
  end if;

  update public.profiles
  set username = v_username,
      avatar_id = p_avatar_id,
      updated_at = now()
  where profiles.id = p_user_id;

  return query
  select p.id, p.username, p.avatar_id, p.last_seen, p.created_at, p.updated_at
  from public.profiles p
  where p.id = p_user_id;
end;
$$;

create or replace function public.touch_last_seen(
  p_user_id uuid,
  p_secret text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.verify_user_secret(p_user_id, p_secret) then
    update public.profiles
    set last_seen = now()
    where id = p_user_id;
  end if;
end;
$$;

create or replace function public.ensure_sahs_membership_for_user(
  p_user_id uuid,
  p_secret text
)
returns table (
  id uuid,
  room_name text,
  description text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  sahs_room_id uuid;
begin
  if not public.verify_user_secret(p_user_id, p_secret) then
    raise exception 'Invalid profile credentials.';
  end if;

  select r.id into sahs_room_id
  from public.rooms r
  where r.room_name = 'SAHS 6-7'
  limit 1;

  if sahs_room_id is null then
    insert into public.rooms (room_name, description)
    values ('SAHS 6-7', 'A place for classmates to talk')
    on conflict (room_name) do nothing
    returning rooms.id into sahs_room_id;

    if sahs_room_id is null then
      select r.id into sahs_room_id
      from public.rooms r
      where r.room_name = 'SAHS 6-7'
      limit 1;
    end if;
  end if;

  insert into public.room_members (room_id, user_id)
  values (sahs_room_id, p_user_id)
  on conflict (room_id, user_id) do nothing;

  return query
  select r.id, r.room_name, r.description, r.created_at
  from public.rooms r
  where r.id = sahs_room_id;
end;
$$;

create or replace function public.send_room_message(
  p_room_id uuid,
  p_user_id uuid,
  p_secret text,
  p_content text,
  p_reply_to_id uuid default null
)
returns table (
  id uuid,
  room_id uuid,
  user_id uuid,
  content text,
  reply_to_id uuid,
  is_pinned boolean,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_content text;
  v_reply_to_id uuid;
  v_new_id uuid;
begin
  if not public.verify_user_secret(p_user_id, p_secret) then
    raise exception 'Unauthorized.';
  end if;

  if not exists (
    select 1 from public.room_members rm
    where rm.room_id = p_room_id and rm.user_id = p_user_id
  ) then
    raise exception 'Not a member of this room.';
  end if;

  v_content := trim(coalesce(p_content, ''));
  if char_length(v_content) < 1 or char_length(v_content) > 2000 then
    raise exception 'Message must be between 1 and 2000 characters.';
  end if;

  v_reply_to_id := p_reply_to_id;
  if v_reply_to_id is not null and not exists (
    select 1 from public.messages m
    where m.id = v_reply_to_id and m.room_id = p_room_id
  ) then
    v_reply_to_id := null;
  end if;

  insert into public.messages (room_id, user_id, content, reply_to_id)
  values (p_room_id, p_user_id, v_content, v_reply_to_id)
  returning messages.id into v_new_id;

  return query
  select m.id, m.room_id, m.user_id, m.content, m.reply_to_id, m.is_pinned, m.created_at
  from public.messages m
  where m.id = v_new_id;
end;
$$;

create or replace function public.delete_own_message(
  p_message_id uuid,
  p_user_id uuid,
  p_secret text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  if not public.verify_user_secret(p_user_id, p_secret) then
    raise exception 'Unauthorized.';
  end if;

  delete from public.messages
  where id = p_message_id
    and user_id = p_user_id;

  get diagnostics deleted_count = row_count;
  return deleted_count > 0;
end;
$$;

create or replace function public.toggle_message_pin_for_user(
  p_message_id uuid,
  p_user_id uuid,
  p_secret text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  msg_room_id uuid;
  next_pinned boolean;
begin
  if not public.verify_user_secret(p_user_id, p_secret) then
    raise exception 'Unauthorized.';
  end if;

  select m.room_id, not m.is_pinned
  into msg_room_id, next_pinned
  from public.messages m
  where m.id = p_message_id;

  if msg_room_id is null then
    raise exception 'Message not found.';
  end if;

  if not exists (
    select 1 from public.room_members rm
    where rm.room_id = msg_room_id and rm.user_id = p_user_id
  ) then
    raise exception 'Not authorized for this room.';
  end if;

  update public.messages
  set is_pinned = next_pinned
  where id = p_message_id;

  return next_pinned;
end;
$$;

create or replace function public.toggle_message_reaction_for_user(
  p_message_id uuid,
  p_user_id uuid,
  p_secret text,
  p_emoji text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  msg_room_id uuid;
  v_emoji text;
begin
  if not public.verify_user_secret(p_user_id, p_secret) then
    raise exception 'Unauthorized.';
  end if;

  v_emoji := trim(coalesce(p_emoji, ''));
  if char_length(v_emoji) < 1 or char_length(v_emoji) > 16 then
    raise exception 'Invalid emoji.';
  end if;

  select m.room_id into msg_room_id
  from public.messages m
  where m.id = p_message_id;

  if msg_room_id is null then
    raise exception 'Message not found.';
  end if;

  if not exists (
    select 1 from public.room_members rm
    where rm.room_id = msg_room_id and rm.user_id = p_user_id
  ) then
    raise exception 'Not authorized for this room.';
  end if;

  if exists (
    select 1 from public.message_reactions mr
    where mr.message_id = p_message_id
      and mr.user_id = p_user_id
      and mr.emoji = v_emoji
  ) then
    delete from public.message_reactions
    where message_id = p_message_id
      and user_id = p_user_id
      and emoji = v_emoji;
    return false;
  else
    insert into public.message_reactions (message_id, user_id, emoji)
    values (p_message_id, p_user_id, v_emoji)
    on conflict (message_id, user_id, emoji) do nothing;
    return true;
  end if;
end;
$$;

-- ============================================================================
-- TABLE PRIVILEGES & ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- Lock down profile_secrets completely from direct client access
revoke all on public.profile_secrets from anon, authenticated, public;

-- Allow SELECT only on chat tables; block direct INSERT/UPDATE/DELETE from clients
revoke all on public.profiles, public.rooms, public.room_members, public.messages, public.message_reactions from anon, authenticated;
grant select on public.profiles, public.rooms, public.room_members, public.messages, public.message_reactions to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.profile_secrets enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;

drop policy if exists "Authenticated users can view profiles" on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "SAHS profiles are readable" on public.profiles;
create policy "SAHS profiles are readable"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Room members can view their rooms" on public.rooms;
drop policy if exists "SAHS room metadata is readable" on public.rooms;
create policy "SAHS room metadata is readable"
  on public.rooms
  for select
  to anon, authenticated
  using (room_name = 'SAHS 6-7');

drop policy if exists "Room members can view room membership" on public.room_members;
drop policy if exists "SAHS room membership is readable" on public.room_members;
create policy "SAHS room membership is readable"
  on public.room_members
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.rooms r
      where r.id = room_id and r.room_name = 'SAHS 6-7'
    )
  );

drop policy if exists "Room members can read messages" on public.messages;
drop policy if exists "Room members can send messages as themselves" on public.messages;
drop policy if exists "Users can delete only their own messages" on public.messages;
drop policy if exists "SAHS messages are readable" on public.messages;
create policy "SAHS messages are readable"
  on public.messages
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.rooms r
      where r.id = room_id and r.room_name = 'SAHS 6-7'
    )
  );

drop policy if exists "Room members can read reactions" on public.message_reactions;
drop policy if exists "Room members can add reactions as themselves" on public.message_reactions;
drop policy if exists "Users can remove only their own reactions" on public.message_reactions;
drop policy if exists "SAHS reactions are readable" on public.message_reactions;
create policy "SAHS reactions are readable"
  on public.message_reactions
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.messages m
      join public.rooms r on r.id = m.room_id
      where m.id = message_id and r.room_name = 'SAHS 6-7'
    )
  );

grant execute on function public.register_anonymous_profile(text, text) to anon, authenticated;
grant execute on function public.get_verified_profile(uuid, text) to anon, authenticated;
grant execute on function public.update_anonymous_profile(uuid, text, text, text) to anon, authenticated;
grant execute on function public.touch_last_seen(uuid, text) to anon, authenticated;
grant execute on function public.ensure_sahs_membership_for_user(uuid, text) to anon, authenticated;
grant execute on function public.send_room_message(uuid, uuid, text, text, uuid) to anon, authenticated;
grant execute on function public.delete_own_message(uuid, uuid, text) to anon, authenticated;
grant execute on function public.toggle_message_pin_for_user(uuid, uuid, text) to anon, authenticated;
grant execute on function public.toggle_message_reaction_for_user(uuid, uuid, text, text) to anon, authenticated;

-- ============================================================================
-- REALTIME PUBLICATION, REPLICA IDENTITY & SCHEMA CACHE RELOAD
-- ============================================================================

alter table public.messages replica identity full;
alter table public.profiles replica identity full;
alter table public.room_members replica identity full;
alter table public.message_reactions replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'room_members'
  ) then
    alter publication supabase_realtime add table public.room_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'message_reactions'
  ) then
    alter publication supabase_realtime add table public.message_reactions;
  end if;
end;
$$;

notify pgrst, 'reload schema';
