-- =====================================================================================================
-- HMG Fitness, les équipes (projet Supabase « hmgfitness », Paris). Peut être rejoué sans rien perdre.
-- Le site n'a qu'une clé publique : elle n'ouvre que la fonction public.hmg(op, t, a). Aucune table n'est lisible.
--   op = l'action, t = le jeton secret de l'appareil (seule son empreinte est gardée), a = les paramètres.
-- Toute réponse est un objet ; en cas de refus : {"err": "…"}.
-- Aucune adresse IP, aucun e-mail, aucun mot de passe.
-- =====================================================================================================
create schema if not exists hmg;
revoke all on schema hmg from public;
grant usage on schema hmg to anon, authenticated;

create table if not exists hmg.cles_coach (
  empreinte bytea primary key, reste int not null, fin timestamptz not null);          -- qui peut créer une équipe
create table if not exists hmg.equipes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 1 and 40),
  invite text not null unique,
  cree timestamptz not null default now(), vivante timestamptz not null default now());
-- chaque équipe a un objectif ; les équipes d'un même coach partagent le même « groupe », et un membre passe librement de l'une à l'autre
alter table hmg.equipes add column if not exists objectif text not null default 'tout' check (objectif in ('tout', 'bas', 'haut'));
alter table hmg.equipes add column if not exists groupe uuid not null default gen_random_uuid();
create index if not exists equipes_groupe on hmg.equipes (groupe);
create table if not exists hmg.membres (
  id uuid primary key default gen_random_uuid(),
  equipe uuid not null references hmg.equipes on delete cascade,
  nom text not null check (char_length(nom) between 1 and 20),
  coach boolean not null default false,
  teinte smallint not null default 0,
  photo text check (octet_length(photo) <= 60000), photo_v int not null default 0,
  code bytea not null unique,                                                           -- empreinte du code de secours
  arrive timestamptz not null default now());
create unique index if not exists un_coach on hmg.membres (equipe) where coach;
create index if not exists membres_equipe on hmg.membres (equipe);
create table if not exists hmg.appareils (
  empreinte bytea primary key, membre uuid not null references hmg.membres on delete cascade,
  vu timestamptz not null default now());
create index if not exists appareils_membre on hmg.appareils (membre);
create table if not exists hmg.programmes (
  equipe uuid not null references hmg.equipes on delete cascade,
  semaine date not null check (extract(isodow from semaine) = 1),
  data jsonb not null, publie timestamptz, modifie timestamptz not null default now(),
  primary key (equipe, semaine));
create table if not exists hmg.seances (
  membre uuid not null references hmg.membres on delete cascade,
  semaine date not null, seance text not null check (seance ~ '^[a-z0-9]{1,16}$'),
  titre text not null check (char_length(titre) between 1 and 60),
  jour date not null, data jsonb not null, ressenti smallint check (ressenti between 1 and 3),
  fait timestamptz not null default now(),
  primary key (membre, semaine, seance));
create table if not exists hmg.messages (
  id bigint generated always as identity primary key,
  equipe uuid not null references hmg.equipes on delete cascade,
  prive uuid references hmg.membres on delete cascade,                                  -- vide : toute l'équipe ; sinon : ce membre et le coach
  auteur uuid not null references hmg.membres on delete cascade,
  genre text not null check (genre in ('texte', 'seance', 'programme', 'arrivee')),
  texte text not null default '' check (char_length(texte) <= 1000),
  titre text check (char_length(titre) <= 60),
  envoye timestamptz not null default now());
create index if not exists messages_fil on hmg.messages (equipe, prive, id);
create index if not exists messages_prive on hmg.messages (prive);
create index if not exists messages_auteur on hmg.messages (auteur, envoye);
create table if not exists hmg.bravos (
  message bigint not null references hmg.messages on delete cascade,
  membre uuid not null references hmg.membres on delete cascade, primary key (message, membre));
create index if not exists bravos_membre on hmg.bravos (membre);
create table if not exists hmg.lus (
  membre uuid not null references hmg.membres on delete cascade,
  fil uuid not null, dernier bigint not null, primary key (membre, fil));               -- fil = l'équipe, ou le membre du fil privé
create table if not exists hmg.voix (
  id uuid primary key default gen_random_uuid(),
  equipe uuid not null references hmg.equipes on delete cascade,
  type text not null check (type in ('audio/mp4', 'audio/webm', 'audio/ogg', 'audio/mpeg')),
  son text not null check (octet_length(son) <= 900000), cree timestamptz not null default now());
create index if not exists voix_equipe on hmg.voix (equipe);
create table if not exists hmg.videos (
  nom text primary key check (nom ~ '^[a-f0-9-]{36}\.(mp4|mov|webm)$'),
  equipe uuid references hmg.equipes on delete set null,
  etat text not null default 'attente' check (etat in ('attente', 'prete', 'retrait')), cree timestamptz not null default now());
