-- =====================================================================================================
-- HMG Fitness · 07 · Groupes & Défis d'amis (adversité bienveillante, clans jusqu'à 30 amis, piques
-- pré-rédigées conformes App Store 1.2 sans texte libre, jauge collective et course hebdomadaire).
-- À exécuter APRÈS 04-moderation.sql. Transactionnel, rejouable, additif.
-- =====================================================================================================
begin;

-- -----------------------------------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------------------------------
create table if not exists public.friend_groups (
  id bigint generated always as identity primary key,
  code text not null unique check (code ~ '^[0-9A-Z]{6,8}$'),
  name text not null check (char_length(name) between 2 and 32),
  emoji text not null default '🔥' check (emoji in ('🔥', '🦍', '⚡', '🥊', '🌮', '👑', '🐺', '🏆')),
  challenge text not null default 'hebdo' check (challenge in ('hebdo', 'pacte', 'trente')),
  target_week smallint not null default 10 check (target_week between 2 and 150),
  owner_voter text references public.players(voter) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.friend_group_members (
  group_id bigint not null references public.friend_groups(id) on delete cascade,
  voter text not null references public.players(voter) on delete cascade,
  role text not null default 'membre' check (role in ('chef', 'membre')),
  joined_at timestamptz not null default now(),
  primary key (group_id, voter)
);
create index if not exists friend_group_members_voter on public.friend_group_members (voter);

create table if not exists public.friend_pokes (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.friend_groups(id) on delete cascade,
  from_voter text not null references public.players(voter) on delete cascade,
  to_voter text not null references public.players(voter) on delete cascade,
  poke_key text not null check (poke_key in ('tacos', 'devant', 'equipe', 'barre')),
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  check (from_voter <> to_voter)
);
create index if not exists friend_pokes_to on public.friend_pokes (to_voter, seen_at, created_at desc);
create index if not exists friend_pokes_from on public.friend_pokes (from_voter, created_at desc);
create index if not exists friend_pokes_group on public.friend_pokes (group_id);

-- -----------------------------------------------------------------------------------------------------
-- 2. Fonctions internes (schéma app)
-- -----------------------------------------------------------------------------------------------------
create or replace function app.group_detail(p_gid bigint, p_viewer text) returns json
  language plpgsql stable set search_path = public as $$
declare
  g public.friend_groups;
  today_paris date := app.local_day('Europe/Paris');
  w0 date := app.monday(today_paris);
  d_left int := 8 - extract(isodow from today_paris)::int;
  my_role text;
  m_json json;
  w_sum int;
begin
  select * into g from friend_groups where id = p_gid;
  if not found then return null; end if;
  select role into my_role from friend_group_members where group_id = p_gid and voter = p_viewer;

  with mbr as (
    select m.voter, m.role, m.joined_at, p.visitor_no as no, ps.pseudo,
           coalesce(pr.streak, 0) as streak, coalesce(pr.hearts, 3) as hearts,
           (select count(*)::int from checkins c
             where c.voter = m.voter and c.day >= w0 and c.day < w0 + 7
               and app.flag_score(c.flags) < app.cfgi('flag_score_exclude', 2)) as week_sessions,
           (select count(*)::int from checkins c
             where c.voter = m.voter
               and app.flag_score(c.flags) < app.cfgi('flag_score_exclude', 2)) as total_sessions,
           (select count(distinct c.club_id)::int from checkins c where c.voter = m.voter) as clubs
      from friend_group_members m
      join players p on p.voter = m.voter
      left join pseudos ps on ps.voter = m.voter
      left join profiles pr on pr.voter = m.voter
     where m.group_id = p_gid
       and (m.voter = p_viewer or (not app.is_banned(m.voter) and not app.lb_hidden(p_viewer, m.voter)))
  )
  select coalesce(sum(week_sessions), 0)::int,
         coalesce(json_agg(json_build_object(
           'no', no, 'pseudo', pseudo, 'me', voter = p_viewer, 'role', role,
           'week_sessions', week_sessions, 'total_sessions', total_sessions,
           'streak', streak, 'hearts', hearts, 'clubs', clubs
         ) order by
           case when g.challenge = 'trente' then total_sessions else week_sessions end desc,
           total_sessions desc, joined_at asc), '[]'::json)
    into w_sum, m_json
    from mbr;

  return json_build_object(
    'id', g.id, 'code', g.code, 'name', g.name, 'emoji', g.emoji,
    'challenge', g.challenge, 'target_week', g.target_week,
    'week_total', w_sum, 'days_left', d_left, 'role', coalesce(my_role, 'membre'),
    'members', m_json
  );
end $$;

-- -----------------------------------------------------------------------------------------------------
-- 3. RPC exposées aux joueurs connectés (authenticated)
-- -----------------------------------------------------------------------------------------------------
create or replace function public.my_groups(p_ack boolean default false) returns json
  language plpgsql security definer set search_path = public as $$
declare
  v text;
  g_json json;
  p_json json;
begin
  perform app.require_access();
  v := app.me();
  if v is null then return json_build_object('groups', '[]'::json, 'pokes', '[]'::json); end if;

  select coalesce(json_agg(app.group_detail(m.group_id, v) order by m.joined_at desc), '[]'::json)
    into g_json
    from friend_group_members m
   where m.voter = v;

  select coalesce(json_agg(json_build_object(
           'id', pk.id, 'group_id', pk.group_id, 'group_name', fg.name, 'group_emoji', fg.emoji,
           'from_no', p.visitor_no, 'from_pseudo', ps.pseudo,
           'poke_key', pk.poke_key, 'seen', pk.seen_at is not null, 'at', app.iso(pk.created_at)
         ) order by pk.created_at desc), '[]'::json)
    into p_json
    from (
      select * from friend_pokes
       where to_voter = v and created_at > app.now() - interval '72 hours'
         and not app.is_banned(from_voter) and not app.lb_hidden(v, from_voter)
       order by created_at desc limit 15
    ) pk
    join friend_groups fg on fg.id = pk.group_id
    join players p on p.voter = pk.from_voter
    left join pseudos ps on ps.voter = pk.from_voter;

  if coalesce(p_ack, false) then
    update friend_pokes set seen_at = app.now() where to_voter = v and seen_at is null;
  end if;

  return json_build_object('groups', g_json, 'pokes', p_json);
end $$;

create or replace function public.group_create(
  p_name text,
  p_emoji text default '🔥',
  p_challenge text default 'hebdo',
  p_target integer default 10
) returns json language plpgsql security definer set search_path = public as $$
declare
  v text;
  nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  em text := coalesce(p_emoji, '🔥');
  ch text := coalesce(p_challenge, 'hebdo');
  tg int := greatest(2, least(coalesce(p_target, 10), 150));
  cd text;
  gid bigint;
  cnt int;
  tries int := 0;
begin
  perform app.require_access();
  v := app.ensure_player();
  perform app.lock_player(v);
  if app.is_banned(v) then return json_build_object('ok', false, 'why', 'bloque'); end if;
  if char_length(nm) < 2 or char_length(nm) > 32 or nm ~ '[[:cntrl:]<>]' then
    return json_build_object('ok', false, 'why', 'nom');
  end if;
  if em not in ('🔥', '🦍', '⚡', '🥊', '🌮', '👑', '🐺', '🏆') then em := '🔥'; end if;
  if ch not in ('hebdo', 'pacte', 'trente') then ch := 'hebdo'; end if;

  select count(*) into cnt from friend_group_members where voter = v;
  if cnt >= 5 then return json_build_object('ok', false, 'why', 'max_groupes'); end if;

  loop
    tries := tries + 1;
    cd := app.random_code(6);
    exit when not exists (select 1 from friend_groups where code = cd) or tries > 10;
  end loop;

  insert into friend_groups (code, name, emoji, challenge, target_week, owner_voter)
    values (cd, nm, em, ch, tg, v) returning id into gid;
  insert into friend_group_members (group_id, voter, role) values (gid, v, 'chef');

  return json_build_object('ok', true, 'group', app.group_detail(gid, v));
end $$;

create or replace function public.group_join(p_code text) returns json
  language plpgsql security definer set search_path = public as $$
declare
  v text;
  cd text := app.code_norm(p_code);
  gid bigint;
  cnt int;
  mcnt int;
begin
  perform app.require_access();
  v := app.ensure_player();
  perform app.lock_player(v);
  if app.is_banned(v) then return json_build_object('ok', false, 'why', 'bloque'); end if;
  if app.too_many('invite', 15, interval '15 minutes') then
    return json_build_object('ok', false, 'why', 'limite');
  end if;
  if char_length(cd) < 6 or char_length(cd) > 8 then
    perform app.log_attempt('invite', false);
    return json_build_object('ok', false, 'why', 'code');
  end if;

  select id into gid from friend_groups where code = cd;
  if not found then
    perform app.log_attempt('invite', false);
    return json_build_object('ok', false, 'why', 'code');
  end if;
  perform app.log_attempt('invite', true);

  if exists (select 1 from friend_group_members where group_id = gid and voter = v) then
    return json_build_object('ok', true, 'already', true, 'group', app.group_detail(gid, v));
  end if;

  select count(*) into cnt from friend_group_members where voter = v;
  if cnt >= 5 then return json_build_object('ok', false, 'why', 'max_groupes'); end if;

  select count(*) into mcnt from friend_group_members where group_id = gid;
  if mcnt >= 30 then return json_build_object('ok', false, 'why', 'plein'); end if;

  insert into friend_group_members (group_id, voter, role) values (gid, v, 'membre') on conflict do nothing;
  return json_build_object('ok', true, 'group', app.group_detail(gid, v));
end $$;

create or replace function public.group_leave(p_group_id bigint) returns json
  language plpgsql security definer set search_path = public as $$
declare
  v text;
  nxt text;
begin
  perform app.require_access();
  v := app.me();
  if v is null or p_group_id is null then return json_build_object('ok', false, 'why', 'introuvable'); end if;
  perform app.lock_player(v);

  delete from friend_group_members where group_id = p_group_id and voter = v;
  if not found then return json_build_object('ok', false, 'why', 'introuvable'); end if;

  select voter into nxt from friend_group_members where group_id = p_group_id order by joined_at asc limit 1;
  if nxt is null then
    delete from friend_groups where id = p_group_id;
  else
    update friend_group_members set role = 'chef'
     where group_id = p_group_id and voter = nxt
       and not exists (select 1 from friend_group_members where group_id = p_group_id and role = 'chef');
    update friend_groups set owner_voter = nxt where id = p_group_id and (owner_voter is null or owner_voter = v);
  end if;
  return json_build_object('ok', true);
end $$;

create or replace function public.group_poke(p_group_id bigint, p_to_no integer, p_key text default 'tacos') returns json
  language plpgsql security definer set search_path = public as $$
declare
  v text;
  tv text;
  k text := coalesce(p_key, 'tacos');
begin
  perform app.require_access();
  v := app.ensure_player();
  perform app.lock_player(v);
  if app.is_banned(v) then return json_build_object('ok', false, 'why', 'bloque'); end if;
  if k not in ('tacos', 'devant', 'equipe', 'barre') then k := 'tacos'; end if;
  if p_group_id is null or p_to_no is null then return json_build_object('ok', false, 'why', 'introuvable'); end if;

  select voter into tv from players where visitor_no = p_to_no;
  if tv is null or tv = v then return json_build_object('ok', false, 'why', 'introuvable'); end if;
  if app.lb_hidden(tv, v) then return json_build_object('ok', false, 'why', 'introuvable'); end if;

  if not exists (select 1 from friend_group_members where group_id = p_group_id and voter = v)
     or not exists (select 1 from friend_group_members where group_id = p_group_id and voter = tv) then
    return json_build_object('ok', false, 'why', 'introuvable');
  end if;

  if exists (select 1 from friend_pokes
              where from_voter = v and to_voter = tv and created_at > app.now() - interval '2 hours') then
    return json_build_object('ok', false, 'why', 'deja_pique');
  end if;

  insert into friend_pokes (group_id, from_voter, to_voter, poke_key)
    values (p_group_id, v, tv, k);
  return json_build_object('ok', true);
end $$;

-- -----------------------------------------------------------------------------------------------------
-- 4. DROITS & RLS : tables fermées, accès exclusivement par les RPC authentifiées
-- -----------------------------------------------------------------------------------------------------
do $$
declare t text; f regprocedure; s text;
begin
  foreach t in array array['friend_groups', 'friend_group_members', 'friend_pokes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'id') then
      s := pg_get_serial_sequence('public.' || t, 'id');
      if s is not null then execute format('revoke all on sequence %s from public, anon, authenticated', s); end if;
    end if;
  end loop;
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'app'::regnamespace loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.my_groups(boolean)',
    'public.group_create(text, text, text, integer)',
    'public.group_join(text)',
    'public.group_leave(bigint)',
    'public.group_poke(bigint, integer, text)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
commit;
