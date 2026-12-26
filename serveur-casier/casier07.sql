-- =====================================================================================================
-- Casier 07 : la base du jeu, telle qu'elle tourne sur le projet Supabase « hmgfitness » (Paris).
-- Relevé du 26 décembre 2026. Ce fichier sert de trace et aux tests locaux (tester.sh).
-- À ne jamais jouer sur l'ancien projet « hmg-fitness » : lui garde son dossier supabase/.
--
--   letters  : une invitation, la réponse de l'ami, 30 jours au plus.
--   copies   : une partie chiffrée par le téléphone, le temps d'en changer, 48 heures au plus.
--   capacity : combien d'invitations et de copies ont été ouvertes dans la journée (plafonds).
--
-- Le téléphone tire les secrets au hasard. La base n'en garde que l'empreinte SHA-256.
-- Le site ne voit que deux fonctions, c07_duo et c07_transfer. Aucune table n'est exposée.
-- =====================================================================================================
create extension if not exists pg_cron;

create schema if not exists casier07;
revoke all on schema casier07 from public;
grant usage on schema casier07 to anon, authenticated;

create table if not exists casier07.letters (
  ballot   bytea primary key,
  reader   bytea not null unique,
  answer   smallint check (answer in (0, 1)),
  until_ts timestamptz not null default now() + interval '30 days'
);
create index if not exists letters_until_ts_idx on casier07.letters (until_ts);

create table if not exists casier07.copies (
  id       bytea primary key,
  packet   text not null check (octet_length(packet) <= 4096),
  until_ts timestamptz not null default now() + interval '48 hours'
);
create index if not exists copies_until_ts_idx on casier07.copies (until_ts);

create table if not exists casier07.capacity (
  slot    date primary key,
  letters integer not null default 0,
  copies  integer not null default 0
);

alter table casier07.letters  enable row level security;
alter table casier07.copies   enable row level security;
alter table casier07.capacity enable row level security;
revoke all on all tables in schema casier07 from public, anon, authenticated, service_role;

-- Compte une ouverture dans la journée. Faux quand le plafond est atteint.
create or replace function casier07.reserve(is_copy boolean) returns boolean
language plpgsql set search_path to '' as $function$
begin
  insert into casier07.capacity(slot, letters, copies)
    values(current_date, (not is_copy)::int, is_copy::int)
    on conflict(slot) do update
      set letters=capacity.letters+excluded.letters, copies=capacity.copies+excluded.copies
      where (is_copy and capacity.copies<2000) or (not is_copy and capacity.letters<10000);
  return found;
end $function$;

-- create : le joueur ouvre une invitation (created, conflict, full)
-- vote   : l'ami répond, la première réponse compte (sent, taken, gone)
-- read   : le joueur relève la réponse (0, 1, waiting, gone)
-- close  : le joueur ouvre l'épisode ; lit la réponse ou ferme l'invitation, en une seule opération (0, 1, closed, gone)
-- remove : le joueur efface l'invitation (closed)
-- Dans close, « for update » empêche une réponse de se glisser entre la lecture et la fermeture.
create or replace function casier07.duo(op text, token text, owner_key text, pick integer) returns text
language plpgsql security definer set search_path to '' as $function$
declare
  k bytea;
  a smallint;
begin
  if token is null or octet_length(token)<>32 or token !~ '^[A-F0-9]{32}$' then return 'invalid'; end if;
  k:=sha256(decode(token,'hex'));
  if op='create' then
    if owner_key is null or octet_length(owner_key)<>32 or owner_key !~ '^[A-F0-9]{32}$'
      or token=owner_key then return 'invalid'; end if;
    if not casier07.reserve(false) then return 'full'; end if;
    insert into casier07.letters(ballot,reader) values(k,sha256(decode(owner_key,'hex'))) on conflict do nothing;
    if found then return 'created'; end if;
    return 'conflict';
  elsif op='vote' then
    if pick is null or pick not in (0,1) then return 'invalid'; end if;
    update casier07.letters set answer=pick where ballot=k and answer is null and until_ts>now();
    if found then return 'sent'; end if;
    select answer into a from casier07.letters where ballot=k and until_ts>now();
    if not found then return 'gone'; end if;
    if a=pick then return 'sent'; end if;
    return 'taken';
  elsif op='read' then
    select answer into a from casier07.letters where reader=k and until_ts>now();
  elsif op='close' then
    select answer into a from casier07.letters where reader=k and until_ts>now() for update;
    if found and a is null then
      delete from casier07.letters where reader=k;
      return 'closed';
    end if;
  elsif op='remove' then
    delete from casier07.letters where reader=k;
    return 'closed';
  else return 'invalid';
  end if;
  if not found then return 'gone'; end if;
  return coalesce(a::text,'waiting');
end $function$;

-- save : dépose une partie déjà chiffrée (saved, conflict, full) ; read : la reprend (le paquet, gone) ; remove : l'efface (closed)
create or replace function casier07.transfer(op text, address text, payload text) returns text
language plpgsql security definer set search_path to '' as $function$
declare
  k bytea;
  result text;
begin
  if address is null or octet_length(address)<>64 or address !~ '^[A-F0-9]{64}$' then return 'invalid'; end if;
  k:=sha256(decode(address,'hex'));
  if op='save' then
    if payload is null or octet_length(payload) not between 40 and 4096
      or payload !~ '^[A-Za-z0-9+/]+={0,2}$' then return 'invalid'; end if;
    if not casier07.reserve(true) then return 'full'; end if;
    insert into casier07.copies(id,packet) values(k,payload) on conflict do nothing;
    if found then return 'saved'; end if;
    return 'conflict';
  elsif op='read' then
    select packet into result from casier07.copies where id=k and until_ts>now();
    return coalesce(result,'gone');
  elsif op='remove' then
    delete from casier07.copies where id=k;
    return 'closed';
  end if;
  return 'invalid';
end $function$;

create or replace function public.c07_duo(op text, token text, owner_key text default null, pick integer default null) returns text
language sql set search_path to '' as $function$
  select casier07.duo(op,token,owner_key,pick);
$function$;

create or replace function public.c07_transfer(op text, address text, payload text default null) returns text
language sql set search_path to '' as $function$
  select casier07.transfer(op,address,payload);
$function$;

revoke execute on function casier07.reserve(boolean) from public, anon, authenticated, service_role;
revoke execute on function casier07.duo(text,text,text,integer), casier07.transfer(text,text,text),
  public.c07_duo(text,text,text,integer), public.c07_transfer(text,text,text) from public, service_role;
grant execute on function casier07.duo(text,text,text,integer), casier07.transfer(text,text,text),
  public.c07_duo(text,text,text,integer), public.c07_transfer(text,text,text) to anon, authenticated;

select cron.schedule('casier07_expiry', '17 * * * *', $$
  delete from casier07.letters where until_ts<=now();
  delete from casier07.copies where until_ts<=now();
  delete from casier07.capacity where slot<current_date-1;
$$);