create index if not exists videos_equipe on hmg.videos (equipe);
create table if not exists hmg.compteurs (jour date not null, quoi text not null, n int not null, primary key (jour, quoi));

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'hmg' loop
    execute format('alter table hmg.%I enable row level security', t);
    execute format('revoke all on hmg.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------- petites aides
create or replace function hmg.aujourdhui() returns date language sql stable set search_path to '' as
$$ select (now() at time zone 'Europe/Paris')::date $$;
create or replace function hmg.lundi(d date) returns date language sql immutable set search_path to '' as
$$ select d - (extract(isodow from d)::int - 1) $$;
-- n caractères au hasard, sans I, L, O ni U (5 bits chacun ; les octets 6 et 8 d'un uuid v4 ne sont pas entièrement au hasard)
create or replace function hmg.hasard(n int) returns text language plpgsql volatile set search_path to '' as $$
declare r text := ''; o bytea; i int;
begin
  while length(r) < n loop
    o := uuid_send(gen_random_uuid());
    for i in 0..15 loop
      if i not in (6, 8) and length(r) < n then r := r || substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', (get_byte(o, i) & 31) + 1, 1); end if;
    end loop;
  end loop;
  return r;
end $$;
create or replace function hmg.empreinte(t text) returns bytea language sql immutable set search_path to '' as
$$ select sha256(convert_to(t, 'UTF8')) $$;
create or replace function hmg.propre(t text, n int) returns text language sql immutable set search_path to '' as
$$ select left(btrim(regexp_replace(coalesce(t, ''), '[[:cntrl:]\u200b-\u200f\u202a-\u202e\u2066-\u2069]+', ' ', 'g')), n) $$;
create or replace function hmg.code_net(t text) returns text language sql immutable set search_path to '' as
$$ select translate(regexp_replace(upper(coalesce(t, '')), '[^0-9A-Z]', '', 'g'), 'OIL', '011') $$;
-- plafond par jour, pour tout le site : protège la base gratuite
create or replace function hmg.plafond(q text, maxi int) returns boolean language plpgsql set search_path to '' as $$
begin
  insert into hmg.compteurs values (current_date, q, 1)
    on conflict (jour, quoi) do update set n = compteurs.n + 1 where compteurs.n < maxi;
  return found;
end $$;
create or replace function hmg.ouvrir(m uuid) returns text language plpgsql set search_path to '' as $$
declare j text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into hmg.appareils (empreinte, membre) values (hmg.empreinte(j), m);
  -- dix appareils au plus : les plus anciens sont oubliés
  delete from hmg.appareils where membre = m and empreinte not in
    (select empreinte from hmg.appareils where membre = m order by vu desc, empreinte limit 10);
  return j;
end $$;
-- un programme lisible : 1 à 7 séances, 1 à 15 exercices chacune
create or replace function hmg.programme_ok(d jsonb) returns boolean language plpgsql immutable set search_path to '' as $$
declare s jsonb; e jsonb;
begin
  if d is null or jsonb_typeof(d) <> 'object' or octet_length(d::text) > 60000 or jsonb_typeof(d->'seances') is distinct from 'array'
    or jsonb_array_length(d->'seances') not between 1 and 7 then return false; end if;
  for s in select * from jsonb_array_elements(d->'seances') loop
    if jsonb_typeof(s) <> 'object' or coalesce(s->>'id', '') !~ '^[a-z0-9]{1,16}$' or char_length(coalesce(s->>'titre', '')) not between 1 and 60
      or jsonb_typeof(s->'exos') is distinct from 'array' or jsonb_array_length(s->'exos') not between 1 and 15 then return false; end if;
    for e in select * from jsonb_array_elements(s->'exos') loop
      if jsonb_typeof(e) <> 'object' or char_length(coalesce(e->>'nom', '')) not between 1 and 60
        or jsonb_typeof(e->'series') is distinct from 'number' or (e->>'series')::numeric not between 1 and 10
        or jsonb_typeof(e->'reps') is distinct from 'number' or (e->>'reps')::numeric not between 1 and 3600
        or jsonb_typeof(e->'repos') is distinct from 'number' or (e->>'repos')::numeric not between 0 and 600
        then return false; end if;
    end loop;
  end loop;
  return (select count(distinct x->>'id') = count(*) from jsonb_array_elements(d->'seances') x);
end $$;

-- les équipes du même coach, pour choisir la sienne ou passer de l'une à l'autre
create or replace function hmg.soeurs(gr uuid) returns jsonb language sql stable set search_path to '' as
$$ select jsonb_agg(jsonb_build_object('id', e.id, 'nom', e.nom, 'objectif', e.objectif, 'invite', e.invite,
    'membres', (select count(*) from hmg.membres where equipe = e.id and not coach)) order by e.cree, e.id) from hmg.equipes e where e.groupe = gr $$;
-- --------------------------------------------------------------------------------------- l'état complet
create or replace function hmg.etat(m hmg.membres) returns jsonb language plpgsql stable set search_path to '' as $$
declare
  e hmg.equipes; auj date := hmg.aujourdhui(); lun date := hmg.lundi(hmg.aujourdhui()); r jsonb;
begin
  select * into e from hmg.equipes where id = m.equipe;
  r := jsonb_build_object(
    'moi', jsonb_build_object('id', m.id, 'nom', m.nom, 'coach', m.coach),
    'equipe', jsonb_build_object('id', e.id, 'nom', e.nom, 'invite', e.invite, 'objectif', e.objectif), 'equipes', hmg.soeurs(e.groupe),
    'jour', auj, 'lundi', lun,
    'membres', (select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'coach', coach, 't', teinte, 'p', photo_v) order by coach desc, arrive, id)
      from hmg.membres where equipe = m.equipe),
    'programme', (select jsonb_build_object('semaine', semaine, 'data', data) from hmg.programmes
      where equipe = m.equipe and publie is not null and semaine <= lun order by semaine desc limit 1),
    'prochain', (select jsonb_build_object('semaine', semaine, 'data', data) from hmg.programmes
      where equipe = m.equipe and publie is not null and semaine = lun + 7),
    'faites', coalesce((select jsonb_agg(jsonb_build_object('m', s.membre, 's', s.seance, 'j', s.jour) order by s.fait)
      from hmg.seances s join hmg.membres x on x.id = s.membre where x.equipe = m.equipe and s.semaine = lun), '[]'),
    -- la dernière charge de chaque exercice, pour la proposer la fois suivante
    'charges', coalesce((select jsonb_object_agg(k, kg) from (
      select distinct on (x->>'k') x->>'k' k, x->'kg' kg from hmg.seances s, jsonb_array_elements(s.data) x
      where s.membre = m.id and jsonb_typeof(x->'kg') = 'number' and x->>'k' is not null order by x->>'k', s.fait desc) c), '{}'),
    'nonlus', jsonb_build_object(
      'equipe', (select count(*) from hmg.messages where equipe = m.equipe and prive is null and auteur <> m.id
        and id > coalesce((select dernier from hmg.lus where membre = m.id and fil = m.equipe), 0)),
      'prives', coalesce((select jsonb_object_agg(prive, n) from (select g.prive, count(*) n from hmg.messages g
        where g.equipe = m.equipe and g.prive is not null and (m.coach or g.prive = m.id) and g.auteur <> m.id
        and g.id > coalesce((select dernier from hmg.lus where membre = m.id and fil = g.prive), 0) group by g.prive) z), '{}')));
  if m.coach then
    r := r || jsonb_build_object('suivi', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'arrive', (x.arrive at time zone 'Europe/Paris')::date,
        'derniere', d.j, 'total', d.n, 'ressenti', d.f) order by coalesce(d.j, (x.arrive at time zone 'Europe/Paris')::date))
      from hmg.membres x left join lateral (select max(jour) j, count(*) n, (array_agg(ressenti order by fait desc))[1] f
        from hmg.seances where membre = x.id) d on true where x.equipe = m.equipe and not x.coach), '[]'),
      'questions', coalesce((select jsonb_agg(jsonb_build_object('m', q.prive, 'texte', q.texte) order by q.id desc) from (
        select distinct on (g.prive) g.* from hmg.messages g where g.equipe = m.equipe and g.prive is not null order by g.prive, g.id desc) q
        where q.auteur <> m.id), '[]'),
      -- un coup d'œil sur chaque équipe : qui est venu cette semaine, et les messages pas encore lus
      'autres', (select jsonb_object_agg(s.id, jsonb_build_object(
          'venus', (select count(distinct x.id) from hmg.membres x join hmg.seances z on z.membre = x.id where x.equipe = s.id and not x.coach and z.semaine = lun),
          'nonlus', (select count(*) from hmg.messages g where g.equipe = s.id and g.auteur <> c.id
            and g.id > coalesce((select dernier from hmg.lus where membre = c.id and fil = coalesce(g.prive, s.id)), 0))))
        from hmg.equipes s join hmg.membres c on c.equipe = s.id and c.coach where s.groupe = e.groupe));
  end if;
  return r;
end $$;

-- ----------------------------------------------------------------------------------- toutes les actions
create or replace function hmg.agir(op text, t text, a jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  m hmg.membres; e hmg.equipes; x hmg.membres; g hmg.messages;
  j text; c text; n int; u uuid; d date; b bigint; txt text;
begin
  a := coalesce(a, '{}');
  if op is null or jsonb_typeof(a) <> 'object' or octet_length(a::text) > 1000000 then return '{"err":"invalide"}'; end if;

  -- ---- sans compte
  if op = 'voir' then
    select * into e from hmg.equipes where invite = hmg.code_net(a->>'invite');
    if not found then return '{"err":"inconnu"}'; end if;
    return jsonb_build_object('equipe', e.nom, 'coach', (select nom from hmg.membres where equipe = e.id and coach),
      'membres', (select count(*) from hmg.membres where equipe = e.id), 'objectif', e.objectif, 'equipes', hmg.soeurs(e.groupe));
  elsif op = 'cle' then
    return jsonb_build_object('ok', exists (select 1 from hmg.cles_coach where empreinte = hmg.empreinte(coalesce(a->>'cle', '')) and reste > 0 and fin > now()));
  elsif op in ('creer', 'rejoindre') then
    txt := hmg.propre(a->>'nom', 20);
    if txt = '' then return '{"err":"nom"}'; end if;
    if op = 'creer' then
      if hmg.propre(a->>'equipe', 40) = '' then return '{"err":"nom"}'; end if;
      if not hmg.programme_ok(a->'programme') then return '{"err":"programme"}'; end if;
      update hmg.cles_coach set reste = reste - 1 where empreinte = hmg.empreinte(coalesce(a->>'cle', '')) and reste > 0 and fin > now();
      if not found then return '{"err":"cle"}'; end if;
      insert into hmg.equipes (nom, invite, objectif) values (hmg.propre(a->>'equipe', 40), hmg.hasard(10),
        case when a->>'objectif' in ('bas', 'haut') then a->>'objectif' else 'tout' end) returning * into e;
      insert into hmg.programmes (equipe, semaine, data, publie) values (e.id, hmg.lundi(hmg.aujourdhui()), a->'programme', now());
      n := 0;
    else
      select * into e from hmg.equipes where invite = hmg.code_net(a->>'invite') for update;
      if not found then return '{"err":"inconnu"}'; end if;
      select count(*) into n from hmg.membres where equipe = e.id;
      if n >= 40 then return '{"err":"complet"}'; end if;
      if exists (select 1 from hmg.membres where equipe = e.id and lower(nom) = lower(txt)) then return '{"err":"pris"}'; end if;
      if not hmg.plafond('arrivees', 500) then return '{"err":"plafond"}'; end if;
    end if;
    c := hmg.hasard(12);
    insert into hmg.membres (equipe, nom, coach, teinte, code) values (e.id, txt, op = 'creer', n % 8, hmg.empreinte(c)) returning * into m;
    insert into hmg.messages (equipe, auteur, genre) values (e.id, m.id, 'arrivee') returning id into b;
    insert into hmg.lus values (m.id, e.id, b);
    return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'code', c, 'etat', hmg.etat(m));
  elsif op = 'retrouver' then
    select * into m from hmg.membres where code = hmg.empreinte(hmg.code_net(a->>'code'));
    if not found then return '{"err":"inconnu"}'; end if;
    return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'etat', hmg.etat(m));
  end if;

  -- ---- avec un compte
  if t is null or t !~ '^[a-f0-9]{64}$' then return '{"err":"compte"}'; end if;
  select y.* into m from hmg.appareils p join hmg.membres y on y.id = p.membre where p.empreinte = hmg.empreinte(t);
  if not found then return '{"err":"compte"}'; end if;

  if op = 'etat' then
    update hmg.appareils set vu = now() where empreinte = hmg.empreinte(t) and vu < now() - interval '1 hour';
    update hmg.equipes set vivante = now() where id = m.equipe and vivante < now() - interval '1 day';
    return hmg.etat(m);

  elsif op = 'photos' then
    return coalesce((select jsonb_object_agg(id, jsonb_build_object('p', photo_v, 'src', photo)) from hmg.membres where equipe = m.equipe and photo is not null), '{}');

  elsif op = 'fil' then
    -- u : vide pour l'équipe, sinon le membre du fil privé
    if coalesce(a->>'fil', '') <> '' then
      begin u := (a->>'fil')::uuid; exception when others then return '{"err":"invalide"}'; end;
      if not (u = m.id and not m.coach) and not (m.coach and exists (select 1 from hmg.membres where id = u and equipe = m.equipe and not coach))
        then return '{"err":"interdit"}'; end if;
    end if;
    select max(id) into b from hmg.messages where equipe = m.equipe and prive is not distinct from u;
    if b is not null then
      insert into hmg.lus values (m.id, coalesce(u, m.equipe), b) on conflict (membre, fil) do update set dernier = greatest(lus.dernier, excluded.dernier)
        where lus.dernier < excluded.dernier;
    end if;
    return jsonb_build_object('messages', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'm', z.auteur, 'g', z.genre, 'x', z.texte, 't', z.titre,
        'q', z.envoye, 'b', (select count(*) from hmg.bravos where message = z.id),
        'moi', exists (select 1 from hmg.bravos where message = z.id and membre = m.id)) order by z.id)
      from (select * from hmg.messages where equipe = m.equipe and prive is not distinct from u order by id desc limit 100) z), '[]'));

  elsif op = 'ecrire' then
    txt := btrim(left(coalesce(a->>'texte', ''), 1000));
    if txt = '' then return '{"err":"vide"}'; end if;
    if coalesce(a->>'fil', '') <> '' then
      begin u := (a->>'fil')::uuid; exception when others then return '{"err":"invalide"}'; end;
      if not (u = m.id and not m.coach) and not (m.coach and exists (select 1 from hmg.membres where id = u and equipe = m.equipe and not coach))
        then return '{"err":"interdit"}'; end if;
    end if;
    if (select count(*) from hmg.messages where auteur = m.id and envoye > now() - interval '1 minute') >= 20 then return '{"err":"doucement"}'; end if;
    insert into hmg.messages (equipe, prive, auteur, genre, texte) values (m.equipe, u, m.id, 'texte', txt) returning id into b;
    return jsonb_build_object('id', b);

  elsif op in ('bravo', 'effacer') then
    if coalesce(a->>'id', '') !~ '^\d{1,15}$' then return '{"err":"invalide"}'; end if;
    select * into g from hmg.messages where id = (a->>'id')::bigint and equipe = m.equipe
      and (prive is null or prive = m.id or m.coach);
    if not found then return '{"err":"inconnu"}'; end if;
    if op = 'bravo' then
      delete from hmg.bravos where message = g.id and membre = m.id;
      if not found then insert into hmg.bravos values (g.id, m.id); end if;
    elsif g.auteur = m.id or (m.coach and g.prive is null) then delete from hmg.messages where id = g.id;
    else return '{"err":"interdit"}'; end if;
    return '{"ok":true}';

  elsif op = 'seance' then
    if coalesce(a->>'jour', '') !~ '^\d{4}-\d\d-\d\d$' then return '{"err":"invalide"}'; end if;
    begin d := (a->>'jour')::date; exception when others then return '{"err":"invalide"}'; end;
    if d not between hmg.aujourdhui() - 14 and hmg.aujourdhui() + 1 then return '{"err":"date"}'; end if;
    txt := hmg.propre(a->>'titre', 60);
    if txt = '' or coalesce(a->>'seance', '') !~ '^[a-z0-9]{1,16}$' or jsonb_typeof(a->'data') is distinct from 'array'
      or octet_length((a->'data')::text) > 8000 or coalesce(a->>'ressenti', '2') !~ '^[123]$' then return '{"err":"invalide"}'; end if;
    insert into hmg.seances (membre, semaine, seance, titre, jour, data, ressenti)
      values (m.id, hmg.lundi(d), a->>'seance', txt, d, a->'data', (a->>'ressenti')::smallint) on conflict do nothing;
    if found then
      insert into hmg.messages (equipe, auteur, genre, titre, texte) values (m.equipe, m.id, 'seance', txt, btrim(left(coalesce(a->>'mot', ''), 300)));
    else
      update hmg.seances set data = a->'data', ressenti = (a->>'ressenti')::smallint
        where membre = m.id and semaine = hmg.lundi(d) and seance = a->>'seance';
    end if;
    return hmg.etat(m);

  elsif op = 'progres' then
    return jsonb_build_object('seances', coalesce((select jsonb_agg(jsonb_build_object('semaine', semaine, 'seance', seance, 'titre', titre, 'jour', jour, 'ressenti', ressenti, 'data', data)
      order by jour, fait) from (select * from hmg.seances where membre = m.id order by jour desc, fait desc limit 200) z), '[]'));

  elsif op = 'oublier' then   -- retirer une séance notée par erreur
    if coalesce(a->>'semaine', '') !~ '^\d{4}-\d\d-\d\d$' then return '{"err":"invalide"}'; end if;
    delete from hmg.seances where membre = m.id and semaine::text = a->>'semaine' and seance = a->>'seance';
    return hmg.etat(m);

  elsif op = 'voix' then
    return coalesce((select jsonb_build_object('type', type, 'son', son) from hmg.voix where id::text = a->>'id' and equipe = m.equipe), '{"err":"inconnu"}');

  elsif op = 'profil' then
    if a ? 'nom' then
      txt := hmg.propre(a->>'nom', 20);
      if txt = '' then return '{"err":"nom"}'; end if;
      -- le coach garde le même prénom dans toutes ses équipes
      if exists (select 1 from hmg.membres z join hmg.equipes y on y.id = z.equipe where lower(z.nom) = lower(txt) and z.id <> m.id
        and case when m.coach then not z.coach and y.groupe = (select groupe from hmg.equipes where id = m.equipe) else z.equipe = m.equipe end) then return '{"err":"pris"}'; end if;
      update hmg.membres set nom = txt where id = m.id or m.coach and coach and equipe in (select id from hmg.equipes where groupe = (select groupe from hmg.equipes where id = m.equipe));
    end if;
    if a ? 'photo' then
      if a->>'photo' is not null and (octet_length(a->>'photo') > 60000 or a->>'photo' !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then return '{"err":"photo"}'; end if;
      update hmg.membres set photo = a->>'photo', photo_v = case when a->>'photo' is null then 0 else (select max(photo_v) from hmg.membres where equipe = m.equipe) + 1 end
        where id = m.id or m.coach and coach and equipe in (select id from hmg.equipes where groupe = (select groupe from hmg.equipes where id = m.equipe));
    end if;
    select * into m from hmg.membres where id = m.id;
    return hmg.etat(m);

  elsif op = 'code' then
    c := hmg.hasard(12);
    -- un seul code par coach, quel que soit le nombre d'équipes
    if m.coach then update hmg.membres set code = uuid_send(gen_random_uuid()) where coach and id <> m.id
      and equipe in (select id from hmg.equipes where groupe = (select groupe from hmg.equipes where id = m.equipe)); end if;
    update hmg.membres set code = hmg.empreinte(c) where id = m.id;
    return jsonb_build_object('code', c);

  elsif op = 'donnees' then
    return jsonb_build_object('nom', m.nom, 'coach', m.coach, 'arrivee', m.arrive, 'photo', m.photo,
      'equipe', (select nom from hmg.equipes where id = m.equipe),
      'appareils', (select coalesce(jsonb_agg(vu), '[]') from hmg.appareils where membre = m.id),
      'seances', (select coalesce(jsonb_agg(to_jsonb(s) - 'membre' order by s.fait), '[]') from hmg.seances s where membre = m.id),
      'messages', (select coalesce(jsonb_agg(jsonb_build_object('texte', texte, 'titre', titre, 'genre', genre, 'prive', prive is not null, 'envoye', envoye) order by id), '[]') from hmg.messages where auteur = m.id));

  elsif op = 'changer' then   -- rejoindre une autre équipe du même coach, avec ses séances et ses messages privés
    if m.coach then return '{"err":"interdit"}'; end if;
    select y.* into e from hmg.equipes y where y.invite = hmg.code_net(a->>'invite') and y.id <> m.equipe
      and y.groupe = (select groupe from hmg.equipes where id = m.equipe) for update;
    if not found then return '{"err":"inconnu"}'; end if;
    if (select count(*) from hmg.membres where equipe = e.id) >= 40 then return '{"err":"complet"}'; end if;
    if exists (select 1 from hmg.membres where equipe = e.id and lower(nom) = lower(m.nom)) then return '{"err":"pris"}'; end if;
    select * into x from hmg.membres where equipe = m.equipe and coach;
    delete from hmg.messages where auteur = m.id and genre = 'arrivee';
    update hmg.messages set equipe = e.id, auteur = case when auteur = x.id then (select id from hmg.membres where equipe = e.id and coach) else auteur end where prive = m.id;
    update hmg.membres set equipe = e.id, photo_v = case when photo is null then 0 else (select max(photo_v) from hmg.membres where equipe = e.id) + 1 end where id = m.id returning * into m;
    insert into hmg.messages (equipe, auteur, genre) values (e.id, m.id, 'arrivee') returning id into b;
    insert into hmg.lus values (m.id, e.id, b) on conflict (membre, fil) do update set dernier = excluded.dernier;
    insert into hmg.lus select c2.id, m.id, l.dernier from hmg.lus l, hmg.membres c2 where l.membre = x.id and l.fil = m.id and c2.equipe = e.id and c2.coach
      on conflict (membre, fil) do update set dernier = excluded.dernier;
    return hmg.etat(m);

  elsif op = 'partir' then   -- un membre s'efface ; un coach efface l'équipe ouverte
    if m.coach then
      select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach and z.id <> m.id
        and y.groupe = (select groupe from hmg.equipes where id = m.equipe) order by y.cree, y.id limit 1;
      txt := (select coalesce(jsonb_agg(nom), '[]') from hmg.videos where equipe = m.equipe)::text;
      update hmg.videos set etat = 'retrait' where equipe = m.equipe;
      if x.id is not null then update hmg.appareils set membre = x.id where membre = m.id; end if;   -- ses téléphones passent dans une équipe qui reste
      delete from hmg.equipes where id = m.equipe;
      if x.id is not null then
        -- le code de secours suit le coach dans une équipe qui reste (16 octets = pas de code connu, voir equipe_neuve)
        if octet_length(m.code) = 32 then update hmg.membres set code = m.code where id = x.id; end if;
        return jsonb_build_object('ok', true, 'videos', txt::jsonb, 'etat', hmg.etat(x));
      end if;
      return jsonb_build_object('ok', true, 'videos', txt::jsonb);
    end if;
    delete from hmg.membres where id = m.id;
    return '{"ok":true}';
  end if;

  -- ---- le coach seulement
  if not m.coach then return '{"err":"interdit"}'; end if;

  if op = 'programme' then
    return coalesce((select jsonb_build_object('semaine', semaine, 'data', data, 'publie', publie is not null) from hmg.programmes
      where equipe = m.equipe and semaine::text = a->>'semaine'), '{"vide":true}');

  elsif op = 'programmer' then
    if coalesce(a->>'semaine', '') !~ '^\d{4}-\d\d-\d\d$' then return '{"err":"invalide"}'; end if;
    begin d := (a->>'semaine')::date; exception when others then return '{"err":"invalide"}'; end;
    if d <> hmg.lundi(d) or d not between hmg.lundi(hmg.aujourdhui()) and hmg.aujourdhui() + 28 then return '{"err":"date"}'; end if;
    if not hmg.programme_ok(a->'data') then return '{"err":"programme"}'; end if;
    -- un programme déjà publié le reste ; le message à l'équipe ne part qu'à la première publication
    select count(*) into n from hmg.programmes where equipe = m.equipe and semaine = d and publie is not null;
    insert into hmg.programmes (equipe, semaine, data, publie) values (m.equipe, d, a->'data', case when (a->>'publier') = 'true' then now() end)
      on conflict (equipe, semaine) do update set data = excluded.data, publie = coalesce(programmes.publie, excluded.publie), modifie = now();
    if n = 0 and (a->>'publier') = 'true' then
      insert into hmg.messages (equipe, auteur, genre, titre, texte) values (m.equipe, m.id, 'programme', to_char(d, 'YYYY-MM-DD'), hmg.propre(a->'data'->>'mot', 300));
    end if;
    return hmg.etat(m);

  elsif op = 'voix_garder' then
    if (select count(*) from hmg.voix where equipe = m.equipe) >= 150 then
      -- place aux nouvelles : on retire celles qu'aucun programme n'utilise
      delete from hmg.voix v where v.equipe = m.equipe and not exists (select 1 from hmg.programmes p where p.equipe = m.equipe and strpos(p.data::text, v.id::text) > 0);
      if (select count(*) from hmg.voix where equipe = m.equipe) >= 150 then return '{"err":"plein"}'; end if;
    end if;
    if not hmg.plafond('voix', 300) then return '{"err":"plafond"}'; end if;
    if coalesce(a->>'type', '') not in ('audio/mp4', 'audio/webm', 'audio/ogg', 'audio/mpeg') or coalesce(a->>'son', '') !~ '^[A-Za-z0-9+/]+={0,2}$'
      or octet_length(a->>'son') > 900000 then return '{"err":"son"}'; end if;
    insert into hmg.voix (equipe, type, son) values (m.equipe, a->>'type', a->>'son') returning id into u;
    return jsonb_build_object('id', u);

  elsif op = 'video_place' then
    if coalesce(a->>'ext', '') !~ '^(mp4|mov|webm)$' then return '{"err":"format"}'; end if;
    if (select count(*) from hmg.videos where equipe = m.equipe and etat <> 'retrait') >= 40 then return '{"err":"plein"}'; end if;
    if not hmg.plafond('videos', 60) then return '{"err":"plafond"}'; end if;
    txt := gen_random_uuid()::text || '.' || (a->>'ext');
    insert into hmg.videos (nom, equipe) values (txt, m.equipe);
    return jsonb_build_object('nom', txt);
  elsif op = 'video_prete' then
    update hmg.videos set etat = 'prete' where nom = a->>'nom' and equipe = m.equipe and etat = 'attente'
      and exists (select 1 from storage.objects where bucket_id = 'hmg-videos' and name = a->>'nom');
    return case when found then '{"ok":true}'::jsonb else '{"err":"inconnu"}' end;
  elsif op = 'video_retirer' then
    update hmg.videos set etat = 'retrait' where nom = a->>'nom' and equipe = m.equipe;
    return case when found then '{"ok":true}'::jsonb else '{"err":"inconnu"}' end;

  elsif op = 'equipe' then
    txt := hmg.propre(a->>'nom', 40);
    if txt = '' then return '{"err":"nom"}'; end if;
    update hmg.equipes set nom = txt, objectif = case when a->>'objectif' in ('tout', 'bas', 'haut') then a->>'objectif' else objectif end where id = m.equipe;
    return hmg.etat(m);
  elsif op = 'equipe_neuve' then   -- une équipe de plus, avec un autre objectif et son propre programme
    txt := hmg.propre(a->>'equipe', 40);
    if txt = '' then return '{"err":"nom"}'; end if;
    if coalesce(a->>'objectif', '') not in ('tout', 'bas', 'haut') then return '{"err":"invalide"}'; end if;
    if not hmg.programme_ok(a->'programme') then return '{"err":"programme"}'; end if;
    select * into e from hmg.equipes where id = m.equipe;
    perform 1 from hmg.equipes where groupe = e.groupe for update;
    if (select count(*) from hmg.equipes where groupe = e.groupe) >= 6 then return '{"err":"plein"}'; end if;
    insert into hmg.equipes (nom, invite, objectif, groupe) values (txt, hmg.hasard(10), a->>'objectif', e.groupe) returning * into e;
    insert into hmg.programmes (equipe, semaine, data, publie) values (e.id, hmg.lundi(hmg.aujourdhui()), a->'programme', now());
    -- pas de deuxième code de secours : 16 octets au hasard, jamais égaux à une empreinte
    insert into hmg.membres (equipe, nom, coach, teinte, photo, photo_v, code) values (e.id, m.nom, true, m.teinte, m.photo, m.photo_v, uuid_send(gen_random_uuid())) returning * into x;
    insert into hmg.messages (equipe, auteur, genre) values (e.id, x.id, 'arrivee') returning id into b;
    insert into hmg.lus values (x.id, e.id, b);
    update hmg.appareils set membre = x.id where empreinte = hmg.empreinte(t);   -- ce téléphone ouvre la nouvelle équipe
    return hmg.etat(x);
  elsif op = 'passer' then   -- ouvrir une autre de ses équipes
    select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach and y.id::text = a->>'equipe'
      and y.groupe = (select groupe from hmg.equipes where id = m.equipe);
    if not found then return '{"err":"inconnu"}'; end if;
    update hmg.appareils set membre = x.id where empreinte = hmg.empreinte(t);
    return hmg.etat(x);
  elsif op = 'invitation' then   -- l'ancien lien ne marche plus
    update hmg.equipes set invite = hmg.hasard(10) where id = m.equipe;
    return hmg.etat(m);
  elsif op = 'retirer' then
    delete from hmg.membres where id::text = a->>'membre' and equipe = m.equipe and not coach;
    if not found then return '{"err":"inconnu"}'; end if;
    return hmg.etat(m);
  end if;
  return '{"err":"invalide"}';
end $$;

-- La seule porte ouverte au site.
create or replace function public.hmg(op text, t text default null, a jsonb default '{}') returns jsonb
language sql volatile set search_path to '' as $$ select hmg.agir(op, t, a) $$;

-- --------------------------------------------------------------- les vidéos du coach (Supabase Storage)
-- On ne peut déposer un fichier que sous un nom réservé depuis moins d'une heure par un coach, et ne le retirer que s'il l'a demandé.
create or replace function hmg.depot_ok(n text) returns boolean language sql stable security definer set search_path to '' as
$$ select exists (select 1 from hmg.videos where nom = n and etat = 'attente' and cree > now() - interval '1 hour') $$;
create or replace function hmg.retrait_ok(n text) returns boolean language sql stable security definer set search_path to '' as
$$ select exists (select 1 from hmg.videos where nom = n and etat = 'retrait') $$;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('hmg-videos', 'hmg-videos', true, 41943040, array['video/mp4', 'video/quicktime', 'video/webm']) on conflict (id) do nothing;
drop policy if exists "hmg : dépôt réservé" on storage.objects;
create policy "hmg : dépôt réservé" on storage.objects for insert to anon, authenticated with check (bucket_id = 'hmg-videos' and hmg.depot_ok(name));
drop policy if exists "hmg : voir pour retirer" on storage.objects;
create policy "hmg : voir pour retirer" on storage.objects for select to anon, authenticated using (bucket_id = 'hmg-videos' and hmg.retrait_ok(name));
drop policy if exists "hmg : retrait demandé" on storage.objects;
create policy "hmg : retrait demandé" on storage.objects for delete to anon, authenticated using (bucket_id = 'hmg-videos' and hmg.retrait_ok(name));

revoke execute on all functions in schema hmg from public, anon, authenticated;
revoke execute on function public.hmg(text, text, jsonb) from public;
grant execute on function hmg.agir(text, text, jsonb), hmg.depot_ok(text), hmg.retrait_ok(text), public.hmg(text, text, jsonb) to anon, authenticated;

-- Ménage de nuit : équipes sans aucune visite depuis 6 mois, vieux compteurs, places de vidéo jamais utilisées.
select cron.schedule('hmg_menage', '23 3 * * *', $$
  update hmg.videos set etat = 'retrait' where equipe in (select id from hmg.equipes where vivante < now() - interval '6 months');
  delete from hmg.equipes where vivante < now() - interval '6 months';
  delete from hmg.compteurs where jour < current_date - 7;
  delete from hmg.videos where etat = 'attente' and cree < now() - interval '2 days';
  delete from hmg.cles_coach where fin < now() - interval '30 days';
$$);
