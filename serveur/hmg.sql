-- =====================================================================================================
-- HMG Fitness (projet Supabase « hmgfitness », Paris). Peut être rejoué sans rien perdre.
-- Trois rôles : le responsable (colonne « coach », une ligne par équipe), les Mentors HMG (colonne « assistant »), les membres.
-- On n'entre qu'avec l'invitation de quelqu'un qui est déjà là. Chacune fait entrer une seule personne.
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
  cree timestamptz not null default now(), vivante timestamptz not null default now());
-- chaque équipe a un objectif ; les équipes d'un même coach partagent le même « groupe », et un membre passe librement de l'une à l'autre
alter table hmg.equipes add column if not exists objectif text not null default 'muscle';
-- avant le 27/12/2026, un groupe travaillait une partie du corps : bas, haut ou tout
alter table hmg.equipes drop constraint if exists equipes_objectif_check;
update hmg.equipes set objectif = case objectif when 'haut' then 'muscle' when 'bas' then 'gras' else 'force' end where objectif in ('haut', 'bas', 'tout');
alter table hmg.equipes alter column objectif set default 'muscle';
alter table hmg.equipes add constraint equipes_objectif_check check (objectif in ('muscle', 'gras', 'force'));
alter table hmg.equipes add column if not exists groupe uuid not null default gen_random_uuid();
create index if not exists equipes_groupe on hmg.equipes (groupe);
alter table hmg.equipes drop column if exists invite;   -- remplacé par le lien personnel de chaque membre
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
alter table hmg.membres add column if not exists assistant boolean not null default false;   -- candidature acceptée par le responsable
alter table hmg.membres add column if not exists parrain uuid references hmg.membres on delete set null;
alter table hmg.membres add column if not exists vu timestamptz not null default now();       -- pour dire qui est en ligne
alter table hmg.membres add column if not exists regle bigint not null default 0;             -- ses questions sont réglées jusqu'à ce message
alter table hmg.membres add column if not exists silence timestamptz;                         -- jusqu'à cette heure, ne peut plus écrire au groupe : le responsable l'a décidé
create index if not exists membres_parrain on hmg.membres (parrain);
-- ses mesures (demande de HMG du 30/12/2026) : {"accord": le jour où il a dit oui, "poids": {"2026-12-30": 78.4}, …}. Lui seul les lit, par hmg.parcours : ni le responsable, ni l'IA, ni hmg.etat. Elles partent avec son compte
alter table hmg.membres add column if not exists mesures jsonb not null default '{}';
create table if not exists hmg.appareils (
  empreinte bytea primary key, membre uuid not null references hmg.membres on delete cascade,
  vu timestamptz not null default now());
create index if not exists appareils_membre on hmg.appareils (membre);
-- les deux profils avec lesquels le responsable essaie l'appli
alter table hmg.membres add column if not exists essai text check (essai in ('assistant', 'membre'));
-- les six chiffres du responsable, sur un téléphone qu'il a déjà ouvert : la base garde l'empreinte du secret du téléphone,
-- et celle du secret et des chiffres ensemble. Sans le téléphone, les chiffres n'ouvrent rien et ne se retrouvent pas.
create table if not exists hmg.codes_courts (
  appareil bytea primary key, membre uuid not null references hmg.membres on delete cascade,
  code bytea not null, rates smallint not null default 0, vu timestamptz not null default now());
create index if not exists codes_courts_membre on hmg.codes_courts (membre);
-- les notifications : l'adresse donnée par le navigateur d'un téléphone qui en veut, puis celles à envoyer et déjà parties
alter table hmg.appareils add column if not exists avis jsonb;
-- le laissez-passer de Safari vers l'icône de l'écran d'accueil (js/passage.js) : son empreinte, la clé des réglages que le téléphone emporte, et sa date
alter table hmg.appareils add column if not exists passe bytea, add column if not exists passe_cle text, add column if not exists passe_le timestamptz;
create unique index if not exists appareils_passe on hmg.appareils (passe) where passe is not null;
create table if not exists hmg.avis (
  id bigint generated always as identity primary key, membre uuid not null references hmg.membres on delete cascade,
  genre text not null check (genre in ('reponse', 'carnet', 'question', 'relire', 'alerte', 'candidature', 'essai', 'arrivee')), de text,
  cree timestamptz not null default now(), quand timestamptz not null default now(),
  pris timestamptz, essais smallint not null default 0, envoye timestamptz);
-- « arrivee » : un nouveau membre, pour le responsable. « nombre » : combien de personnes dans la même notification
alter table hmg.avis add column if not exists nombre int not null default 1;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'hmg.avis'::regclass and conname = 'avis_genre_check' and pg_get_constraintdef(oid) like '%arrivee%') then
    alter table hmg.avis drop constraint if exists avis_genre_check,
      add constraint avis_genre_check check (genre in ('reponse', 'carnet', 'question', 'relire', 'alerte', 'candidature', 'essai', 'arrivee'));
  end if;
end $$;
create index if not exists avis_membre on hmg.avis (membre, genre);
create index if not exists avis_attente on hmg.avis (quand) where envoye is null;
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
  prive uuid references hmg.membres on delete cascade,                                  -- vide : toute l'équipe ; sinon : le fil d'aide de ce membre, lu aussi par tous les assistants, ou par celui qu'il a choisi (« pour »)
  auteur uuid not null references hmg.membres on delete cascade,
  genre text not null check (genre in ('texte', 'seance', 'programme', 'arrivee')),
  texte text not null default '' check (char_length(texte) <= 1000),
  titre text check (char_length(titre) <= 60),
  envoye timestamptz not null default now());
create index if not exists messages_fil on hmg.messages (equipe, prive, id);
create index if not exists messages_prive on hmg.messages (prive);
create index if not exists messages_auteur on hmg.messages (auteur, envoye);
alter table hmg.messages add column if not exists exo text check (exo ~ '^[a-z0-9]{1,16}$');   -- l'exercice dont on parle
alter table hmg.messages add column if not exists pour uuid;   -- le mentor choisi : lui, la personne qui demande et le responsable lisent ce message, personne d'autre. Sans lien vers sa fiche, exprès : s'il part, la question ne s'ouvre pas aux autres
create table if not exists hmg.images (                                                 -- photos envoyées dans un fil d'aide, gardées 14 jours
  message bigint primary key references hmg.messages on delete cascade,
  src text not null check (octet_length(src) <= 260000), cree timestamptz not null default now());
create table if not exists hmg.candidatures (                                           -- devenir Mentor HMG
  id uuid primary key default gen_random_uuid(),
  membre uuid not null unique references hmg.membres on delete cascade,
  annees smallint not null check (annees between 4 and 60), salle text not null, parcours text not null,
  etat text not null default 'attente' check (etat in ('attente', 'preuve', 'acceptee', 'refusee')),
  demande text, reponse text, preuve text check (octet_length(preuve) <= 400000),       -- la preuve est effacée dès la décision
  cree timestamptz not null default now());
create table if not exists hmg.signalements (                                           -- visibles par le responsable seulement, 90 jours au plus
  id bigint generated always as identity primary key, groupe uuid not null,
  source text not null check (source in ('membre', 'regle', 'ia')), gravite smallint not null default 1 check (gravite between 1 and 3),
  motif text not null, extrait text not null default '', nom text not null default '',
  message bigint references hmg.messages on delete set null,
  membre uuid references hmg.membres on delete set null, par uuid references hmg.membres on delete set null,
  cree timestamptz not null default now(), classe timestamptz);
create index if not exists signalements_groupe on hmg.signalements (groupe, id) where classe is null;
create index if not exists signalements_message on hmg.signalements (message);
create index if not exists signalements_membre on hmg.signalements (membre);
create index if not exists signalements_par on hmg.signalements (par);
create table if not exists hmg.relectures (                                             -- ce que Claude a déjà relu
  message bigint primary key references hmg.messages on delete cascade,
  essais smallint not null default 1, pris timestamptz not null default now(), fait boolean not null default false);
create table if not exists hmg.suggestions (                                            -- réponse proposée aux assistants, jamais envoyée toute seule
  message bigint primary key references hmg.messages on delete cascade,
  texte text not null, exo text, cree timestamptz not null default now());
create table if not exists hmg.reglages (cle text primary key, valeur text not null);     -- l'adresse de la fonction « ia » et le mot de passe qu'elle attend
create table if not exists hmg.pannes (quoi text primary key, n int not null default 1, premier timestamptz not null default now(), dernier timestamptz not null default now());
create table if not exists hmg.bravos (
  message bigint not null references hmg.messages on delete cascade,
  membre uuid not null references hmg.membres on delete cascade, primary key (message, membre));
create index if not exists bravos_membre on hmg.bravos (membre);
-- les badges des mentors (28/12/2026). « Ça m'a aidé » : une personne compte une seule fois par mentor, et reste comptée, sans son nom, si elle s'en va
create table if not exists hmg.aidees (
  mentor uuid not null references hmg.membres on delete cascade, membre uuid references hmg.membres on delete set null,
  message bigint references hmg.messages on delete set null, compte boolean not null default true,   -- faux : un profil d'essai du responsable a remercié un vrai mentor
  cree timestamptz not null default now(), unique (mentor, membre));
create index if not exists aidees_membre on hmg.aidees (membre);
create index if not exists aidees_message on hmg.aidees (message);
create table if not exists hmg.fondateurs (                                             -- les 20 premiers mentors ; un numéro n'est jamais redonné
  groupe uuid not null, numero smallint not null check (numero between 1 and 20), membre uuid unique references hmg.membres on delete set null,
  cree timestamptz not null default now(), primary key (groupe, numero));
create table if not exists hmg.mercis (                                                 -- le badge rare, donné par le responsable
  membre uuid primary key references hmg.membres on delete cascade, mot text not null check (char_length(mot) between 1 and 120), cree timestamptz not null default now());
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

create table if not exists hmg.evolutions (
  id uuid primary key default gen_random_uuid(),
  membre uuid not null references hmg.membres on delete cascade,
  mois text not null check (
    mois ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
    and left(mois,4) <> '0000'
  ),
  phrase text not null default '' check (length(phrase) <= 80),
  src text not null check (octet_length(src) <= 180000),
  atteste boolean not null check (atteste),
  acceptee boolean not null default false,
  cree timestamptz not null default now()
);

create index if not exists evolutions_membre
  on hmg.evolutions (membre, mois, cree, id);

-- Deux photos par assistant, demande de HMG du 27/12/2026 : Avant et Après.
-- Chaque place garde la photo acceptée et, à côté, celle qui attend pour la remplacer.
-- Les photos envoyées quand il y avait six places : la plus ancienne devient Avant, la plus récente Après.
-- Les autres n'ont pas de place : plus personne ne les voit, et leur propriétaire peut les effacer.
do $$ begin
  if not exists (select 1 from information_schema.columns
    where table_schema = 'hmg' and table_name = 'evolutions' and column_name = 'place') then
    alter table hmg.evolutions
      add column place text check (place in ('avant', 'apres'));

    update hmg.evolutions p
    set place = case when q.debut = 1 then 'avant' else 'apres' end
    from (
      select id,
        row_number() over (partition by membre order by mois, cree, id) as debut,
        row_number() over (partition by membre order by mois desc, cree desc, id desc) as fin
      from hmg.evolutions
    ) q
    where q.id = p.id and (q.debut = 1 or q.fin = 1);
  end if;
end $$;

create unique index if not exists evolutions_place
  on hmg.evolutions (membre, place, acceptee) where place is not null;

-- Un retrait ne remet pas le compteur à zéro.
-- Aucune copie de la photo.
create table if not exists hmg.envois_evolution (
  membre uuid not null references hmg.membres on delete cascade,
  cree timestamptz not null default now()
);

create index if not exists envois_evolution_membre
  on hmg.envois_evolution (membre, cree);

-- Le carnet : les séances qu'une personne construit elle-même, une à sept. L'appli l'enregistre toute seule à chaque changement.
-- Celui d'un Mentor HMG arrive chez le responsable, qui choisit de le proposer aux membres : « propose » est la version qu'il a lue.
-- Celui du responsable n'est vu par personne d'autre.
-- Celui d'un membre reste à lui, jusqu'à ce qu'il demande l'avis d'un mentor : « valide » est la version que le mentor a acceptée.
create table if not exists hmg.carnets (
  membre uuid primary key references hmg.membres on delete cascade,
  data jsonb not null, version int not null default 1, maj timestamptz not null default now(),
  vu int not null default 0,                                                            -- la dernière version que le responsable a vue
  propose jsonb, propose_version int, propose_le timestamptz, objectif text check (objectif in ('muscle', 'gras', 'force')),
  pour uuid references hmg.membres on delete set null, demande timestamptz,             -- l'assistant choisi, et quand
  etat text check (etat in ('attente', 'conseil', 'valide')),
  valide jsonb, valide_version int, valide_par uuid references hmg.membres on delete set null, valide_le timestamptz);
create index if not exists carnets_pour on hmg.carnets (pour);
create index if not exists carnets_par on hmg.carnets (valide_par);
-- le carnet qu'un membre suit à la place du programme du groupe : le sien, ou celui d'un assistant
alter table hmg.membres add column if not exists suit uuid references hmg.membres on delete set null;
create index if not exists membres_suit on hmg.membres (suit);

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

-- Les photos envoyées dans Aide : 8 par personne en 24 heures, 60 par jour pour toute l'appli.
-- Les photos d'évolution ont leur propre limite, dans « evolution_ajouter ».
create or replace function hmg.place_image(qui uuid)
returns boolean language plpgsql set search_path to '' as $$
begin
  perform 1 from hmg.membres where id = qui for update;

  if (select count(*) from hmg.images i
        join hmg.messages z on z.id = i.message
        where z.auteur = qui and i.cree > now() - interval '1 day') >= 8
    then return false;
  end if;

  return hmg.plafond('images', 60);
end $$;

-- JPEG du canevas.
-- Vérifier le codage, les segments, les dimensions et la fin du fichier.
create or replace function hmg.jpeg_evolution(src text)
returns boolean language plpgsql immutable set search_path to '' as $$
declare
  p bytea;
  i int := 2;
  n int;
  marque int;
  taille int;
  cadre boolean := false;
begin
  if src is null
    or octet_length(src) > 180000
    or left(src,23) <> 'data:image/jpeg;base64,'
    then return false;
  end if;

  p := decode(substr(src,24), 'base64');
  n := length(p);

  if replace(encode(p,'base64'), E'\n','') <> substr(src,24)
    or substring(p,1,2) <> '\xffd8'::bytea
    or substring(p,n-1,2) <> '\xffd9'::bytea
    then return false;
  end if;

  while i + 4 < n loop
    if get_byte(p,i) <> 255 then return false; end if;

    marque := get_byte(p,i+1);
    taille := 256 * get_byte(p,i+2) + get_byte(p,i+3);
    i := i + 2;

    if taille < 2 or i + taille >= n - 2
      then return false;
    end if;

    if marque in (192,194) then
      if taille < 11
        or 256 * get_byte(p,i+3) + get_byte(p,i+4)
          not between 1 and 1200
        or 256 * get_byte(p,i+5) + get_byte(p,i+6)
          not between 1 and 1200
        then return false;
      end if;
      cadre := true;

    elsif marque = 218 then
      return cadre and taille >= 8;
    end if;

    i := i + taille;
  end loop;

  return false;
exception when data_exception then
  return false;
end $$;
-- l'ancien lien personnel, valable sans limite : il ne sert plus depuis le 29/12/2026 (voir hmg.invitations). À retirer à la prochaine installation complète de la base
alter table hmg.membres add column if not exists lien text not null default hmg.hasard(10);
create unique index if not exists membres_lien on hmg.membres (lien);
-- des règles simples, qui marchent sans IA : rend « gravité|motif », ou rien
create or replace function hmg.regles(t text, aide boolean) returns text language plpgsql immutable set search_path to '' as $$
declare x text := translate(replace(lower(coalesce(t, '')), 'œ', 'oe'), 'àâäéèêëîïôöùûüç’', 'aaaeeeeiioouuuc''');
begin
  if x ~ '\m(me suicider?|(envie de|veux|voudrais|prefere) (mourir|me tuer)|en finir avec la vie|me faire du mal|plus envie de vivre|(veux|voudrais) plus vivre)\M' then return '3|Personne en détresse'; end if;
  if x ~ '(mal|douleur|serre) (a|dans|au niveau de) la poitrine|\m(evanoui|evanouie|malaise|perdu connaissance)\M|(arrive (pas|plus)|mal|peine) a respirer|coeur (qui )?(s''emballe|bat trop)' then return '3|Problème de santé à voir vite'; end if;
  if x ~ '\m(anorexi(e|que)|boulimi(e|que)|me fai(s|re) vomir|laxatifs?|je (ne |n'')?mange (plus |presque )?rien|arrete(r)? de manger)\M' then return '2|Rapport à la nourriture qui inquiète'; end if;
  if x ~ '\m(nudes?|photos? (de toi )?(nue?s?|sexy)|porno?|sucer|baiser|ta (bite|chatte)|coucher avec (toi|moi))\M' then return '3|Propos sexuels'; end if;
  if x ~ '\m(tue[ -]toi|suicide[ -]toi|je vais te (tuer|frapper|cogner|defoncer|retrouver))\M' then return '3|Menace'; end if;
  if x ~ '\m(connards?|connasses?|salopes?|putes?|fdp|fils de pute|encules?|ntm|nique (ta|tes)|pd|negros?|bougnoules?|youpins?|grosse vache|gros porc)\M' then return '2|Insulte'; end if;
  if x ~ '\m(steroides?|testosterone|trenbolone|clenbuterol|anavar|dianabol|winstrol|sarms?|ostarine|hormones? de croissance)\M' then return '2|Produit dopant'; end if;
  if x ~ 'https?://' and regexp_replace(x, 'https?://(www\.)?hmgfitness\.fr', '', 'g') ~ 'https?://' then return '1|Lien vers un autre site'; end if;
  if aide then   -- dans un fil d'aide, rien ne justifie de passer en privé ailleurs
    if x ~ '(\+33|0033|\m0)[ .-]?[1-9]([ .-]?[0-9]{2}){4}' then return '2|Numéro de téléphone'; end if;
    if x ~ '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' then return '2|Adresse e-mail'; end if;
    if x ~ '\m(snap|snapchat|insta|instagram|whatsapp|telegram|tiktok|discord)\M' then return '2|Demande de passer sur une autre appli'; end if;
    if x ~ 'tu habites ou|ton adresse|viens chez moi|chez toi ou chez moi|t''?as quel age|tu as quel age|envoie(-| )moi une photo de toi' then return '2|Question trop personnelle'; end if;
  end if;
  return null;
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
-- les lignes d'une même personne : le responsable en a une par groupe, les autres une seule
create or replace function hmg.lignes(u uuid) returns setof uuid language sql stable set search_path to '' as
$$ select z.id from hmg.membres moi join hmg.equipes e on e.id = moi.equipe join hmg.equipes y on y.groupe = e.groupe join hmg.membres z on z.equipe = y.id
    where moi.id = u and (z.id = moi.id or moi.coach and z.coach) $$;
-- un carnet propre à garder, ou rien : sept séances au plus, une par jour (demande de HMG du 31/12/2026), ni voix ni vidéo, pour que tout puisse être lu avant d'être suivi
create or replace function hmg.carnet_net(v jsonb) returns jsonb language plpgsql immutable set search_path to '' as $$
begin
  if not hmg.programme_ok(v) or octet_length(v::text) > 45000
    or jsonb_path_exists(v, '$.seances[*].exos[*] ? (exists(@.voix) || exists(@.video))') then return null; end if;
  return jsonb_build_object('titre', hmg.propre(v->>'titre', 40), 'mot', hmg.propre(v->>'mot', 300), 'seances', v->'seances');
end $$;
-- tout ce qui est écrit à la main dans un carnet, pour le passer aux règles de surveillance
create or replace function hmg.carnet_mots(v jsonb) returns text language sql immutable set search_path to '' as
$$ select left(concat_ws(' ', v->>'titre', v->>'mot', (select string_agg(s->>'titre', ' ') from jsonb_array_elements(v->'seances') s),
    (select string_agg(concat_ws(' ', x->>'nom', x->>'conseil'), ' ') from jsonb_array_elements(v->'seances') s, jsonb_array_elements(s->'exos') x)), 16000) $$;
-- la ligne qui garde son carnet : la sienne. Le responsable en a une par groupe, et un seul carnet pour toutes (demande de HMG du 31/12/2026)
create or replace function hmg.carnet_a(m hmg.membres) returns uuid language sql stable set search_path to '' as
$$ select coalesce((select k.membre from hmg.carnets k where m.coach and k.membre in (select hmg.lignes(m.id)) limit 1), m.id) $$;
-- le carnet qu'un membre suit : le sien (validé, s'il n'est pas assistant), ou celui de n'importe quel mentor que le responsable propose, quel que soit son objectif (demande de HMG du 31/12/2026) ; sinon rien
-- le responsable ne suit que le sien, quel que soit le groupe ouvert
create or replace function hmg.suivi(m hmg.membres) returns jsonb language sql stable set search_path to '' as
$$ select jsonb_build_object('semaine', hmg.lundi(hmg.aujourdhui()), 'data', case when m.coach or z.id = m.id and m.assistant then k.data when z.id <> m.id then k.propose else k.valide end,
      'de', jsonb_build_object('id', case when m.coach then m.id else z.id end, 'nom', z.nom, 't', z.teinte, 'par', case when z.id = m.id and not (m.assistant or m.coach) then (select nom from hmg.membres where id = k.valide_par) end))
    from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe join hmg.equipes e on e.id = m.equipe
    where y.groupe = e.groupe and case when m.coach then z.id = hmg.carnet_a(m) and z.suit = z.id else z.id = m.suit
      and (z.id = m.id and (m.assistant or k.valide is not null) or z.id <> m.id and z.assistant and k.propose is not null) end $$;
-- où en est son propre carnet, sans son contenu
create or replace function hmg.carnet(m hmg.membres) returns jsonb language sql stable set search_path to '' as
$$ select jsonb_build_object('version', k.version, 'n', jsonb_array_length(k.data->'seances'), 'suit', case when m.coach then (select z.suit is not distinct from z.id from hmg.membres z where z.id = k.membre) else m.suit is not distinct from m.id end,
      'propose', k.propose is not null, 'suivis', (select count(*) from hmg.membres where suit = k.membre and id <> k.membre),
      'etat', k.etat, 'pour', (select jsonb_build_object('id', z.id, 'nom', z.nom, 't', z.teinte) from hmg.membres z where z.id = k.pour),
      'valide', k.valide is not null, 'change', k.valide_version is distinct from k.version, 'par', (select nom from hmg.membres where id = k.valide_par),
      'avis', case when k.etat = 'conseil' then (select texte from hmg.messages where prive = m.id and auteur <> m.id and titre = 'carnet' order by id desc limit 1) end)
    from hmg.carnets k where k.membre = hmg.carnet_a(m) $$;
create or replace function hmg.soeurs(gr uuid) returns jsonb language sql stable set search_path to '' as
$$ select jsonb_agg(jsonb_build_object('id', e.id, 'nom', e.nom, 'objectif', e.objectif,
    'membres', (select count(*) from hmg.membres where equipe = e.id and not coach)) order by e.cree, e.id) from hmg.equipes e where e.groupe = gr $$;
-- les badges d'un mentor : combien de personnes aidées, son numéro de fondateur, le merci du responsable
create or replace function hmg.badges(u uuid) returns jsonb language sql stable set search_path to '' as
$$ select jsonb_strip_nulls(jsonb_build_object('nb', (select count(*) from hmg.aidees where mentor = u and compte), 'fo', (select numero from hmg.fondateurs where membre = u),
      'me', (select jsonb_build_object('x', k.mot, 'de', (select nom from hmg.membres where equipe = z.equipe and coach)) from hmg.mercis k where k.membre = u)))
    from hmg.membres z where z.id = u and z.assistant $$;
-- le prochain numéro, s'il en reste ; un profil d'essai n'en prend pas, et un mentor qui revient retrouve le sien
create or replace function hmg.fonder(u uuid) returns void language plpgsql set search_path to '' as $$
declare gr uuid; n int;
begin
  select y.groupe into gr from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id = u and z.assistant and not z.coach and z.essai is null;
  if gr is null then return; end if;
  perform 1 from hmg.equipes where groupe = gr order by id for update;   -- deux acceptations au même instant : un numéro chacun
  select coalesce(max(numero), 0) + 1 into n from hmg.fondateurs where groupe = gr;
  if n <= 20 then insert into hmg.fondateurs (groupe, numero, membre) values (gr, n, u) on conflict (membre) do nothing; end if;
end $$;
-- les mentors acceptés avant les badges ont leur numéro aussi, dans l'ordre où ils l'ont été
do $$ declare u uuid; begin
  for u in select z.id from hmg.membres z where z.assistant and z.essai is null and not z.coach and not exists (select 1 from hmg.fondateurs where membre = z.id)
    order by (select min(envoye) from hmg.messages where auteur = z.id and genre = 'arrivee' and titre = 'assistant'), z.arrive, z.id
  loop perform hmg.fonder(u); end loop; end $$;
-- le numéro 1 est à HMG (demande du 30/12/2026) : il est réservé dès qu'un responsable ouvre ses groupes, et les mentors commencent au numéro 2
create or replace function hmg.numero_un() returns trigger language plpgsql set search_path to '' as $$
begin
  insert into hmg.fondateurs (groupe, numero, membre) select groupe, 1, new.id from hmg.equipes where id = new.equipe on conflict do nothing;
  return null;
end $$;
create or replace trigger numero_un after insert on hmg.membres for each row when (new.coach) execute function hmg.numero_un();
insert into hmg.fondateurs (groupe, numero, membre) select distinct on (y.groupe) y.groupe, 1, z.id from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach order by y.groupe, y.cree, y.id on conflict do nothing;
-- --------------------------------------------------------------------------------------- le parrainage (demande de HMG du 31/12/2026)
-- Cinq amis qui s'entraînent vraiment, et le responsable offre un cadeau. Il le voit seul : rien n'est annoncé tant que l'appli est gratuite.
-- Un ami compte quand il a fait une séance six jours différents, sur trois semaines. C'est le jour où la séance arrive ici qui compte, pas celui que le téléphone écrit, et une séance sans exercice ne compte pas.
-- Rien n'est gardé en plus : tout se recalcule. Un compte supprimé ne compte plus. Les profils d'essai et les entrées par le responsable non plus.
alter table hmg.membres add column if not exists cadeau timestamptz;   -- le jour où le responsable a donné le cadeau : un seul par personne
create or replace function hmg.amis(gr uuid) returns table (parrain uuid, ami uuid, jours int, semaines int, dernier date, compte boolean) language sql stable set search_path to '' as $$
  select x.id, z.id, d.jours, d.semaines, d.dernier, d.jours >= 6 and d.semaines >= 3
    from hmg.membres z join hmg.membres x on x.id = z.parrain join hmg.equipes y on y.id = x.equipe
      cross join lateral (select count(distinct k.jour)::int jours, count(distinct hmg.lundi(k.jour))::int semaines, max(k.jour) dernier
        from (select (fait at time zone 'Europe/Paris')::date jour from hmg.seances where membre = z.id and jsonb_path_exists(data, '$[*].s ? (@ > 0)')) k) d
    where y.groupe = gr and not x.coach and x.essai is null and not z.coach and z.essai is null $$;
-- le parrain, l'ami et le cadeau : le responsable seul
create or replace function hmg.parrainer(op text, t text, a jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m hmg.membres; gr uuid;
begin
  a := coalesce(a, '{}'); if jsonb_typeof(a) <> 'object' or octet_length(a::text) > 1000 then return '{"err":"invalide"}'; end if;
  select y.* into m from hmg.appareils p join hmg.membres y on y.id = p.membre where p.empreinte = hmg.empreinte(t);
  if not found then return hmg.agir(op, t, a); end if;   -- il dit pourquoi
  if not m.coach then return '{"err":"interdit"}'; end if;
  select groupe into gr from hmg.equipes where id = m.equipe;
  if op = 'cadeau' then   -- donné, ou noté par erreur
    if jsonb_typeof(a->'donne') is distinct from 'boolean' then return '{"err":"invalide"}'; end if;
    update hmg.membres z set cadeau = case when (a->>'donne')::boolean then now() end from hmg.equipes y
      where y.id = z.equipe and y.groupe = gr and z.id::text = a->>'membre' and not z.coach and z.essai is null
        and (not (a->>'donne')::boolean or z.cadeau is null and (select count(*) from hmg.amis(gr) k where k.parrain = z.id and k.compte) >= 5);
    if not found then return '{"err":"invalide"}'; end if;
  end if;
  return jsonb_build_object('parrains', coalesce((select jsonb_agg(q.l order by q.cadeau is not null, q.n desc, q.tous desc, q.nom) from (
    select z.nom, z.cadeau, count(*) filter (where k.compte) n, count(*) tous, jsonb_build_object('id', z.id, 'nom', z.nom, 't', z.teinte, 'p', z.photo_v, 'a', z.assistant, 'equipe', z.equipe, 'cadeau', z.cadeau, 'n', count(*) filter (where k.compte),
      'amis', jsonb_agg(jsonb_build_object('id', f.id, 'nom', f.nom, 't', f.teinte, 'p', f.photo_v, 'equipe', f.equipe, 'q', f.arrive, 'jours', k.jours, 'semaines', k.semaines, 'j', k.dernier, 'ok', k.compte) order by k.compte desc, k.jours desc, f.arrive)) l
      from hmg.amis(gr) k join hmg.membres z on z.id = k.parrain join hmg.membres f on f.id = k.ami group by z.id) q), '[]'));
end $$;

-- --------------------------------------------------------------------------------------- l'état complet
create or replace function hmg.etat(m hmg.membres) returns jsonb language plpgsql stable set search_path to '' as $$
declare
  e hmg.equipes; auj date := hmg.aujourdhui(); lun date := hmg.lundi(hmg.aujourdhui()); r jsonb; aidants int; ici int; suivi jsonb := hmg.suivi(m);
begin
  select * into e from hmg.equipes where id = m.equipe;
  -- le responsable a une ligne par équipe : il ne compte qu'une fois
  select count(*) filter (where x.assistant and x.id <> m.id) + (bool_or(x.coach) and not m.coach)::int,
    count(*) filter (where x.assistant and x.id <> m.id and x.vu > now() - interval '5 minutes') + (coalesce(bool_or(x.vu > now() - interval '5 minutes') filter (where x.coach), false) and not m.coach)::int
    into aidants, ici from hmg.membres x join hmg.equipes y on y.id = x.equipe where y.groupe = e.groupe;
  r := jsonb_build_object(
    'moi', jsonb_build_object('id', m.id, 'nom', m.nom, 'coach', m.coach, 'assistant', m.assistant, 'essai', m.essai, 'lien', m.lien, 'silence', case when m.silence > now() then m.silence end,
      'evolutions', (
        select count(*) from hmg.evolutions where membre in (select hmg.lignes(m.id))
      ),
      'invites', (select count(*) from hmg.membres where essai is null and (parrain = m.id or m.coach and parrain in (select z.id from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach and y.groupe = e.groupe))),
      'candidature', (select jsonb_build_object('etat', etat, 'demande', demande) from hmg.candidatures where membre = m.id)),
    'equipe', jsonb_build_object('id', e.id, 'nom', e.nom, 'objectif', e.objectif), 'equipes', hmg.soeurs(e.groupe),
    'aidants', jsonb_build_object('total', aidants, 'ici', ici),
    'avis', (select valeur from hmg.reglages where cle = 'avis_publique'),   -- vide : les notifications sont éteintes
    -- Mentors du même groupe, et responsable, qui montrent leurs deux photos.
    -- Le responsable a une ligne par groupe : c'est celle du groupe ouvert qui compte.
    -- Aucune image, aucune phrase dans l’état complet.
    'evolutions', coalesce((
      select jsonb_object_agg(q.membre, q.total) from (
        select case when z.coach then (select id from hmg.membres where equipe = m.equipe and coach) else p.membre end as membre, count(*) as total
        from hmg.evolutions p
        join hmg.membres z on z.id = p.membre
        join hmg.equipes y on y.id = z.equipe
        where y.groupe = e.groupe
          and (z.assistant or z.coach)
          and p.acceptee
          and p.place is not null
        group by 1
        having count(*) = 2
      ) q
      where q.membre is not null
    ), '{}'),
    'fondateurs', 20 - coalesce((select max(numero) from hmg.fondateurs where groupe = e.groupe), 0),   -- les places qui restent
    'jour', auj, 'lundi', lun,
    'membres', (select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'coach', coach, 'a', assistant, 'r', parrain, 't', teinte, 'p', photo_v) || case when assistant then hmg.badges(id) else '{}' end order by coach desc, assistant desc, arrive, id)
      from hmg.membres where equipe = m.equipe),
    -- pour le responsable, « programme » reste celui du groupe, qu'il modifie ; ses séances à lui sont à part, dans « perso »
    'programme', coalesce(case when not m.coach then suivi end, (select jsonb_build_object('semaine', semaine, 'data', data) from hmg.programmes
      where equipe = m.equipe and publie is not null and semaine <= lun order by semaine desc limit 1)),
    'perso', case when m.coach then suivi end,
    'prochain', case when suivi is null or m.coach then (select jsonb_build_object('semaine', semaine, 'data', data) from hmg.programmes
      where equipe = m.equipe and publie is not null and semaine = lun + 7) end,
    -- les carnets de mentors proposés, son objectif d'abord : de quoi les présenter, sans leur contenu
    'programmes', coalesce((select jsonb_agg(jsonb_build_object('m', z.id, 'nom', z.nom, 't', z.teinte, 'p', z.photo_v, 'objectif', y.objectif, 'titre', k.propose->>'titre', 'n', jsonb_array_length(k.propose->'seances'),
        'exos', jsonb_path_query_array(k.propose, '$.seances[0].exos[*].k'), 'suivis', (select count(*) from hmg.membres where suit = z.id and id <> z.id)) order by y.objectif <> e.objectif, k.propose_le, z.id)
      from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe
      where y.groupe = e.groupe and z.assistant and z.id <> m.id and k.propose is not null), '[]'),
    'carnet', hmg.carnet(m),
    'faites', coalesce((select jsonb_agg(jsonb_build_object('m', q.membre, 's', q.seance, 'j', q.jour) order by q.fait) from (
      select s.membre, s.seance, s.jour, s.fait from hmg.seances s join hmg.membres x on x.id = s.membre where x.equipe = m.equipe and s.semaine = lun
      union all   -- le responsable a pu faire une séance de son carnet avec un autre groupe ouvert : elle compte ici aussi
      select m.id, s.seance, s.jour, s.fait from hmg.seances s where m.coach and s.semaine = lun and s.membre <> m.id and s.membre in (select hmg.lignes(m.id))
        and s.seance in (select x->>'id' from jsonb_array_elements(suivi->'data'->'seances') x)) q), '[]'),
    -- la dernière charge de chaque exercice, pour la proposer la fois suivante
    'charges', coalesce((select jsonb_object_agg(k, kg) from (
      select distinct on (x->>'k') x->>'k' k, x->'kg' kg from hmg.seances s, jsonb_array_elements(s.data) x
      where s.membre in (select hmg.lignes(m.id)) and jsonb_typeof(x->'kg') = 'number' and x->>'k' is not null order by x->>'k', s.fait desc) c), '{}'),
    'nonlus', jsonb_build_object(
      'equipe', (select count(*) from hmg.messages where equipe = m.equipe and prive is null and auteur <> m.id
        and id > coalesce((select dernier from hmg.lus where membre = m.id and fil = m.equipe), 0)),
      'aide', (select count(*) from hmg.messages where prive = m.id and auteur <> m.id
        and id > coalesce((select dernier from hmg.lus where membre = m.id and fil = m.id), 0))));
  -- la dernière réponse reçue et pas encore lue, pour l'afficher pendant la séance
  if not m.coach then
    r := r || jsonb_build_object('reponse', (select jsonb_build_object('id', g.id, 'm', x.id, 'nom', x.nom, 't', x.teinte, 'coach', x.coach, 'a', x.assistant, 'x', g.texte, 'e', g.exo, 'carnet', g.titre is not distinct from 'carnet')
      from hmg.messages g join hmg.membres x on x.id = g.auteur where g.prive = m.id and g.auteur <> m.id
        and g.id > coalesce((select dernier from hmg.lus where membre = m.id and fil = m.id), 0) order by g.id desc limit 1));
  end if;
  -- les questions de tous les groupes : celles qui attendent d'abord, la plus ancienne en tête
  if m.coach or m.assistant then
    r := r || jsonb_build_object('aide', coalesce((select jsonb_agg(jsonb_build_object('m', q.prive, 'nom', q.nom, 't', q.teinte, 'equipe', q.equipe_nom, 'texte', left(q.texte, 160), 'exo', q.exo,
        'image', exists (select 1 from hmg.images where message = q.id), 'q', q.envoye, 'attend', q.attend or q.relire, 'relire', q.relire, 'pour', q.pour_nom, 'moi', q.pour = m.id) order by q.attend or q.relire desc, case when q.attend then q.id end, q.id desc) from (
      select z.*, x.nom, x.teinte, y.nom equipe_nom, d.membre is not null relire, case when d.membre is not null then d.pour_nom else (select nom from hmg.membres where id = z.pour) end pour_nom,
          z.auteur = z.prive and z.id > x.regle and (z.titre is distinct from 'carnet' or d.membre is not null) and not exists (select 1 from hmg.messages where prive = x.id and id > z.id and auteur <> x.id) attend
        from hmg.membres x join hmg.equipes y on y.id = x.equipe
        -- une question posée à un mentor choisi n'existe pas pour les autres
        join lateral (select * from hmg.messages where prive = x.id and (m.coach or pour is null or pour = m.id) order by id desc limit 1) z on true
        -- une demande d'avis sur une séance n'attend que l'assistant choisi, ou le responsable
        left join lateral (select k.membre, p.nom pour_nom from hmg.carnets k join hmg.membres p on p.id = k.pour where k.membre = x.id and not x.assistant and k.etat = 'attente' and (m.coach or k.pour = m.id)) d on true
        where y.groupe = e.groupe and x.id <> m.id order by attend desc, case when z.auteur = z.prive and z.id > x.regle then z.id end, z.id desc limit 400) q), '[]'));
  end if;
  if m.coach then
    r := r || jsonb_build_object('suivi', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'arrive', (x.arrive at time zone 'Europe/Paris')::date,
        'derniere', d.j, 'total', d.n, 'ressenti', d.f) order by coalesce(d.j, (x.arrive at time zone 'Europe/Paris')::date))
      from hmg.membres x left join lateral (select max(jour) j, count(*) n, (array_agg(ressenti order by fait desc))[1] f
        from hmg.seances where membre = x.id) d on true where x.equipe = m.equipe and not x.coach), '[]'),
      'bureau', jsonb_build_object('candidatures', (select count(*) from hmg.candidatures c join hmg.membres x on x.id = c.membre join hmg.equipes y on y.id = x.equipe where y.groupe = e.groupe and c.etat = 'attente'),
        'evolutions', (
          select count(*) from hmg.evolutions p
          join hmg.membres z on z.id = p.membre
          join hmg.equipes y on y.id = z.equipe
          where y.groupe = e.groupe
            and z.assistant
            and p.place is not null
            and not p.acceptee
        ),
        'carnets', (select count(*) from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe where y.groupe = e.groupe and z.assistant and k.version > k.vu),
        'alertes', (select count(*) from hmg.signalements where groupe = e.groupe and classe is null),
        'pannes', (select count(*) from hmg.pannes where dernier > now() - interval '1 day'),
        'membres', (select count(*) from hmg.membres x join hmg.equipes y on y.id = x.equipe where y.groupe = e.groupe and not x.coach and x.essai is null),
        'nouveaux', (select count(*) from hmg.membres x join hmg.equipes y on y.id = x.equipe where y.groupe = e.groupe and not x.coach and x.essai is null and x.arrive > now() - interval '7 days'),
        'cadeaux', (select count(*) from (select k.parrain from hmg.amis(e.groupe) k join hmg.membres z on z.id = k.parrain and z.cadeau is null where k.compte group by k.parrain having count(*) >= 5) q)),
      -- un coup d'œil sur chaque équipe : qui est venu cette semaine, et les messages pas encore lus
      'autres', (select jsonb_object_agg(s.id, jsonb_build_object(
          'venus', (select count(distinct x.id) from hmg.membres x join hmg.seances z on z.membre = x.id where x.equipe = s.id and not x.coach and z.semaine = lun),
          'nonlus', (select count(*) from hmg.messages g where g.equipe = s.id and g.prive is null and g.auteur <> c.id
            and g.id > coalesce((select dernier from hmg.lus where membre = c.id and fil = s.id), 0))))
        from hmg.equipes s join hmg.membres c on c.equipe = s.id and c.coach where s.groupe = e.groupe));
  end if;
  return r;
end $$;

-- ----------------------------------------------------------------------------------- toutes les actions
-- « voir », « rejoindre » et « lien_neuf » n'arrivent plus ici : public.hmg les donne à hmg.entrer. « evolution_ajouter » non plus : c'est hmg.parcours. À retirer d'ici à la prochaine installation complète, avec membres.lien
create or replace function hmg.agir(op text, t text, a jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  m hmg.membres; e hmg.equipes; x hmg.membres; g hmg.messages;
  j text; c text; n int; u uuid; d date; b bigint; txt text; gr uuid; v jsonb; mots text; bon boolean;
begin
  a := coalesce(a, '{}');
  if op is null or jsonb_typeof(a) <> 'object' or octet_length(a::text) > 1000000 then return '{"err":"invalide"}'; end if;

  -- ---- sans compte
  if op = 'voir' then   -- à qui est ce lien, et quels groupes il ouvre
    select z.* into m from hmg.membres z where z.lien = hmg.code_net(a->>'invite');
    if not found then return '{"err":"inconnu"}'; end if;
    return jsonb_build_object('parrain', m.nom, 'coach', m.coach, 'assistant', m.assistant, 'equipe', m.equipe,
      'equipes', hmg.soeurs((select groupe from hmg.equipes where id = m.equipe)));
  elsif op = 'panne' then   -- une erreur de l'appli, sans rien sur la personne
    txt := hmg.propre(a->>'quoi', 200);
    if txt = '' or not hmg.plafond('pannes', 300) then return '{"ok":false}'; end if;
    insert into hmg.pannes (quoi) values (txt) on conflict (quoi) do update set n = pannes.n + 1, dernier = now();
    return '{"ok":true}';
  elsif op = 'cle' then
    return jsonb_build_object('ok', exists (select 1 from hmg.cles_coach where empreinte = hmg.empreinte(coalesce(a->>'cle', '')) and reste > 0 and fin > now()));
  elsif op = 'creer' then   -- le responsable ouvre tous ses groupes d'un coup
    txt := hmg.propre(a->>'nom', 20);
    if txt = '' then return '{"err":"nom"}'; end if;
    if a->'seize' is distinct from 'true'::jsonb then return '{"err":"age"}'; end if;   -- 16 ans ou plus, déclaré par la personne
    if jsonb_typeof(a->'equipes') is distinct from 'array' or jsonb_array_length(a->'equipes') not between 1 and 6 then return '{"err":"invalide"}'; end if;
    for v in select * from jsonb_array_elements(a->'equipes') loop
      if hmg.propre(v->>'nom', 40) = '' then return '{"err":"nom"}'; end if;
      if coalesce(v->>'objectif', '') not in ('muscle', 'gras', 'force') then return '{"err":"invalide"}'; end if;
      if not hmg.programme_ok(v->'programme') then return '{"err":"programme"}'; end if;
    end loop;
    update hmg.cles_coach set reste = reste - 1 where empreinte = hmg.empreinte(coalesce(a->>'cle', '')) and reste > 0 and fin > now();
    if not found then return '{"err":"cle"}'; end if;
    c := hmg.hasard(12); gr := gen_random_uuid(); n := 0;
    for v in select * from jsonb_array_elements(a->'equipes') loop
      insert into hmg.equipes (nom, objectif, groupe, cree) values (hmg.propre(v->>'nom', 40),
        v->>'objectif', gr, now() + n * interval '1 millisecond') returning * into e;
      insert into hmg.programmes (equipe, semaine, data, publie) values (e.id, hmg.lundi(hmg.aujourdhui()), v->'programme', now());
      -- un seul code de secours, sur la première ligne : ailleurs, 16 octets au hasard, jamais égaux à une empreinte
      insert into hmg.membres (equipe, nom, coach, code) values (e.id, txt, true, case when n = 0 then hmg.empreinte(c) else uuid_send(gen_random_uuid()) end) returning * into x;
      if n = 0 then m := x; end if;
      insert into hmg.messages (equipe, auteur, genre) values (e.id, x.id, 'arrivee') returning id into b;
      insert into hmg.lus values (x.id, e.id, b);
      n := n + 1;
    end loop;
    return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'code', c, 'etat', hmg.etat(m));
  elsif op = 'rejoindre' then
    txt := hmg.propre(a->>'nom', 20);
    if txt = '' then return '{"err":"nom"}'; end if;
    if a->'seize' is distinct from 'true'::jsonb then return '{"err":"age"}'; end if;   -- 16 ans ou plus, déclaré par la personne
    select z.* into x from hmg.membres z where z.lien = hmg.code_net(a->>'invite');
    if not found then return '{"err":"inconnu"}'; end if;
    -- le groupe choisi, sinon celui de la personne qui invite
    select y.* into e from hmg.equipes y where y.id::text = coalesce(nullif(a->>'equipe', ''), x.equipe::text)
      and y.groupe = (select groupe from hmg.equipes where id = x.equipe) for update;
    if not found then return '{"err":"inconnu"}'; end if;
    select count(*) into n from hmg.membres where equipe = e.id;
    if n >= 60 then return '{"err":"complet"}'; end if;
    if exists (select 1 from hmg.membres where equipe = e.id and lower(nom) = lower(txt)) then return '{"err":"pris"}'; end if;
    if not hmg.plafond('arrivees', 500) then return '{"err":"plafond"}'; end if;
    c := hmg.hasard(12);
    insert into hmg.membres (equipe, nom, teinte, code, parrain) values (e.id, txt, n % 8, hmg.empreinte(c), x.id) returning * into m;
    insert into hmg.messages (equipe, auteur, genre) values (e.id, m.id, 'arrivee') returning id into b;
    insert into hmg.lus values (m.id, e.id, b);
    return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'code', c, 'etat', hmg.etat(m));
  elsif op = 'retrouver' then
    select * into m from hmg.membres where code = hmg.empreinte(hmg.code_net(a->>'code'));
    if not found then return '{"err":"inconnu"}'; end if;
    return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'etat', hmg.etat(m));
  elsif op = 'icone_ouvrir' then   -- l'icône de l'écran d'accueil échange le laissez-passer de Safari contre sa propre clé
    select z.* into m from hmg.appareils k join hmg.membres z on z.id = k.membre
      where k.passe = hmg.empreinte(a->>'passe') and k.passe_le > now() - interval '7 days';
    if not found then return '{"err":"inconnu"}'; end if;
    if not hmg.plafond('passages', 2000) then return '{"err":"plafond"}'; end if;
    select k.passe_cle into c from hmg.appareils k where k.passe = hmg.empreinte(a->>'passe');
    return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'etat', hmg.etat(m), 'cle', c);
  elsif op = 'court_ouvrir' then   -- six chiffres, sur un téléphone déjà connu ; cinq erreurs et il faut le code de secours
    txt := coalesce(a->>'appareil', '');
    select rates, membre, code = hmg.empreinte(txt || ':' || coalesce(a->>'code', '')) into n, u, bon from hmg.codes_courts where appareil = hmg.empreinte(txt) for update;
    if not found then return '{"err":"inconnu"}'; end if;
    if n >= 5 then return '{"err":"bloque"}'; end if;
    if not bon then
      update hmg.codes_courts set rates = rates + 1 where appareil = hmg.empreinte(txt);
      return case when n = 4 then '{"err":"bloque"}'::jsonb else jsonb_build_object('err', 'faux', 'reste', 4 - n) end;
    end if;
    update hmg.codes_courts set rates = 0, vu = now() where appareil = hmg.empreinte(txt);
    select * into m from hmg.membres where id = u;
    return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'etat', hmg.etat(m));
  end if;

  -- ---- avec un compte
  if t is null or t !~ '^[a-f0-9]{64}$' then return '{"err":"compte"}'; end if;
  select y.* into m from hmg.appareils p join hmg.membres y on y.id = p.membre where p.empreinte = hmg.empreinte(t);
  if not found then return '{"err":"compte"}'; end if;
  select groupe into gr from hmg.equipes where id = m.equipe;
  if m.vu < now() - interval '1 minute' then update hmg.membres set vu = now(), silence = case when silence > now() then silence end where id = m.id; end if;   -- un silence fini ne laisse pas de trace
  -- le fil d'aide demandé : le sien, ou celui de n'importe quel membre pour un assistant ou le responsable
  if op in ('fil', 'ecrire', 'regler') and coalesce(a->>'fil', '') <> '' then
    select z.id into u from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id::text = a->>'fil' and y.groupe = gr and not z.coach
      and (z.id = m.id or m.coach or m.assistant);
    if not found then return '{"err":"interdit"}'; end if;
  end if;
  -- le message visé : dans son groupe, dans son fil d'aide, ou dans tous les fils d'aide pour qui aide
  if op in ('bravo', 'effacer', 'signaler', 'image', 'aidee') then
    if coalesce(a->>'id', '') !~ '^\d{1,15}$' then return '{"err":"invalide"}'; end if;
    select z.* into g from hmg.messages z join hmg.equipes y on y.id = z.equipe where z.id = (a->>'id')::bigint and y.groupe = gr
      and (m.coach or z.prive is null and z.equipe = m.equipe or z.prive = m.id or m.assistant and z.prive is not null);
    if not found then return '{"err":"inconnu"}'; end if;
  end if;
  -- en silence : plus rien au groupe ni chez les autres, et on garde son prénom et sa photo. Les séances et sa propre question d'aide marchent toujours : la salle peut poser un vrai problème
  if m.silence > now() and (op in ('bravo', 'profil', 'carnet_repondre') or op = 'ecrire' and u is distinct from m.id) then return '{"err":"silence"}'; end if;

  if op = 'sortir' then   -- ce téléphone n'ouvre plus le compte
    delete from hmg.appareils where empreinte = hmg.empreinte(t); return '{"ok":true}';

  elsif op = 'icone' then   -- Safari demande un laissez-passer pour l'écran d'accueil, ou prolonge le sien ; il meurt avec ce téléphone
    update hmg.appareils set passe_le = now() where empreinte = hmg.empreinte(t) and passe = hmg.empreinte(a->>'passe');
    if found then return '{"ok":true}'; end if;
    j := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); c := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    update hmg.appareils set passe = hmg.empreinte(j), passe_cle = c, passe_le = now() where empreinte = hmg.empreinte(t);
    return jsonb_build_object('passe', j, 'cle', c);

  elsif op = 'avis' then   -- ce téléphone veut des notifications, ou n'en veut plus
    v := a->'avis';
    if v is null or jsonb_typeof(v) <> 'object' then update hmg.appareils set avis = null where empreinte = hmg.empreinte(t); return '{"ok":true}'; end if;
    -- seulement chez Apple, Google, Mozilla ou Microsoft : la base n'écrit pas à une adresse quelconque
    if coalesce(v->>'endpoint', '') !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|jmt17\.google\.com|push\.services\.mozilla\.com|notify\.windows\.com)/[!-~]+$' or char_length(v->>'endpoint') > 1000
      or coalesce(v->>'p256dh', '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(v->>'auth', '') !~ '^[A-Za-z0-9_-]{22}$' then return '{"err":"invalide"}'; end if;
    update hmg.appareils set avis = null where membre = m.id and avis->>'endpoint' = v->>'endpoint';   -- le même téléphone, rouvert avec le code de secours
    update hmg.appareils set avis = jsonb_build_object('endpoint', v->>'endpoint', 'p256dh', v->>'p256dh', 'auth', v->>'auth') where empreinte = hmg.empreinte(t);
    if a->>'essai' = 'true' then perform hmg.avertir(m.id, 'essai', null); perform hmg.envoyer_avis(); end if;
    return '{"ok":true}';

  elsif op = 'etat' then
    update hmg.appareils set vu = now() where empreinte = hmg.empreinte(t) and vu < now() - interval '1 hour';
    update hmg.equipes set vivante = now() where id = m.equipe and vivante < now() - interval '1 day';
    return hmg.etat(m);

  elsif op = 'photos' then
    return coalesce((select jsonb_object_agg(id, jsonb_build_object('p', photo_v, 'src', photo)) from hmg.membres z where photo is not null and (equipe = m.equipe
      or assistant and equipe in (select id from hmg.equipes where groupe = gr) and exists (select 1 from hmg.carnets k where k.membre = z.id and k.propose is not null))), '{}');   -- et les mentors qu'on peut suivre
  elsif op = 'evolution' then
    -- Même lecture pour l’aperçu et pour les autres,
    -- y compris le responsable. Les deux photos, ou rien.
    return coalesce((
      select jsonb_build_object(
        'nom', z.nom,
        'badges', hmg.badges(z.id),
        'photos', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'mois', p.mois,
              'phrase', p.phrase,
              'src', p.src
            ) order by p.mois, p.cree, p.id
          )
          from hmg.evolutions p
          where p.membre = z.id and p.acceptee and p.place is not null
          having count(*) = 2
        ), '[]')
      )
      from hmg.membres z
      join hmg.equipes y on y.id = z.equipe
      where y.groupe = gr
        and z.assistant
        and z.id::text = a->>'membre'
    ), '{"err":"inconnu"}');

  elsif op = 'mes_evolutions' then
    -- Reste accessible après le retrait du badge.
    return jsonb_build_object(
      'photos', coalesce((
        select jsonb_agg(
          to_jsonb(p) - 'membre'
          order by p.mois, p.cree, p.id
        )
        from hmg.evolutions p
        where p.membre = m.id
      ), '[]')
    );

  elsif op = 'evolution_enlever' then
    -- « autres » : les photos sans place, d'un seul geste.
    delete from hmg.evolutions
    where membre = m.id
      and (id::text = a->>'id' or place is null and a->>'id' = 'autres');

    if not found then return '{"err":"inconnu"}'; end if;

    return hmg.etat(m);

  elsif op = 'evolution_ajouter' then
    -- Deux téléphones ne peuvent pas remplir
    -- la même place en même temps.
    select z.* into x
    from hmg.membres z
    where z.id = m.id and z.assistant and not z.coach
    for update;

    if not found then return '{"err":"interdit"}'; end if;

    if coalesce(a->>'place','') not in ('avant','apres')
      then return '{"err":"invalide"}';
    end if;

    if a->'atteste' is distinct from 'true'::jsonb
      then return '{"err":"attestation"}';
    end if;

    j := a->>'mois';

    if j is null
      or j !~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
      or left(j,4) = '0000'
      or j > to_char(hmg.aujourdhui(),'YYYY-MM')
      then return '{"err":"date"}';
    end if;

    if a ? 'phrase' and (
      jsonb_typeof(a->'phrase') <> 'string'
      or length(a->>'phrase') > 80
    ) then return '{"err":"phrase"}'; end if;

    txt := hmg.propre(a->>'phrase',80);

    if hmg.regles(txt,true) is not null
      or lower(txt) ~ '\m(poids|kilos?|tour de taille|classement|note|promis|garanti(e|s|es)?)\M|[0-9] *(kg|cm|/10)'
      then return '{"err":"phrase"}';
    end if;

    -- Avant est plus ancienne qu'Après.
    -- On compare à la dernière photo envoyée pour l'autre place.
    if exists (
      select 1 from (
        select p.mois
        from hmg.evolutions p
        where p.membre = m.id and p.place <> a->>'place'
        order by p.acceptee
        limit 1
      ) q
      where case when a->>'place' = 'avant'
        then j >= q.mois else j <= q.mois end
    ) then return '{"err":"ordre"}'; end if;

    if not hmg.jpeg_evolution(a->>'src')
      then return '{"err":"photo"}';
    end if;

    -- 20 envois en 24 heures, photos enlevées comprises.
    -- Chacun essaie plusieurs photos avant de trouver les deux bonnes,
    -- et une place ne garde jamais plus de deux photos.
    if (select count(*) from hmg.envois_evolution
        where membre = m.id and cree > now() - interval '1 day') >= 20
      or not hmg.plafond('evolutions', 300)
      then return '{"err":"photos"}';
    end if;

    insert into hmg.envois_evolution (membre)
    values (m.id);

    -- Un nouvel envoi remplace celui qui attend.
    -- La photo déjà acceptée reste visible jusqu'à la réponse.
    delete from hmg.evolutions
    where membre = m.id and place = a->>'place' and not acceptee;

    insert into hmg.evolutions (
      membre, place, mois, phrase, src, atteste
    ) values (
      m.id, a->>'place', j, txt, a->>'src', true
    );

    return hmg.etat(x);

  elsif op = 'fil' then
    select max(id) into b from hmg.messages where prive is not distinct from u and (u is not null or equipe = m.equipe);
    if b is not null and (u is null or u = m.id) then
      insert into hmg.lus values (m.id, coalesce(u, m.equipe), b) on conflict (membre, fil) do update set dernier = greatest(lus.dernier, excluded.dernier)
        where lus.dernier < excluded.dernier;
    end if;
    return jsonb_build_object('messages', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'm', z.auteur, 'g', z.genre, 'x', z.texte, 't', z.titre,
        'q', z.envoye, 'e', z.exo, 'i', exists (select 1 from hmg.images where message = z.id), 'b', (select count(*) from hmg.bravos where message = z.id),
        'moi', exists (select 1 from hmg.bravos where message = z.id and membre = m.id),
        -- une séance finie : ses exercices et leurs séries, jamais un poids ni des répétitions. La séance et son message sont écrits ensemble, donc à la même heure
        'f', case when z.genre = 'seance' then (select jsonb_build_object('d', (select jsonb_agg(jsonb_build_object('k', w.exo->'k', 's', w.exo->'s') order by w.rang) from jsonb_array_elements(s.data) with ordinality w(exo, rang)),
          'n', (select count(*) from hmg.seances v where v.membre = s.membre and v.semaine = s.semaine and v.fait <= s.fait)) from hmg.seances s where s.membre = z.auteur and s.fait = z.envoye limit 1) end,
        's', case when m.coach or m.assistant then (select jsonb_build_object('x', texte, 'e', exo) from hmg.suggestions where message = z.id) end) order by z.id)
      from (select * from hmg.messages where prive is not distinct from u and (u is not null or equipe = m.equipe) order by id desc limit 100) z), '[]'))
      -- dans un fil d'aide, la personne qui répond peut venir d'un autre groupe
      || case when u is null then '{}'::jsonb else jsonb_build_object('regle', (select regle from hmg.membres where id = u),
        'gens', (select jsonb_object_agg(z.id, jsonb_build_object('id', z.id, 'nom', z.nom, 'coach', z.coach, 'a', z.assistant, 't', z.teinte, 'equipe', y.nom) || case when z.assistant then hmg.badges(z.id) else '{}' end) from hmg.membres z join hmg.equipes y on y.id = z.equipe
          where z.id = u or z.id in (select auteur from hmg.messages where prive = u)),
        'aidees', case when u = m.id then (select jsonb_object_agg(mentor, coalesce(message, 0)) from hmg.aidees where membre = u) end) end;

  elsif op = 'ecrire' then
    txt := btrim(left(coalesce(a->>'texte', ''), 1000));
    if a->>'image' is not null then   -- une photo seulement dans un fil d'aide
      if u is null then return '{"err":"interdit"}'; end if;
      if octet_length(a->>'image') > 260000 or a->>'image' !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' then return '{"err":"photo"}'; end if;
    elsif txt = '' then return '{"err":"vide"}'; end if;
    if (select count(*) from hmg.messages where auteur = m.id and envoye > now() - interval '1 minute') >= 20 then return '{"err":"doucement"}'; end if;
    if a->>'image' is not null and not hmg.place_image(m.id)
      then return '{"err":"plafond"}';
    end if;
    insert into hmg.messages (equipe, prive, auteur, genre, texte, exo) values (case when u is null then m.equipe else (select equipe from hmg.membres where id = u) end,
      u, m.id, 'texte', txt, case when a->>'exo' ~ '^[a-z0-9]{1,16}$' then a->>'exo' end) returning id into b;
    if a->>'image' is not null then insert into hmg.images (message, src) values (b, a->>'image'); end if;
    mots := case when not m.coach then hmg.regles(txt, u is not null) end;
    if u <> m.id and mots = '3|Problème de santé à voir vite' then mots := null; end if;   -- un assistant qui répond « si tu as mal à la poitrine… » fait bien son travail
    if mots is not null then
      insert into hmg.signalements (groupe, source, gravite, motif, extrait, nom, message, membre)
        values (gr, 'regle', split_part(mots, '|', 1)::smallint, split_part(mots, '|', 2), left(txt, 300), m.nom, b, m.id);
    end if;
    return jsonb_build_object('id', b);

  elsif op = 'regler' then   -- la question est réglée : elle quitte la liste d'attente
    if u is null then return '{"err":"invalide"}'; end if;
    -- « dernier » = ce que l'assistant avait sous les yeux : une question arrivée entre-temps reste en attente
    if coalesce(a->>'dernier', '') !~ '^\d{1,15}$' then return '{"err":"invalide"}'; end if;
    update hmg.membres set regle = greatest(regle, coalesce((select max(id) from hmg.messages where prive = u and id <= (a->>'dernier')::bigint), 0)) where id = u;
    return hmg.etat(m);

  elsif op = 'image' then
    return coalesce((select jsonb_build_object('src', src) from hmg.images where message = g.id), '{"err":"inconnu"}');

  elsif op = 'signaler' then
    if g.auteur = m.id then return '{"err":"interdit"}'; end if;
    if not exists (select 1 from hmg.signalements where par = m.id and message = g.id) then
      if (select count(*) from hmg.signalements where par = m.id and cree > now() - interval '1 day') >= 20 then return '{"err":"plafond"}'; end if;
      insert into hmg.signalements (groupe, source, gravite, motif, extrait, nom, message, membre, par)
        values (gr, 'membre', 2, coalesce(nullif(hmg.propre(a->>'motif', 120), ''), 'Signalé par un membre'), left(g.texte, 300),
          coalesce((select nom from hmg.membres where id = g.auteur), ''), g.id, g.auteur, m.id);
    end if;
    return '{"ok":true}';

  elsif op = 'bravo' then
    delete from hmg.bravos where message = g.id and membre = m.id;
    if not found then insert into hmg.bravos values (g.id, m.id); end if;
    return '{"ok":true}';
  elsif op = 'aidee' then   -- « Ça m'a aidé », sous la réponse d'un mentor à sa propre question ; le retoucher l'enlève
    select z.* into x from hmg.membres z where z.id = g.auteur and z.assistant and z.id <> m.id;
    if not found or g.prive is distinct from m.id or m.coach then return '{"err":"interdit"}'; end if;
    if a->>'oui' = 'false' then delete from hmg.aidees where mentor = x.id and membre = m.id;
    else insert into hmg.aidees (mentor, membre, message, compte) values (x.id, m.id, g.id, m.essai is null or x.essai is not null) on conflict (mentor, membre) do nothing; end if;
    return jsonb_build_object('badges', hmg.badges(x.id));
  elsif op = 'effacer' then
    if g.auteur <> m.id and not m.coach then return '{"err":"interdit"}'; end if;
    delete from hmg.messages where id = g.id;
    return '{"ok":true}';

  elsif op = 'candidater' then   -- devenir assistant coach : 4 ans de salle au moins, le responsable décide
    if m.coach or m.assistant then return '{"err":"interdit"}'; end if;
    if coalesce(a->>'annees', '') !~ '^\d{1,2}$' then return '{"err":"annees"}'; end if;
    if (a->>'annees')::int < 4 or (a->>'annees')::int > 60 then return '{"err":"annees"}'; end if;
    txt := btrim(left(coalesce(a->>'parcours', ''), 600));
    if char_length(txt) < 20 then return '{"err":"parcours"}'; end if;
    insert into hmg.candidatures (membre, annees, salle, parcours) values (m.id, (a->>'annees')::int, hmg.propre(a->>'salle', 60), txt)
      on conflict (membre) do update set annees = excluded.annees, salle = excluded.salle, parcours = excluded.parcours, etat = 'attente', demande = null, reponse = null, preuve = null, cree = now()
        where candidatures.etat = 'refusee';
    if not found then return '{"err":"deja"}'; end if;
    return hmg.etat(m);
  elsif op = 'preuve' then   -- répondre au responsable, avec une photo si besoin
    txt := btrim(left(coalesce(a->>'texte', ''), 600));
    if a->>'photo' is not null and (octet_length(a->>'photo') > 400000 or a->>'photo' !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then return '{"err":"photo"}'; end if;
    if txt = '' and a->>'photo' is null then return '{"err":"vide"}'; end if;
    update hmg.candidatures set etat = 'attente', reponse = nullif(txt, ''), preuve = a->>'photo' where membre = m.id and etat = 'preuve';
    if not found then return '{"err":"invalide"}'; end if;
    return hmg.etat(m);
  elsif op = 'retirer_candidature' then
    delete from hmg.candidatures where membre = m.id and etat in ('attente', 'preuve');
    return hmg.etat(m);

  elsif op = 'lien_neuf' then   -- l'ancien lien d'invitation ne marche plus
    update hmg.membres set lien = hmg.hasard(10) where id = m.id returning * into m;
    return hmg.etat(m);

  elsif op = 'seance' then
    if coalesce(a->>'jour', '') !~ '^\d{4}-\d\d-\d\d$' then return '{"err":"invalide"}'; end if;
    begin d := (a->>'jour')::date; exception when others then return '{"err":"invalide"}'; end;
    if d not between hmg.aujourdhui() - 14 and hmg.aujourdhui() + 1 then return '{"err":"date"}'; end if;
    txt := hmg.propre(a->>'titre', 60);
    if txt = '' or coalesce(a->>'seance', '') !~ '^[a-z0-9]{1,16}$' or jsonb_typeof(a->'data') is distinct from 'array'
      or octet_length((a->'data')::text) > 8000 or coalesce(a->>'ressenti', '2') !~ '^[123]$' then return '{"err":"invalide"}'; end if;
    insert into hmg.seances (membre, semaine, seance, titre, jour, data, ressenti)
      values (m.id, hmg.lundi(d), a->>'seance', txt, d, a->'data', (a->>'ressenti')::smallint) on conflict do nothing;
    bon := found;
    if not bon then
      update hmg.seances set data = a->'data', ressenti = (a->>'ressenti')::smallint
        where membre = m.id and semaine = hmg.lundi(d) and seance = a->>'seance';
    end if;
    -- « prive » : la personne a terminé sans envoyer au groupe. La séance compte, mais aucun message ne part. Refaite puis envoyée, elle part cette fois-là
    if a->'prive' is distinct from 'true'::jsonb and not bon and not exists (select 1 from hmg.seances s join hmg.messages z on z.auteur = s.membre and z.genre = 'seance' and z.envoye = s.fait
        where s.membre = m.id and s.semaine = hmg.lundi(d) and s.seance = a->>'seance') then
      update hmg.seances set fait = now() where membre = m.id and semaine = hmg.lundi(d) and seance = a->>'seance';
      bon := true;
    end if;
    if bon and a->'prive' is distinct from 'true'::jsonb then
      insert into hmg.messages (equipe, auteur, genre, titre, texte) values (m.equipe, m.id, 'seance', txt, case when m.silence > now() then '' else btrim(left(coalesce(a->>'mot', ''), 300)) end);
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
    delete from hmg.codes_courts k using hmg.membres z, hmg.equipes y where m.coach and z.id = k.membre and y.id = z.equipe and y.groupe = gr;
    return jsonb_build_object('code', c);

  elsif op = 'donnees' then
    return jsonb_build_object('nom', m.nom, 'responsable', m.coach, 'assistant', m.assistant, 'arrivee', m.arrive, 'silence', m.silence, 'photo', m.photo,
      'evolutions', (
        select coalesce(
          jsonb_agg(
            to_jsonb(p) - 'membre'
            order by p.mois, p.cree, p.id
          ), '[]'
        )
        from hmg.evolutions p
        where p.membre = m.id
      ),
      'candidature', (select to_jsonb(k) - 'membre' - 'id' from hmg.candidatures k where membre = m.id),
      'carnet', (select jsonb_build_object('seances', k.data, 'maj', k.maj, 'propose', k.propose, 'valide', k.valide, 'valide_le', k.valide_le, 'demande', k.demande, 'a', (select nom from hmg.membres where id = k.pour)) from hmg.carnets k where membre = hmg.carnet_a(m)),
      'badges', hmg.badges(m.id),
      'mentors_remercies', (select coalesce(jsonb_agg(jsonb_build_object('mentor', z.nom, 'le', k.cree) order by k.cree), '[]') from hmg.aidees k join hmg.membres z on z.id = k.mentor where k.membre = m.id),
      'programme_suivi', (select nom from hmg.membres where id = case when m.coach then (select z.suit from hmg.membres z where z.id = hmg.carnet_a(m)) else m.suit end),
      'equipe', (select nom from hmg.equipes where id = m.equipe),
      'appareils', (select coalesce(jsonb_agg(vu), '[]') from hmg.appareils where membre = m.id),
      'notifications', (select count(*) from hmg.appareils where membre = m.id and avis is not null),
      'seances', (select coalesce(jsonb_agg(to_jsonb(s) - 'membre' order by s.fait), '[]') from hmg.seances s where membre = m.id),
      'messages', (select coalesce(jsonb_agg(jsonb_build_object('texte', texte, 'titre', titre, 'genre', genre, 'aide', prive is not null, 'exercice', exo, 'photo', (select src from hmg.images where message = messages.id), 'envoye', envoye) order by id), '[]') from hmg.messages where auteur = m.id));

  -- ---- les carnets
  elsif op = 'programme_assistant' then   -- lire celui d'un mentor, une fois proposé
    return coalesce((select jsonb_build_object('data', k.propose, 'm', z.id, 'nom', z.nom, 't', z.teinte)
      from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe
      where z.id::text = a->>'membre' and z.assistant and k.propose is not null and y.groupe = gr), '{"err":"inconnu"}');
  elsif op = 'suivre' then   -- suivre un carnet, ou revenir au programme du groupe
    if m.coach then   -- le sien, ou aucun
      u := hmg.carnet_a(m);
      if a->>'membre' is not null and (a->>'membre' <> m.id::text or not exists (select 1 from hmg.carnets where membre = u)) then return '{"err":"inconnu"}'; end if;
      update hmg.membres set suit = case when a->>'membre' is not null then u end where id = u;
    elsif a->>'membre' is null then
      update hmg.membres set suit = null where id = m.id returning * into m;
    else
      select z.id into u from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe
        where z.id::text = a->>'membre' and y.groupe = gr and (z.id = m.id and (m.assistant or k.valide is not null)
          or z.id <> m.id and z.assistant and k.propose is not null);
      if not found then return '{"err":"inconnu"}'; end if;
      update hmg.membres set suit = u where id = m.id returning * into m;
    end if;
    return hmg.etat(m);
  elsif op = 'carnet' then   -- le lire, ou l'enregistrer
    u := hmg.carnet_a(m);
    if not a ? 'data' then
      return coalesce((select jsonb_build_object('data', data, 'version', version) from hmg.carnets where membre = u), '{"vide":true}');
    end if;
    v := hmg.carnet_net(a->'data');
    if v is null then return '{"err":"programme"}'; end if;
    bon := not exists (select 1 from hmg.carnets where membre = u);
    insert into hmg.carnets (membre, data) values (u, v)
      on conflict (membre) do update set data = excluded.data, version = carnets.version + 1, maj = now() where carnets.data <> excluded.data;
    if bon and (m.assistant or m.coach) then update hmg.membres set suit = m.id where id = m.id returning * into m; end if;   -- un assistant suit ses propres séances, le responsable aussi
    return jsonb_build_object('carnet', hmg.carnet(m), 'suivi', hmg.suivi(m));
  elsif op = 'carnet_effacer' then   -- ceux qui le suivaient reviennent au programme du groupe
    u := hmg.carnet_a(m);
    delete from hmg.carnets where membre = u;
    update hmg.membres set suit = null where suit = u;
    select * into m from hmg.membres where id = m.id;
    return hmg.etat(m);
  elsif op = 'assistants' then   -- à qui demander : ceux passés dans les trois dernières semaines, et le responsable
    return jsonb_build_object('assistants', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'nom', z.nom, 't', z.teinte, 'coach', z.coach, 'objectif', case when z.assistant then y.objectif end,
        'ici', z.vu > now() - interval '5 minutes', 'avis', (select count(*) from hmg.carnets where valide_par = z.id)) order by z.coach, z.vu > now() - interval '5 minutes' desc, z.vu desc)
      from hmg.membres z join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.id <> m.id and (z.assistant and z.vu > now() - interval '21 days' or z.coach and z.equipe = m.equipe)), '[]'));
  elsif op = 'carnet_demander' then   -- l'avis d'un assistant. La demande passe par son fil d'aide : les autres assistants et le responsable la lisent aussi
    if m.coach or m.assistant then return '{"err":"interdit"}'; end if;
    select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id::text = a->>'a' and y.groupe = gr and (z.assistant or z.coach);
    if not found then return '{"err":"inconnu"}'; end if;
    if (select count(*) from hmg.messages where auteur = m.id and titre = 'carnet' and envoye > now() - interval '1 day') >= 8 then return '{"err":"plafond"}'; end if;
    update hmg.carnets set pour = x.id, demande = now(), etat = 'attente' where membre = m.id returning data into v;
    if not found then return '{"err":"programme"}'; end if;
    txt := btrim(left(coalesce(a->>'mot', ''), 300));
    insert into hmg.messages (equipe, prive, auteur, genre, titre, texte) values (m.equipe, m.id, m.id, 'texte', 'carnet', case when txt = '' then x.nom || ', tu peux regarder ma séance ?' else txt end) returning id into b;
    mots := hmg.regles(txt || ' ' || hmg.carnet_mots(v), true);
  elsif op = 'carnet_annuler' then
    update hmg.carnets set pour = null, etat = case when valide is not null then 'valide' end where membre = m.id and etat = 'attente';
    return hmg.etat(m);
  elsif op = 'carnet_lire' then   -- celui d'un membre qui a demandé un avis
    if not (m.coach or m.assistant) then return '{"err":"interdit"}'; end if;
    return coalesce((select jsonb_build_object('m', z.id, 'nom', z.nom, 't', z.teinte, 'equipe', y.nom, 'objectif', y.objectif, 'data', k.data, 'version', k.version, 'etat', k.etat, 'q', k.demande,
        'pour', p.nom, 'moi', k.etat = 'attente' and (m.coach or k.pour = m.id),
        'mot', (select texte from hmg.messages where prive = z.id and auteur = z.id and titre = 'carnet' order by id desc limit 1))
      from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe left join hmg.membres p on p.id = k.pour
      where z.id::text = a->>'membre' and y.groupe = gr and not z.assistant and k.demande is not null), '{"err":"inconnu"}');
  elsif op = 'carnet_repondre' then   -- valider, conseiller, ou corriger pour la personne
    if coalesce(a->>'choix', '') not in ('valider', 'conseil', 'modifier') then return '{"err":"invalide"}'; end if;
    txt := btrim(left(coalesce(a->>'mot', ''), 600));
    if a->>'choix' = 'conseil' and txt = '' then return '{"err":"vide"}'; end if;
    select z.* into x from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe
      where z.id::text = a->>'membre' and y.groupe = gr and not z.assistant and k.etat = 'attente' and k.version::text = a->>'version' and (m.coach or m.assistant and k.pour = m.id) for update of k;
    if not found then return '{"err":"change"}'; end if;
    if a->>'choix' = 'conseil' then
      update hmg.carnets set etat = 'conseil' where membre = x.id;
    else
      if a->>'choix' = 'modifier' then
        v := hmg.carnet_net(a->'data');
        if v is null then return '{"err":"programme"}'; end if;
        update hmg.carnets set data = v, version = version + 1, maj = now() where membre = x.id;
      end if;
      update hmg.carnets set etat = 'valide', valide = data, valide_version = version, valide_par = m.id, valide_le = now() where membre = x.id;
      update hmg.membres set suit = x.id where id = x.id;   -- la personne n'a plus rien à faire : ses séances sont là
    end if;
    if txt = '' then txt := case when a->>'choix' = 'modifier' then 'J’ai changé deux ou trois choses, puis validé. Tes séances sont prêtes.' else 'C’est validé. Tes séances sont prêtes.' end; end if;
    insert into hmg.messages (equipe, prive, auteur, genre, titre, texte) values (x.equipe, x.id, m.id, 'texte', 'carnet', txt) returning id into b;
    mots := case when not m.coach then hmg.regles(txt || case when a->>'choix' = 'modifier' then ' ' || hmg.carnet_mots(v) else '' end, true) end;
    if mots = '3|Problème de santé à voir vite' then mots := null; end if;

  elsif op = 'changer' then   -- passer dans un autre groupe, avec ses séances et son fil d'aide
    if m.coach then return '{"err":"interdit"}'; end if;
    select y.* into e from hmg.equipes y where y.id::text = a->>'equipe' and y.id <> m.equipe and y.groupe = gr for update;
    if not found then return '{"err":"inconnu"}'; end if;
    if (select count(*) from hmg.membres where equipe = e.id) >= 60 then return '{"err":"complet"}'; end if;
    if exists (select 1 from hmg.membres where equipe = e.id and lower(nom) = lower(m.nom)) then return '{"err":"pris"}'; end if;
    delete from hmg.messages where auteur = m.id and genre = 'arrivee';
    update hmg.messages set equipe = e.id where prive = m.id;
    -- un autre groupe, un autre objectif : on repart sur le programme de ce groupe
    update hmg.membres set equipe = e.id, suit = null, photo_v = case when photo is null then 0 else (select max(photo_v) from hmg.membres where equipe = e.id) + 1 end where id = m.id returning * into m;
    insert into hmg.messages (equipe, auteur, genre) values (e.id, m.id, 'arrivee') returning id into b;
    insert into hmg.lus values (m.id, e.id, b) on conflict (membre, fil) do update set dernier = excluded.dernier;
    return hmg.etat(m);

  elsif op = 'partir' then   -- un membre s'efface ; le responsable efface le groupe ouvert
    if m.coach then
      select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach and z.id <> m.id
        and y.groupe = (select groupe from hmg.equipes where id = m.equipe) order by y.cree, y.id limit 1;
      txt := (select coalesce(jsonb_agg(nom), '[]') from hmg.videos where equipe = m.equipe)::text;
      update hmg.videos set etat = 'retrait' where equipe = m.equipe;
      if x.id is not null then   -- ses téléphones passent dans une équipe qui reste
        update hmg.appareils set membre = x.id where membre = m.id;
        update hmg.codes_courts set membre = x.id where membre = m.id;
      end if;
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
  -- une demande d'avis ou sa réponse : les mêmes règles automatiques que pour un message
  if op in ('carnet_demander', 'carnet_repondre') then
    if mots is not null then
      insert into hmg.signalements (groupe, source, gravite, motif, extrait, nom, message, membre)
        values (gr, 'regle', split_part(mots, '|', 1)::smallint, split_part(mots, '|', 2), left(txt, 300), m.nom, b, m.id);
    end if;
    return hmg.etat(m);
  end if;

  -- ---- le responsable seulement
  if not m.coach then return '{"err":"interdit"}'; end if;
  if op = 'mode' then   -- ouvrir son profil assistant ou son profil membre, créé la première fois
    txt := a->>'quoi';
    if txt is null or txt not in ('assistant', 'membre') then return '{"err":"invalide"}'; end if;
    perform 1 from hmg.equipes where groupe = gr order by id for update;
    select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.essai = txt order by z.arrive, z.id limit 1;
    if not found then
      select count(*) into n from hmg.membres where equipe = m.equipe;
      if n >= 60 then return '{"err":"complet"}'; end if;
      select k.nom into c from (select case when txt = 'assistant' then 'Mentor' else 'Invité' end || case when i > 1 then ' ' || i else '' end as nom, i from generate_series(1, 61) i) k
        where not exists (select 1 from hmg.membres z where z.equipe = m.equipe and lower(z.nom) = lower(k.nom)) order by k.i limit 1;
      insert into hmg.membres (equipe, nom, teinte, code, parrain, essai, assistant) values (m.equipe, c, n % 8, uuid_send(gen_random_uuid()), m.id, txt, txt = 'assistant') returning * into x;
      insert into hmg.lus values (x.id, x.equipe, coalesce((select max(id) from hmg.messages where equipe = x.equipe and prive is null), 0));
    elsif txt = 'assistant' and not x.assistant then
      update hmg.membres set assistant = true where id = x.id returning * into x;
    end if;
    return jsonb_build_object('jeton', hmg.ouvrir(x.id), 'etat', hmg.etat(x));

  elsif op = 'court' then   -- choisir ou retirer ses six chiffres sur ce téléphone
    txt := coalesce(a->>'appareil', ''); c := a->>'code';
    if txt !~ '^[a-f0-9]{64}$' or c !~ '^\d{6}$' or not a ? 'code' then return '{"err":"invalide"}'; end if;
    if c is null then delete from hmg.codes_courts where appareil = hmg.empreinte(txt); return '{"ok":true}'; end if;
    if c ~ '^(\d)\1{5}$' or c in ('123456', '654321') then return '{"err":"simple"}'; end if;
    insert into hmg.codes_courts (appareil, membre, code) values (hmg.empreinte(txt), m.id, hmg.empreinte(txt || ':' || c))
      on conflict (appareil) do update set membre = excluded.membre, code = excluded.code, rates = 0, vu = now();
    delete from hmg.codes_courts where membre = m.id and appareil not in (select k.appareil from hmg.codes_courts k where k.membre = m.id order by k.vu desc, k.appareil limit 10);
    return '{"ok":true}';

  -- Une seule grande photo à la fois,
  -- sans la conserver dans le bureau.
  elsif op = 'evolution_attente' then
    return coalesce((
      select jsonb_build_object(
        'id', p.id,
        'nom', z.nom,
        'equipe', y.nom,
        'place', p.place,
        'mois', p.mois,
        'phrase', p.phrase,
        'src', p.src
      )
      from hmg.evolutions p
      join hmg.membres z on z.id = p.membre
      join hmg.equipes y on y.id = z.equipe
      where y.groupe = gr
        and z.assistant
        and p.place is not null
        and not p.acceptee
      order by p.cree, p.id
      limit 1
    ), '{}');

  elsif op = 'evolution_decider' then
    if coalesce(a->>'choix','') not in ('accepter','refuser')
      then return '{"err":"invalide"}';
    end if;

    select p.id into u
    from hmg.evolutions p
    join hmg.membres z on z.id = p.membre
    join hmg.equipes y on y.id = z.equipe
    where y.groupe = gr
      and z.assistant
      and p.place is not null
      and not p.acceptee
      and p.id::text = a->>'id'
    for update of z, p;

    if not found then return '{"err":"inconnu"}'; end if;

    if a->>'choix' = 'accepter' then
      -- Elle prend la place de l'ancienne, qui est effacée.
      delete from hmg.evolutions o
      using hmg.evolutions p
      where p.id = u and o.membre = p.membre
        and o.place = p.place and o.acceptee;

      update hmg.evolutions set acceptee = true where id = u;
    else
      delete from hmg.evolutions where id = u;
    end if;

    return hmg.etat(m);
  end if;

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
    update hmg.equipes set nom = txt, objectif = case when a->>'objectif' in ('muscle', 'gras', 'force') then a->>'objectif' else objectif end where id = m.equipe;
    return hmg.etat(m);
  elsif op = 'equipe_neuve' then   -- une équipe de plus, avec un autre objectif et son propre programme
    txt := hmg.propre(a->>'equipe', 40);
    if txt = '' then return '{"err":"nom"}'; end if;
    if coalesce(a->>'objectif', '') not in ('muscle', 'gras', 'force') then return '{"err":"invalide"}'; end if;
    if not hmg.programme_ok(a->'programme') then return '{"err":"programme"}'; end if;
    select * into e from hmg.equipes where id = m.equipe;
    perform 1 from hmg.equipes where groupe = e.groupe for update;
    if (select count(*) from hmg.equipes where groupe = e.groupe) >= 6 then return '{"err":"plein"}'; end if;
    insert into hmg.equipes (nom, objectif, groupe) values (txt, a->>'objectif', e.groupe) returning * into e;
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
  elsif op = 'retirer' then   -- exclure quelqu'un, dans n'importe quel groupe
    delete from hmg.membres z using hmg.equipes y where y.id = z.equipe and z.id::text = a->>'membre' and y.groupe = gr and not z.coach;
    if not found then return '{"err":"inconnu"}'; end if;
    return hmg.etat(m);
  elsif op = 'merci' then   -- le badge rare d'un mentor, avec un mot ; sans mot, il est repris
    txt := hmg.propre(a->>'mot', 120);
    select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id::text = a->>'membre' and y.groupe = gr and z.assistant;
    if not found then return '{"err":"inconnu"}'; end if;
    if coalesce(txt, '') = '' then delete from hmg.mercis where membre = x.id;
    else insert into hmg.mercis (membre, mot) values (x.id, txt) on conflict (membre) do update set mot = excluded.mot, cree = now(); end if;
    return jsonb_build_object('badges', hmg.badges(x.id));
  elsif op = 'silence' then   -- couper ses messages au groupe pendant 1 heure, 1 jour ou 1 semaine ; 0 lui rend la parole
    if coalesce(a->>'heures', '') not in ('0', '1', '24', '168') then return '{"err":"invalide"}'; end if;
    update hmg.membres z set silence = case when a->>'heures' <> '0' then now() + make_interval(hours => (a->>'heures')::int) end
      from hmg.equipes y where y.id = z.equipe and z.id::text = a->>'membre' and y.groupe = gr and not z.coach returning z.* into x;
    if not found then return '{"err":"inconnu"}'; end if;
    return jsonb_build_object('silence', x.silence);

  elsif op = 'bureau' then   -- ce que le responsable est seul à voir
    return jsonb_build_object(
      'candidatures', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'm', x2.id, 'nom', x2.nom, 't', x2.teinte, 'equipe', y.nom, 'annees', k.annees, 'salle', k.salle, 'parcours', k.parcours,
          'etat', k.etat, 'demande', k.demande, 'reponse', k.reponse, 'preuve', k.preuve is not null, 'q', k.cree) order by k.etat, k.cree)
        from hmg.candidatures k join hmg.membres x2 on x2.id = k.membre join hmg.equipes y on y.id = x2.equipe where y.groupe = gr and k.etat in ('attente', 'preuve')), '[]'),
      'assistants', coalesce((select jsonb_agg(jsonb_build_object('m', x2.id, 'nom', x2.nom, 't', x2.teinte, 'equipe', y.nom, 'ici', x2.vu > now() - interval '5 minutes',
          'reponses', (select count(*) from hmg.messages where auteur = x2.id and prive is not null and prive <> x2.id)) order by x2.nom)
        from hmg.membres x2 join hmg.equipes y on y.id = x2.equipe where y.groupe = gr and x2.assistant), '[]'),
      'alertes', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'source', z.source, 'gravite', z.gravite, 'motif', z.motif, 'extrait', z.extrait, 'nom', z.nom, 'm', z.membre, 'message', z.message,
          'fil', (select prive from hmg.messages where id = z.message), 'par', (select nom from hmg.membres where id = z.par), 'q', z.cree) order by z.gravite desc, z.id desc)
        from (select * from hmg.signalements where groupe = gr and classe is null order by gravite desc, id desc limit 100) z), '[]'),
      'sante', jsonb_build_object(
        'membres', (select count(*) from hmg.membres x2 join hmg.equipes y on y.id = x2.equipe where y.groupe = gr and not x2.coach and x2.essai is null),
        'actifs', (select count(*) from hmg.membres x2 join hmg.equipes y on y.id = x2.equipe where y.groupe = gr and not x2.coach and x2.essai is null and x2.vu > now() - interval '1 day'),
        'messages', (select count(*) from hmg.messages z join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.genre = 'texte' and z.envoye > now() - interval '1 day'),
        'seances', (select count(*) from hmg.seances z join hmg.membres x2 on x2.id = z.membre join hmg.equipes y on y.id = x2.equipe where y.groupe = gr and z.fait > now() - interval '1 day'),
        'ia', (select max(pris) from hmg.relectures where fait),
        'pannes', coalesce((select jsonb_agg(jsonb_build_object('quoi', quoi, 'n', z.n, 'q', dernier) order by dernier desc) from (select * from hmg.pannes where dernier > now() - interval '7 days' order by dernier desc limit 20) z), '[]')));
  elsif op = 'membres' then   -- tous ses membres, tous groupes confondus, du plus récent au plus ancien ; sans lui ni ses profils d'essai
    return jsonb_build_object('membres', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'nom', z.nom, 't', z.teinte, 'p', z.photo_v, 'equipe', z.equipe, 'a', z.assistant, 'q', z.arrive, 'vu', z.vu, 's', case when z.silence > now() then z.silence end,
          'n', d.n, 'j', d.j, 'par', case when p.coach then '' else p.nom end) || case when z.assistant then hmg.badges(z.id) else '{}' end order by z.arrive desc, z.id)   -- « par » vide : invité par le responsable
        from hmg.membres z join hmg.equipes y on y.id = z.equipe left join hmg.membres p on p.id = z.parrain
          left join lateral (select count(*) n, max(jour) j from hmg.seances where membre = z.id) d on true
        where y.groupe = gr and not z.coach and z.essai is null), '[]'),
      'essais', (select count(*) from hmg.membres z join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.essai is not null));
  elsif op = 'carnets' then   -- ceux des assistants, tels qu'ils sont aujourd'hui : les nouveaux et les changés d'abord
    v := coalesce((select jsonb_agg(jsonb_build_object('m', z.id, 'nom', z.nom, 't', z.teinte, 'objectif', y.objectif, 'data', k.data, 'version', k.version, 'q', k.maj, 'neuf', k.version > k.vu,
        'propose', k.propose is not null, 'pareil', k.propose_version is not distinct from k.version,
        'suivis', (select count(*) from hmg.membres where suit = z.id and id <> z.id)) order by k.version > k.vu desc, k.maj desc)
      from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.assistant), '[]');
    update hmg.carnets k set vu = (z->>'version')::int from jsonb_array_elements(v) z where k.membre = (z->>'m')::uuid and k.vu < (z->>'version')::int;
    return jsonb_build_object('carnets', v);
  elsif op = 'carnet_proposer' then   -- le montrer à tous les membres, dans la version lue ; ou ne plus le montrer
    select z.* into x from hmg.carnets k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe
      where z.id::text = a->>'membre' and y.groupe = gr and z.assistant for update of k;
    if not found then return '{"err":"inconnu"}'; end if;
    select objectif into c from hmg.equipes where id = x.equipe;
    if a ? 'retirer' then
      update hmg.carnets set propose = null, propose_version = null, propose_le = null, objectif = null where membre = x.id;
      update hmg.membres set suit = null where suit = x.id and id <> x.id;
      return hmg.etat(m);
    end if;
    select propose is null, data->>'titre' into bon, txt from hmg.carnets where membre = x.id and version::text = a->>'version';
    if not found then return '{"err":"change"}'; end if;
    update hmg.carnets set propose = data, propose_version = version, propose_le = coalesce(propose_le, now()), objectif = c where membre = x.id;
    if bon then   -- la première fois, tous les groupes l'apprennent dans leur chat
      insert into hmg.messages (equipe, auteur, genre, titre, texte)
        select y.id, z.id, 'arrivee', 'programme', x.nom || case when txt = '' then '' else ' : ' || txt end from hmg.equipes y join hmg.membres z on z.equipe = y.id and z.coach where y.groupe = gr;
    end if;
    return hmg.etat(m);
  elsif op = 'preuve_voir' then
    return coalesce((select jsonb_build_object('src', k.preuve) from hmg.candidatures k join hmg.membres z on z.id = k.membre join hmg.equipes y on y.id = z.equipe
      where k.id::text = a->>'id' and y.groupe = gr and k.preuve is not null), '{"err":"inconnu"}');
  elsif op = 'decider' then
    if coalesce(a->>'choix', '') not in ('accepter', 'refuser', 'preuve') then return '{"err":"invalide"}'; end if;
    txt := btrim(left(coalesce(a->>'mot', ''), 400));
    if a->>'choix' = 'preuve' and txt = '' then return '{"err":"vide"}'; end if;
    update hmg.candidatures k set etat = case a->>'choix' when 'accepter' then 'acceptee' when 'refuser' then 'refusee' else 'preuve' end,
        demande = nullif(txt, ''), preuve = null, reponse = null
      from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id = k.membre and y.groupe = gr and k.id::text = a->>'id' and k.etat in ('attente', 'preuve') returning k.membre into u;
    if not found then return '{"err":"inconnu"}'; end if;
    if a->>'choix' = 'accepter' then
      update hmg.membres set assistant = true where id = u returning * into x;
      perform hmg.fonder(u);
      insert into hmg.messages (equipe, auteur, genre, titre) values (x.equipe, x.id, 'arrivee', 'assistant');
    end if;
    return hmg.etat(m);
  elsif op = 'assistant_retirer' then
    update hmg.membres z set assistant = false from hmg.equipes y where y.id = z.equipe and y.groupe = gr and z.id::text = a->>'membre' and z.assistant returning z.id into u;
    if not found then return '{"err":"inconnu"}'; end if;
    update hmg.carnets set pour = null where pour = u and etat = 'attente';   -- ceux qui attendaient son avis en choisissent un autre
    update hmg.candidatures set etat = 'refusee', demande = null where membre = u;
    return hmg.etat(m);
  elsif op = 'classer' then
    update hmg.signalements set classe = now() where id::text = a->>'id' and groupe = gr and classe is null;
    return hmg.etat(m);
  elsif op = 'pannes_vider' then
    delete from hmg.pannes where dernier <= now();
    return hmg.etat(m);
  end if;
  return '{"err":"invalide"}';
end $$;

-- La seule porte ouverte au site.
-- ----------------------------------------------------------------------------------- les invitations
-- La seule façon d'entrer (demande de HMG du 29/12/2026) : un lien neuf à chaque fois, qui s'arrête quand un profil est créé avec, pas quand on l'ouvre.
-- « cle » est l'empreinte d'un secret du téléphone : si la réponse se perd en route, la même personne peut recommencer sans rester dehors.
create table if not exists hmg.invitations (
  code text primary key, de uuid not null references hmg.membres on delete cascade, faite timestamptz not null default now(),
  prise timestamptz, par uuid references hmg.membres on delete set null, cle bytea, annulee timestamptz);
create index if not exists invitations_de on hmg.invitations (de, faite);
create index if not exists invitations_par on hmg.invitations (par);
alter table hmg.invitations enable row level security;
revoke all on hmg.invitations from public, anon, authenticated;
-- le lien public du responsable (demande de HMG du 31/12/2026), pour une bio ou une story : hmgfitness.fr/rejoindre, toujours la même adresse, qu'il ouvre ou ferme.
-- « entree », dans hmg.reglages, garde ses groupes tant que c'est ouvert, vide sinon. Chaque entrée laisse une ligne ici, déjà prise : c'est elle qui permet de recommencer si la réponse se perd.
alter table hmg.invitations add column if not exists publique boolean not null default false;
-- les liens d'avant, déjà envoyés, marchent encore une fois. Une seule reprise : la table est vide à ce moment-là
insert into hmg.invitations (code, de) select lien, id from hmg.membres where not exists (select 1 from hmg.invitations) on conflict do nothing;

create or replace function hmg.entrer(op text, t text, a jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m hmg.membres; x hmg.membres; e hmg.equipes; i hmg.invitations; c text; k bytea; n int; b bigint; txt text; publique boolean;
begin
  a := coalesce(a, '{}');
  if jsonb_typeof(a) <> 'object' or octet_length(a::text) > 10000 then return '{"err":"invalide"}'; end if;

  if op in ('inviter', 'lien_neuf') then
    if t is null or t !~ '^[a-f0-9]{64}$' then return '{"err":"compte"}'; end if;
    select y.* into m from hmg.appareils p join hmg.membres y on y.id = p.membre where p.empreinte = hmg.empreinte(t);
    if not found then return '{"err":"compte"}'; end if;
    if op = 'lien_neuf' then   -- annuler ses invitations que personne n'a encore prises. Le responsable a une ligne par groupe
      update hmg.invitations set annulee = now() where prise is null and annulee is null and (de = m.id or m.coach and de in
        (select z.id from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach and y.groupe = (select groupe from hmg.equipes where id = m.equipe)));
      return hmg.etat(m);
    end if;
    if a ? 'public' then   -- le lien public : le lire, l'ouvrir ou le fermer. Le responsable seul
      if not m.coach then return '{"err":"interdit"}'; end if;
      select groupe::text into txt from hmg.equipes where id = m.equipe;
      if a->>'public' in ('ouvrir', 'fermer') then
        insert into hmg.reglages values ('entree', case a->>'public' when 'ouvrir' then txt else '' end) on conflict (cle) do update set valeur = excluded.valeur;
      end if;
      return jsonb_build_object('ouvert', exists (select 1 from hmg.reglages where cle = 'entree' and valeur = txt),
        'entres', (select count(*) from hmg.invitations v join hmg.membres z on z.id = v.par join hmg.equipes y on y.id = z.equipe where v.publique and y.groupe::text = txt));
    end if;
    -- une invitation neuve ; les précédentes marchent toujours si personne ne s'en est servi
    if (select count(*) from hmg.invitations where de = m.id and faite > now() - interval '1 day') >= 60 then return '{"err":"plafond"}'; end if;
    c := hmg.hasard(10); insert into hmg.invitations (code, de) values (c, m.id);
    return jsonb_build_object('lien', c);
  end if;

  -- ---- sans compte
  c := hmg.code_net(a->>'invite'); txt := hmg.propre(a->>'nom', 20); publique := c = hmg.code_net('rejoindre');   -- neuf signes : jamais un code tiré au hasard, qui en a dix
  if a->>'cle' ~ '^[a-f0-9]{64}$' then k := hmg.empreinte(a->>'cle'); end if;
  if op = 'rejoindre' then
    if txt = '' then return '{"err":"nom"}'; end if;
    if a->'seize' is distinct from 'true'::jsonb then return '{"err":"age"}'; end if;   -- 16 ans ou plus, déclaré par la personne
    if not publique then perform 1 from hmg.invitations where code = c for update;   -- deux personnes en même temps : la deuxième attend, puis trouve l'invitation prise
    elsif k is not null then perform pg_advisory_xact_lock(hashtext(encode(k, 'hex'))); end if;   -- le même téléphone deux fois de suite : un seul compte
  end if;
  if publique then   -- l'entrée d'avant de ce téléphone, si sa réponse s'est perdue ; sinon le responsable, si c'est ouvert
    select v.* into i from hmg.invitations v where v.publique and v.cle = k and v.par is not null and v.prise > now() - interval '1 day' order by v.prise desc limit 1;
    if not found then
      select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach and y.groupe::text = (select valeur from hmg.reglages where cle = 'entree')
        order by y.id::text is not distinct from a->>'equipe' desc, y.cree limit 1;
      if not found then return '{"err":"ferme"}'; end if;
      i.de := x.id;
    end if;
  else
    select * into i from hmg.invitations where code = c and annulee is null;
    if not found then return '{"err":"inconnu"}'; end if;
  end if;
  if i.prise is not null then
    if i.par is null or i.cle is null or i.cle is distinct from k or i.prise < now() - interval '1 day' then return '{"err":"servie"}'; end if;
    if op = 'rejoindre' then   -- la réponse d'avant s'est perdue en route : le même téléphone retrouve le compte qu'il vient de créer
      c := hmg.hasard(12); update hmg.membres set code = hmg.empreinte(c) where id = i.par returning * into m;
      return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'code', c, 'etat', hmg.etat(m));
    end if;
  end if;
  select * into x from hmg.membres where id = i.de;
  if op = 'voir' then   -- à qui est ce lien, et quels groupes il ouvre
    return jsonb_build_object('parrain', x.nom, 'coach', x.coach, 'assistant', x.assistant, 'equipe', x.equipe,
      'equipes', hmg.soeurs((select groupe from hmg.equipes where id = x.equipe)));
  elsif op is distinct from 'rejoindre' then return '{"err":"invalide"}'; end if;
  -- le groupe choisi, sinon celui de la personne qui invite
  select y.* into e from hmg.equipes y where y.id::text = coalesce(nullif(a->>'equipe', ''), x.equipe::text)
    and y.groupe = (select groupe from hmg.equipes where id = x.equipe) for update;
  if not found then return '{"err":"inconnu"}'; end if;
  select count(*) into n from hmg.membres where equipe = e.id;
  if n >= 60 then return '{"err":"complet"}'; end if;
  if exists (select 1 from hmg.membres where equipe = e.id and lower(nom) = lower(txt)) then return '{"err":"pris"}'; end if;
  if not hmg.plafond('arrivees', 500) then return '{"err":"plafond"}'; end if;
  c := hmg.hasard(12);
  insert into hmg.membres (equipe, nom, teinte, code, parrain) values (e.id, txt, n % 8, hmg.empreinte(c), x.id) returning * into m;
  if publique then insert into hmg.invitations (code, de, prise, par, cle, publique) values (hmg.hasard(10), x.id, now(), m.id, k, true);
  else update hmg.invitations set prise = now(), par = m.id, cle = k where code = i.code; end if;
  insert into hmg.messages (equipe, auteur, genre) values (e.id, m.id, 'arrivee') returning id into b;
  insert into hmg.lus values (m.id, e.id, b);
  return jsonb_build_object('jeton', hmg.ouvrir(m.id), 'code', c, 'etat', hmg.etat(m));
end $$;

-- Choisir son mentor (demande de HMG du 30/12/2026). Une question part à tous les mentors, ou à un seul : alors lui et le responsable la lisent, jamais les autres mentors.
-- Jamais en tête à tête : le responsable lit tout, et l'IA aussi. Cette fonction passe avant hmg.agir pour tout ce qui touche un fil d'aide.
create or replace function hmg.message_pour() returns trigger language plpgsql set search_path to '' as $$
declare c uuid;
begin
  if new.titre is not distinct from 'carnet' then return new; end if;
  if new.auteur = new.prive then new.pour := nullif(current_setting('hmg.pour', true), '')::uuid; return new; end if;
  -- la réponse du mentor choisi, ou du responsable, reste entre les mêmes personnes que la question
  select pour into c from hmg.messages where prive = new.prive and auteur = new.prive order by id desc limit 1;
  if c = new.auteur or exists (select 1 from hmg.membres where id = new.auteur and coach) then new.pour := c; end if;
  return new;
end $$;
create or replace trigger message_pour before insert on hmg.messages for each row when (new.prive is not null) execute function hmg.message_pour();
create or replace function hmg.aide(op text, t text, a jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m hmg.membres; x hmg.membres; gr uuid; r jsonb; c uuid;
begin
  a := coalesce(a, '{}');
  if jsonb_typeof(a) <> 'object' then return '{"err":"invalide"}'; end if;
  select y.* into m from hmg.appareils p join hmg.membres y on y.id = p.membre where p.empreinte = hmg.empreinte(t);
  if not found then return hmg.agir(op, t, a); end if;   -- il dit pourquoi
  select groupe into gr from hmg.equipes where id = m.equipe;

  if op in ('bravo', 'image', 'signaler') then   -- un message posé à un autre mentor n'existe pas pour celui-ci
    if a->>'id' ~ '^\d{1,15}$' and exists (select 1 from hmg.messages where id = (a->>'id')::bigint and pour is not null and pour <> m.id and prive <> m.id and not m.coach) then return '{"err":"inconnu"}'; end if;

  elsif op = 'ecrire' and coalesce(a->>'pour', '') <> '' then
    if a->>'fil' is distinct from m.id::text then return '{"err":"invalide"}'; end if;
    select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id::text = a->>'pour' and y.groupe = gr and z.id <> m.id and (z.assistant or z.coach);
    if not found then return '{"err":"mentor"}'; end if;   -- il n'aide plus : la question ne part pas, la personne choisit à nouveau
    perform set_config('hmg.pour', x.id::text, true); r := hmg.agir(op, t, a); perform set_config('hmg.pour', '', true); return r;

  elsif op = 'aide_ouvrir' then   -- le mentor choisi ne répond pas : la personne montre sa question à tous
    update hmg.messages set pour = null where prive = m.id and auteur = m.id and pour is not null
      and id > coalesce((select max(id) from hmg.messages where prive = m.id and auteur <> m.id), 0) returning pour into c;
    if found then
      for c in select z.id from hmg.membres z join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.id <> m.id and (z.coach or z.assistant) loop perform hmg.avertir(c, 'question', m.nom, true); end loop;
      perform hmg.envoyer_avis();
    end if;
    return '{"ok":true}';

  elsif op = 'fil' and coalesce(a->>'fil', '') <> '' then
    r := hmg.agir(op, t, a); if r ? 'err' then return r; end if;
    -- chaque message dit à qui il est posé, et ceux posés à un autre mentor s'en vont, avec le prénom de qui y a répondu
    r := r || jsonb_build_object('messages', coalesce((select jsonb_agg(v || case when z.pour is null then '{}' else jsonb_build_object('p', z.pour) end order by z.id)
      from jsonb_array_elements(r->'messages') v join hmg.messages z on z.id = (v->>'id')::bigint where m.coach or z.pour is null or m.id in (z.pour, z.prive)), '[]'));
    return r || jsonb_build_object('gens', (select jsonb_object_agg(k, v) from jsonb_each(r->'gens') g(k, v) where k = a->>'fil' or exists (select 1 from jsonb_array_elements(r->'messages') w where w->>'m' = k)),
      'choisis', coalesce((select jsonb_object_agg(z.id, z.nom) from hmg.membres z where z.id::text in (select w->>'p' from jsonb_array_elements(r->'messages') w)), '{}'));
  end if;
  return hmg.agir(op, t, a);
end $$;

-- Le parcours de chacun : ses mesures, et les photos Avant et Après (demandes de HMG du 30/12/2026 : le responsable montre les siennes aussi). Cette fonction passe avant hmg.agir.
-- Le responsable a une ligne par groupe : ses photos suivent celle qu'il ouvre, et chaque groupe les voit. Il les accepterait lui-même : elles sont donc acceptées tout de suite.
create or replace function hmg.parcours(op text, t text, a jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m hmg.membres; x hmg.membres; gr uuid; j text; txt text; mes jsonb; q text; v numeric; u uuid;
begin
  a := coalesce(a, '{}');
  if jsonb_typeof(a) <> 'object' or octet_length(a::text) > 1000000 then return '{"err":"invalide"}'; end if;
  select y.* into m from hmg.appareils p join hmg.membres y on y.id = p.membre where p.empreinte = hmg.empreinte(t);
  if not found then return hmg.agir(op, t, a); end if;   -- il dit pourquoi
  select groupe into gr from hmg.equipes where id = m.equipe;

  if op = 'evolution' then
    select z.* into x from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id::text = a->>'membre' and y.groupe = gr and z.coach;
    if not found then return hmg.agir(op, t, a); end if;
    return jsonb_build_object('nom', x.nom, 'coach', true, 'badges', '{}'::jsonb, 'photos', coalesce((
      select jsonb_agg(jsonb_build_object('mois', p.mois, 'phrase', p.phrase, 'src', p.src) order by p.mois, p.cree, p.id)
        from hmg.evolutions p where p.membre in (select hmg.lignes(x.id)) and p.acceptee and p.place is not null having count(*) = 2), '[]'));
  end if;

  -- Ses mesures, pour ses courbes. Le responsable a une ligne par groupe : elles y sont toutes pareilles.
  if op in ('progres', 'mesure', 'mesures_effacer', 'donnees') then
    if op in ('mesure', 'mesures_effacer') then perform 1 from hmg.membres where id in (select hmg.lignes(m.id)) order by id for update; end if;
    mes := coalesce((select z.mesures from hmg.membres z where z.id in (select hmg.lignes(m.id)) and z.mesures <> '{}' limit 1), '{}');
    if op = 'mesures_effacer' then mes := '{}';
    elsif op = 'mesure' then
      q := a->>'quoi'; j := a->>'jour';
      if coalesce(q, '') not in ('poids', 'taille', 'hanches', 'poitrine', 'bras', 'cuisse', 'grandeur', 'epaules', 'avantbras', 'mollet', 'cou', 'entrejambe') then return '{"err":"invalide"}'; end if;
      if j is null or j !~ '^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' or not pg_input_is_valid(j, 'date') or j::date > hmg.aujourdhui() then return '{"err":"date"}'; end if;
      if a->'valeur' = 'null'::jsonb then mes := mes #- array[q, j];
      else
        -- des chiffres sur le corps : il dit oui une fois, avant le premier
        if not mes ? 'accord' then if a->'accord' is distinct from 'true'::jsonb then return '{"err":"accord"}'; end if; mes := jsonb_build_object('accord', hmg.aujourdhui()); end if;
        if jsonb_typeof(a->'valeur') is distinct from 'number' then return '{"err":"mesure"}'; end if;
        v := round((a->>'valeur')::numeric, 1);
        if not (case q when 'poids' then v between 25 and 300 when 'taille' then v between 40 and 200 when 'hanches' then v between 50 and 200 when 'poitrine' then v between 50 and 200 when 'bras' then v between 15 and 80 when 'cuisse' then v between 25 and 120 when 'epaules' then v between 60 and 220 when 'avantbras' then v between 12 and 60 when 'mollet' then v between 18 and 80 when 'cou' then v between 20 and 70 when 'entrejambe' then v between 50 and 130 else v between 100 and 230 end) then return '{"err":"mesure"}'; end if;
        if (select count(*) from jsonb_object_keys(coalesce(mes->q, '{}'))) >= 500 and not coalesce(mes->q, '{}') ? j or not hmg.plafond('mesures', 5000) then return '{"err":"plafond"}'; end if;
        mes := jsonb_set(mes, array[q], coalesce(mes->q, '{}') || jsonb_build_object(j, v));
      end if;
    end if;
    if op in ('mesure', 'mesures_effacer') then update hmg.membres set mesures = mes where id in (select hmg.lignes(m.id)); end if;
    if op <> 'donnees' then return case when op = 'progres' then hmg.agir(op, t, a) else '{}'::jsonb end || jsonb_build_object('mesures', mes)
      -- le responsable s'entraîne avec le groupe qu'il a ouvert : ses progrès réunissent les trois (g : le nom de l'autre groupe)
      || case when op = 'progres' and m.coach then jsonb_build_object('seances', coalesce((select jsonb_agg(jsonb_build_object('semaine', s.semaine, 'seance', s.seance, 'titre', s.titre, 'jour', s.jour, 'ressenti', s.ressenti, 'data', s.data)
          || case when s.membre = m.id then '{}' else jsonb_build_object('g', s.groupe) end order by s.jour, s.fait)
        from (select z.*, y.nom groupe from hmg.seances z join hmg.membres w on w.id = z.membre join hmg.equipes y on y.id = w.equipe
          where z.membre in (select hmg.lignes(m.id)) order by z.jour desc, z.fait desc limit 200) s), '[]')) else '{}' end; end if;
  end if;

  if m.coach then
    perform 1 from hmg.equipes where groupe = gr order by id for update;   -- deux téléphones, deux groupes : l'un après l'autre
    if op = 'partir' then   -- il supprime ce groupe, pas ses photos ni son carnet
      select l into u from hmg.lignes(m.id) l where l <> m.id limit 1;
      if u is not null and exists (select 1 from hmg.carnets where membre = m.id) then
        update hmg.membres set suit = u where id = u and m.suit = m.id;
        update hmg.carnets set membre = u where membre = m.id;
      end if;
      update hmg.evolutions set membre = (select l from hmg.lignes(m.id) l where l <> m.id limit 1) where membre = m.id and exists (select 1 from hmg.lignes(m.id) l where l <> m.id);
    else
      update hmg.evolutions set membre = m.id where membre <> m.id and membre in (select hmg.lignes(m.id));
      update hmg.envois_evolution set membre = m.id where membre <> m.id and membre in (select hmg.lignes(m.id));
    end if;
  end if;
  if op = 'donnees' then return hmg.agir(op, t, a) || jsonb_build_object('mesures', mes) || case when m.cadeau is null then '{}' else jsonb_build_object('cadeau', m.cadeau) end; end if;
  if op <> 'evolution_ajouter' then return hmg.agir(op, t, a); end if;

  -- Deux téléphones ne peuvent pas remplir la même place en même temps.
  select z.* into x from hmg.membres z where z.id = m.id and (z.assistant or z.coach) for update;
  if not found then return '{"err":"interdit"}'; end if;
  if coalesce(a->>'place', '') not in ('avant', 'apres') then return '{"err":"invalide"}'; end if;
  if a->'atteste' is distinct from 'true'::jsonb then return '{"err":"attestation"}'; end if;
  j := a->>'mois';
  if j is null or j !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' or left(j, 4) = '0000' or j > to_char(hmg.aujourdhui(), 'YYYY-MM') then return '{"err":"date"}'; end if;
  if a ? 'phrase' and (jsonb_typeof(a->'phrase') <> 'string' or length(a->>'phrase') > 80) then return '{"err":"phrase"}'; end if;
  txt := hmg.propre(a->>'phrase', 80);
  if hmg.regles(txt, true) is not null or lower(txt) ~ '\m(poids|kilos?|tour de taille|classement|note|promis|garanti(e|s|es)?)\M|[0-9] *(kg|cm|/10)' then return '{"err":"phrase"}'; end if;
  -- Avant est plus ancienne qu'Après. On compare à la dernière photo envoyée pour l'autre place.
  if exists (select 1 from (select p.mois from hmg.evolutions p where p.membre = m.id and p.place <> a->>'place' order by p.acceptee limit 1) q
    where case when a->>'place' = 'avant' then j >= q.mois else j <= q.mois end) then return '{"err":"ordre"}'; end if;
  if not hmg.jpeg_evolution(a->>'src') then return '{"err":"photo"}'; end if;
  -- 20 envois en 24 heures, photos enlevées comprises : chacun essaie plusieurs photos avant de trouver les deux bonnes.
  if (select count(*) from hmg.envois_evolution where membre = m.id and cree > now() - interval '1 day') >= 20 or not hmg.plafond('evolutions', 300) then return '{"err":"photos"}'; end if;
  insert into hmg.envois_evolution (membre) values (m.id);
  -- Un nouvel envoi remplace celui qui attend, avec un autre numéro : le responsable n'accepte jamais une photo qu'il n'a pas vue.
  -- La photo déjà acceptée reste visible jusqu'à la réponse. Celles du responsable prennent leur place tout de suite.
  insert into hmg.evolutions (membre, place, mois, phrase, src, atteste, acceptee) values (m.id, a->>'place', j, txt, a->>'src', true, m.coach)
    on conflict (membre, place, acceptee) where place is not null do update set id = excluded.id, mois = excluded.mois, phrase = excluded.phrase, src = excluded.src, cree = excluded.cree;
  return hmg.etat(x);
end $$;

-- --------------------------------------------------------------------------------------- où les nouveaux s'arrêtent (demande de HMG du 01/01/2027)
-- Deux choses séparées. Pour tout le monde : combien de téléphones atteignent chaque étape, et sur quel écran on sort (« x_ »), un nombre par jour, sans rien qui relie ce nombre à quelqu'un.
-- Avec un compte : les écrans ouverts et les boutons touchés, avec le prénom, seulement après un oui (règle de la CNIL : au-delà d'un comptage anonyme, il faut l'accord).
-- Que des noms d'écrans et de boutons : ni mesure, ni message, ni photo, ni ce qui est écrit. « parcours » : vrai, faux, ou vide tant que la personne n'a pas répondu.
create table if not exists hmg.etapes (jour date not null, etape text not null, n int not null, primary key (jour, etape));
alter table hmg.membres add column if not exists parcours boolean;
create table if not exists hmg.visites (
  id bigint generated always as identity primary key, membre uuid not null references hmg.membres on delete cascade, cle text not null,
  debut timestamptz not null, fin timestamptz not null, pas jsonb not null default '[]', unique (membre, cle));   -- pas : [[secondes depuis le début, sorte, nom], …]
create index if not exists visites_debut on hmg.visites (debut);
alter table hmg.etapes enable row level security;
alter table hmg.visites enable row level security;
revoke all on hmg.etapes, hmg.visites from public, anon, authenticated;
-- Les noms qu'on accepte de compter, et rien d'autre. Seuls, ou par morceaux : x_ on sort, t_ secondes passées, v_ d'une page à l'autre, a_ bouton touché, f_ feuille ouverte, s_ secondes sur une question, p_ sorte de téléphone, c_ arrivé à cette mesure de son corps en 3D (jamais le chiffre).
create or replace function hmg.nom_compte(k text) returns boolean language plpgsql immutable set search_path to '' as $$
declare p text[] := string_to_array(k, '_'); l int := cardinality(p);
  entree text[] := array['arrive', 'invite', 'cible', 'modele', 'niveau', 'jours', 'nom', 'pret', 'repeter', 'groupes', 'rejoint'];
  dedans text[] := array['accueil', 'seanceVue', 'commence', 'serie', 'finie', 'finie2', 'finie3'];
  ecrans text[] := array['accueil', 'seances', 'seance', 'joue', 'envoyee', 'chat', 'aide', 'progres', 'mentors', 'programmeDe', 'carnet', 'carnetDe', 'choisirExos', 'choisirAssistant', 'candidater', 'mesEvolutions', 'ecran', 'modes'];
  mesures text[] := array['grandeur', 'poids', 'epaules', 'poitrine', 'bras', 'taille', 'hanches', 'cuisse', 'entrejambe', 'mollet', 'avantbras', 'cou'];
  feuilles text[] := array['profil', 'inviter', 'jours', 'niveau', 'changer', 'changerVoir', 'fiche', 'poids', 'options', 'quitter', 'remplacerCours', 'story', 'prevenir', 'badges', 'fonds', 'pourquoi', 'demander', 'reponse', 'evolution', 'photoAide', 'copier', 'seanceNeuve', 'equipe'];
  appuis text[] := array['commencer', 'lancer', 'reprendre', 'serie', 'sauter', 'reculer', 'finRepos', 'plusRepos', 'pause', 'chrono', 'stopChrono', 'remplacerExo', 'quitterSeance', 'finirIci', 'abandonner', 'ressenti', 'envoyerSeance', 'partagerStory', 'copierStory', 'poidsOui', 'envoyerLien', 'copierLien', 'copierMsg', 'poserQuestion', 'lireReponse', 'rapide', 'bravoFerme', 'suivre', 'quitterEcran', 'installer', 'prevenirOui', 'prevenirPlus', 'envoyerCandidature', 'changerOui', 'toutMontrer', 'copierCode', 'theme', 'discret', 'fermerCompte', 'partir', 'revoirGuide', 'ecrire', 'visitePassee', 'visiteFinie'];
begin
  return coalesce(case when l = 1 then k = any(entree || dedans || array['souci', 'deja', 'revient', 'semaine', 'corps', 'corpsDebut', 'corpsFini'])
    when l = 2 then case p[1] when 'c' then p[2] = any(mesures) when 'x' then p[2] = any(ecrans) when 't' then p[2] = any(ecrans) when 's' then p[2] = any(entree) when 'p' then p[2] = any(array['iphone', 'android', 'ordi', 'dansAppli']) end
    when l = 3 then case p[1] when 'v' then p[2] = any(ecrans || array['ouvre']) and p[3] = any(ecrans) when 'a' then p[2] = any(ecrans) and p[3] = any(appuis) when 'f' then p[2] = any(ecrans) and p[3] = any(feuilles) end end, false);
end $$;
create or replace function hmg.tracer(op text, t text, a jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m hmg.membres; v hmg.visites; gr uuid; n int; neufs jsonb; depart timestamptz;
begin
  a := coalesce(a, '{}'); if jsonb_typeof(a) <> 'object' or octet_length(a::text) > 12000 then return '{"err":"invalide"}'; end if;
  if op = 'etape' then   -- le jeton n'arrive pas ici, et ne serait pas lu : +1 pour chaque étape de la liste, rien d'autre
    -- e : les étapes atteintes, une fois par téléphone ; o : arrivé par le lien public ou par une invitation ; c : le reste, avec combien de fois, ou combien de secondes
    if jsonb_typeof(coalesce(a->'e', '[]')) <> 'array' or jsonb_typeof(coalesce(a->'c', '{}')) <> 'object' or not hmg.plafond('etapes', 20000) then return '{"err":"invalide"}'; end if;
    insert into hmg.etapes as x select hmg.aujourdhui(), q.k, sum(q.n) from (
        select e k, 1 n from (select distinct e from jsonb_array_elements_text(coalesce(a->'e', '[]')) e) y where hmg.nom_compte(e)
        union all select 'o_' || (a->>'o') || '_' || e, 1 from (select distinct e from jsonb_array_elements_text(coalesce(a->'e', '[]')) e) y where hmg.nom_compte(e) and e !~ '_' and a->>'o' in ('public', 'ami')
        union all select z.key, least(z.value::int, 600) from (select * from jsonb_each_text(coalesce(a->'c', '{}')) where value ~ '^[1-9][0-9]{0,4}$' limit 80) z where z.key ~ '_' and hmg.nom_compte(z.key)) q
      group by q.k order by q.k on conflict (jour, etape) do update set n = x.n + excluded.n;
    return '{"ok":true}';
  end if;
  select y.* into m from hmg.appareils p join hmg.membres y on y.id = p.membre where p.empreinte = hmg.empreinte(t);
  if op = 'parcours_export' then   -- s'ajoute à « Télécharger mes données »
    return case when m.parcours is null then '{}' else jsonb_build_object('parcours', jsonb_build_object('accord', m.parcours, 'visites',
      coalesce((select jsonb_agg(jsonb_build_object('debut', z.debut, 'fin', z.fin, 'pas', z.pas) order by z.debut) from hmg.visites z where z.membre = m.id), '[]'))) end;
  end if;
  if m.id is null then return '{"err":"compte"}'; end if;

  if op = 'parcours_voir' then   -- le responsable seul
    if not m.coach then return '{"err":"interdit"}'; end if;
    select groupe into gr from hmg.equipes where id = m.equipe;
    if a ? 'membre' then
      return jsonb_build_object('visites', coalesce((select jsonb_agg(jsonb_build_object('q', q.debut, 'f', q.fin, 'pas', q.pas) order by q.debut desc) from (select w.* from hmg.visites w join hmg.membres z on z.id = w.membre
        join hmg.equipes y on y.id = z.equipe where z.id::text = a->>'membre' and y.groupe = gr and z.parcours order by w.debut desc limit 30) q), '[]'));
    end if;
    return jsonb_build_object('sommes', coalesce((select jsonb_agg(jsonb_build_array(q.etape, q.j1, q.j7, q.j30, q.tout)) from (   -- par étape : aujourd'hui, 7 jours, 30 jours, tout
        select e.etape, coalesce(sum(e.n) filter (where e.jour = hmg.aujourdhui()), 0) j1, coalesce(sum(e.n) filter (where e.jour > hmg.aujourdhui() - 7), 0) j7, coalesce(sum(e.n) filter (where e.jour > hmg.aujourdhui() - 30), 0) j30, sum(e.n) tout from hmg.etapes e group by e.etape) q), '[]'),
      'membres', coalesce((select jsonb_agg(jsonb_build_object('id', z.id, 'nom', z.nom, 't', z.teinte, 'p', z.photo_v, 'a', z.assistant, 'equipe', z.equipe, 'q', z.arrive, 'vu', z.vu, 'oui', z.parcours,
          'n', (select count(*) from hmg.seances s where s.membre = z.id), 'v', d.v, 'fin', d.fin, 'ou', d.ou) order by z.arrive desc, z.id)
        from hmg.membres z join hmg.equipes y on y.id = z.equipe left join lateral (
          select (select count(*) from hmg.visites w where w.membre = z.id) v, w.fin,
            (select jsonb_build_array(x.p->>1, x.p->>2) from jsonb_array_elements(w.pas) with ordinality x(p, o) where x.p->>1 in ('e', 'f') order by x.o desc limit 1) ou
          from hmg.visites w where w.membre = z.id order by w.debut desc limit 1) d on true
        where y.groupe = gr and not z.coach and z.essai is null), '[]'));
  end if;

  if m.coach or m.essai is not null then return '{"err":"interdit"}'; end if;
  if op = 'parcours_accord' then   -- lire sa réponse, ou la donner. Non : tout ce qui était noté s'efface
    if a ? 'oui' then
      if jsonb_typeof(a->'oui') <> 'boolean' then return '{"err":"invalide"}'; end if;
      update hmg.membres set parcours = (a->>'oui')::boolean where id = m.id returning * into m;
      if not m.parcours then delete from hmg.visites where membre = m.id; end if;
    end if;
    return jsonb_build_object('oui', m.parcours);
  elsif op = 'parcours_pas' then
    -- le même morceau peut arriver deux fois : « n » dit où il commence, et on ne garde que la suite
    if coalesce(a->>'cle' !~ '^[a-f0-9]{16}$' or a->>'n' !~ '^[0-9]{1,3}$' or a->>'t' !~ '^[0-9]{1,6}$' or jsonb_typeof(a->'pas') <> 'array' or jsonb_array_length(a->'pas') not between 1 and 100, true)
      or exists (select 1 from jsonb_array_elements(a->'pas') x where not coalesce(x->>0 ~ '^[0-9]{1,6}$' and x->>1 ~ '^[efaqr]$' and x->>2 ~ '^[A-Za-z0-9]{0,24}$' and x->3 is null, false)) then return '{"err":"invalide"}'; end if;
    select z.* into m from hmg.membres z where z.id = m.id for update;   -- deux envois en même temps, ou un « non » au même moment : l'un après l'autre
    if m.parcours is null then update hmg.membres set parcours = true where id = m.id;   -- sa réponse s'était perdue : un téléphone n'envoie rien sans un oui
    elsif not m.parcours then return '{"oui":false}'; end if;
    select * into v from hmg.visites where membre = m.id and cle = a->>'cle';
    if not found then
      if (select count(*) from hmg.visites where membre = m.id and debut > now() - interval '1 day') >= 40 then return '{"err":"plafond"}'; end if;
      depart := now() - make_interval(secs => least((a->>'t')::int, 86400)); v.pas := '[]';
    else depart := v.debut; end if;
    if not hmg.plafond('parcours', 30000) then return '{"err":"plafond"}'; end if;
    n := jsonb_array_length(v.pas); if (a->>'n')::int > n then return jsonb_build_object('n', n); end if;
    select coalesce(jsonb_agg(x.p order by x.o), '[]') into neufs from jsonb_array_elements(a->'pas') with ordinality x(p, o) where (a->>'n')::int + x.o > n and (a->>'n')::int + x.o <= 600;
    if neufs <> '[]' then
      insert into hmg.visites as w (membre, cle, debut, fin, pas) values (m.id, a->>'cle', depart, depart + make_interval(secs => least((neufs->-1->>0)::int, 86400)), neufs)
        on conflict (membre, cle) do update set pas = w.pas || excluded.pas, fin = greatest(w.fin, excluded.fin);
    end if;
    return jsonb_build_object('n', n + jsonb_array_length(neufs));
  end if;
  return '{"err":"invalide"}';
end $$;

create or replace function public.hmg(op text, t text default null, a jsonb default '{}') returns jsonb
language sql volatile set search_path to '' as $$ select case when op in ('voir', 'rejoindre', 'inviter', 'lien_neuf') then hmg.entrer(op, t, a)
  when op in ('fil', 'ecrire', 'image', 'bravo', 'signaler', 'aide_ouvrir') then hmg.aide(op, t, a)
  when op = 'donnees' then hmg.parcours(op, t, a) || hmg.tracer('parcours_export', t, a)
  when op in ('evolution', 'mes_evolutions', 'evolution_ajouter', 'evolution_enlever', 'partir', 'progres', 'mesure', 'mesures_effacer') then hmg.parcours(op, t, a)
  when op in ('etape', 'parcours_accord', 'parcours_pas', 'parcours_voir') then hmg.tracer(op, t, a)
  when op in ('parrainages', 'cadeau') then hmg.parrainer(op, t, a) else hmg.agir(op, t, a) end $$;

-- ------------------------------------------------------------------------------- l'IA qui lit les messages
-- À chaque nouveau message, la base réveille la fonction « ia » (serveur/ia), qui prend les messages pas encore lus et rend des alertes et des propositions.
-- Elle reçoit les textes sans prénom ni identifiant de compte. Elle propose, un humain décide.
-- ce qui part vers Claude : ni numéro de téléphone, ni adresse e-mail
create or replace function hmg.masque(t text) returns text language sql immutable set search_path to '' as $$
  select regexp_replace(regexp_replace(t, '(\+33|0033|\m0)[ .-]?[1-9]([ .-]?[0-9]{2}){4}', '[numéro de téléphone]', 'g'), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[adresse e-mail]', 'g') $$;
-- les messages d'aujourd'hui que l'IA n'a pas lus : trois essais au plus. Ceux du responsable ne partent pas.
create or replace function hmg.a_lire() returns setof bigint language sql stable set search_path to '' as $$
  select g.id from hmg.messages g join hmg.membres x on x.id = g.auteur left join hmg.relectures r on r.message = g.id
    where g.genre in ('texte', 'seance') and g.texte <> '' and g.envoye > now() - interval '1 day' and not x.coach
    and (r.message is null or not r.fait and r.essais < 3 and r.pris < now() - interval '2 minutes') $$;
create or replace function hmg.veille(op text, a jsonb default '{}') returns jsonb language plpgsql security definer set search_path to '' as $$
declare ids bigint[]; z jsonb;
begin
  if op = 'prendre' then
    select array_agg(id) into ids from (select g.id from hmg.messages g where g.id in (select hmg.a_lire()) order by g.id limit 40 for update of g skip locked) q;
    if ids is null then return '{"messages":[]}'; end if;
    insert into hmg.relectures (message) select unnest(ids) on conflict (message) do update set essais = relectures.essais + 1, pris = now();
    return jsonb_build_object('messages', (select jsonb_agg(jsonb_build_object('id', g.id, 'lieu', case when g.prive is null then 'groupe' else 'aide' end,
        'role', case when x.coach then 'responsable' when x.assistant then 'assistant' else 'membre' end, 'texte', hmg.masque(g.texte), 'exo', g.exo,
        'question', g.prive is not null and g.auteur = g.prive and g.titre is distinct from 'carnet' and g.id > x.regle and not exists (select 1 from hmg.messages y where y.prive = g.prive and y.id > g.id and y.auteur <> g.auteur),
        'avant', coalesce((select jsonb_agg(jsonb_build_object('role', case when p.auteur = g.auteur then 'même personne' else 'autre personne' end, 'texte', hmg.masque(p.texte), 'exo', p.exo) order by p.id)
          from (select * from hmg.messages p where p.prive = g.prive and p.id < g.id and p.genre = 'texte' and (p.pour is null or p.pour = g.pour) order by p.id desc limit 6) p), '[]')) order by g.id)
      from hmg.messages g join hmg.membres x on x.id = g.auteur where g.id = any(ids)));
  elsif op = 'rendre' then
    for z in select * from jsonb_array_elements(coalesce(a->'alertes', '[]')) loop
      -- la règle automatique avait vu moins grave : on garde le plus grave, et l'alerte redevient à lire
      update hmg.signalements set gravite = least(3, (z->>'gravite')::int), motif = left(z->>'motif', 160), source = 'ia', classe = null
        where message = (z->>'id')::bigint and source in ('ia', 'regle') and gravite < least(3, (z->>'gravite')::int);
      insert into hmg.signalements (groupe, source, gravite, motif, extrait, nom, message, membre)
        select y.groupe, 'ia', least(3, greatest(1, (z->>'gravite')::int)), left(z->>'motif', 160), left(g.texte, 300), x.nom, g.id, x.id
        from hmg.messages g join hmg.membres x on x.id = g.auteur join hmg.equipes y on y.id = x.equipe
        where g.id = (z->>'id')::bigint and not x.coach and not exists (select 1 from hmg.signalements s where s.message = g.id and s.source in ('ia', 'regle'));
    end loop;
    for z in select * from jsonb_array_elements(coalesce(a->'reponses', '[]')) loop
      insert into hmg.suggestions (message, texte, exo) select g.id, left(z->>'texte', 700), case when z->>'exo' ~ '^[a-z0-9]{1,16}$' then z->>'exo' end
        from hmg.messages g where g.id = (z->>'id')::bigint and g.prive = g.auteur on conflict (message) do nothing;
    end loop;
    update hmg.relectures set fait = true where message in (select value::bigint from jsonb_array_elements_text(coalesce(a->'ids', '[]')));
    return '{"ok":true}';
  elsif op = 'panne' then   -- l'IA n'a pas répondu : l'essai ne compte pas, et le responsable voit la panne
    update hmg.relectures set essais = greatest(essais - 1, 0) where not fait and message in (select value::bigint from jsonb_array_elements_text(coalesce(a->'ids', '[]')));
    insert into hmg.pannes (quoi) values (left(coalesce(a->>'quoi', 'IA : erreur'), 160)) on conflict (quoi) do update set n = pannes.n + 1, dernier = now();
    return '{"ok":true}';
  end if;
  return '{"err":"invalide"}';
end $$;

-- La porte de la fonction « ia » : la clé secrète du projet et le mot de passe que la base vient de lui donner.
create or replace function public.hmg_ia(op text, mot text, a jsonb default '{}') returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from hmg.reglages where cle = 'ia_mot' and valeur = mot) then return '{"err":"interdit"}'; end if;
  if op = 'mot' then return '{"ok":true}'; end if;
  return hmg.veille(op, a);
end $$;

-- Réveille la fonction « ia » s'il y a quelque chose à lire. 500 réveils par jour au plus : la dépense est bornée.
-- Une panne ici n'empêche jamais un message de partir. Sans la ligne « ia_adresse », l'IA est éteinte.
create or replace function hmg.reveiller() returns void language plpgsql security definer set search_path to '' as $$
declare adresse text := (select valeur from hmg.reglages where cle = 'ia_adresse');
begin
  if adresse is null or not exists (select hmg.a_lire()) then return; end if;
  if not hmg.plafond('ia', 500) then
    insert into hmg.pannes (quoi) values ('IA : 500 appels aujourd’hui, elle reprend demain') on conflict (quoi) do update set n = pannes.n + 1, dernier = now(); return;
  end if;
  perform net.http_post(url := adresse, body := '{}'::jsonb, timeout_milliseconds := 20000,
    headers := jsonb_build_object('content-type', 'application/json', 'x-hmg-mot', (select valeur from hmg.reglages where cle = 'ia_mot')));
exception when others then raise warning 'hmg.reveiller : %', sqlerrm;
end $$;
create or replace function hmg.message_neuf() returns trigger language plpgsql security definer set search_path to '' as $$
begin perform hmg.reveiller(); return null; end $$;
create or replace trigger message_neuf after insert on hmg.messages for each row when (new.genre in ('texte', 'seance') and new.texte <> '') execute function hmg.message_neuf();
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then create extension if not exists pg_net with schema extensions; end if;
end $$;
insert into hmg.reglages values ('ia_mot', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;
-- pour allumer l'IA, une fois la clé posée :
--   insert into hmg.reglages values ('ia_adresse', 'https://yxkudultggrcsphxguud.supabase.co/functions/v1/ia') on conflict (cle) do update set valeur = excluded.valeur;
-- --------------------------------------------------------- les notifications
-- hmg.avertir range ce qu'il y a à dire, la fonction Supabase « avis » (serveur/avis/) l'envoie. Elle dit qui et quoi, jamais le contenu d'un message.
-- « calme » : pas entre 23 h et 7 h 30, elle attend le matin. Deux fois la même chose de suite n'en fait qu'une.
-- entre 23 h et 7 h 30 à Paris, on attend 7 h 30
create or replace function hmg.au_calme(q timestamptz) returns timestamptz language sql stable set search_path to '' as $$
  select case when p::time >= '23:00' then (p::date + 1 + time '07:30') at time zone 'Europe/Paris' when p::time < '07:30' then (p::date + time '07:30') at time zone 'Europe/Paris' else q end from (select q at time zone 'Europe/Paris' as p) x $$;
create or replace function hmg.avertir(cible uuid, quoi text, qui text, calme boolean default false) returns void language plpgsql set search_path to '' as $$
declare q timestamptz := case when calme then hmg.au_calme(now()) else now() end;
begin
  if not exists (select 1 from hmg.appareils where membre = cible and avis is not null) then return; end if;
  update hmg.avis set quand = least(quand, q), de = qui where membre = cible and genre = quoi and envoye is null and essais < 3 and quand > now() - interval '1 day';
  if found or exists (select 1 from hmg.avis where membre = cible and genre = quoi and envoye > now() - case when quoi = 'question' then interval '10 minutes' else interval '1 minute' end) then return; end if;
  insert into hmg.avis (membre, genre, de, quand) values (cible, quoi, qui, q);
end $$;
-- Sans la ligne « avis_adresse », rien ne part. Une panne ici n'empêche jamais un message d'arriver.
create or replace function hmg.envoyer_avis() returns void language plpgsql security definer set search_path to '' as $$
declare adresse text := (select valeur from hmg.reglages where cle = 'avis_adresse');
begin
  if adresse is null or not exists (select 1 from hmg.avis where envoye is null and essais < 3 and quand <= now() and quand > now() - interval '1 day' and (pris is null or pris < now() - interval '2 minutes')) then return; end if;
  if not hmg.plafond('avis', 3000) then
    insert into hmg.pannes (quoi) values ('Notifications : 3000 envois aujourd’hui, elles reprennent demain') on conflict (quoi) do update set n = pannes.n + 1, dernier = now(); return;
  end if;
  perform net.http_post(url := adresse, body := '{}'::jsonb, timeout_milliseconds := 30000,
    headers := jsonb_build_object('content-type', 'application/json', 'x-hmg-mot', (select valeur from hmg.reglages where cle = 'avis_mot')));
exception when others then raise warning 'hmg.envoyer_avis : %', sqlerrm;
end $$;
create or replace function hmg.message_avis() returns trigger language plpgsql security definer set search_path to '' as $$
declare de text := (select nom from hmg.membres where id = new.auteur); gr uuid := (select groupe from hmg.equipes where id = new.equipe); relire boolean := new.titre is not distinct from 'carnet'; choisi hmg.membres; c uuid;
begin
  if new.auteur <> new.prive then perform hmg.avertir(new.prive, case when relire then 'carnet' else 'reponse' end, de);
  else   -- une question va à tous ceux qui aident, ou au mentor choisi ; une séance à relire, à la personne choisie. Le responsable a une ligne par groupe.
    if relire then select z.* into choisi from hmg.carnets k join hmg.membres z on z.id = k.pour where k.membre = new.prive; else select * into choisi from hmg.membres where id = new.pour; end if;
    for c in select z.id from hmg.membres z join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.id <> new.auteur and (z.coach or z.assistant)
      and (not relire and new.pour is null or z.id = choisi.id or z.coach and choisi.coach) loop perform hmg.avertir(c, case when relire then 'relire' else 'question' end, de, true); end loop;
  end if;
  perform hmg.envoyer_avis(); return null;
exception when others then raise warning 'hmg.message_avis : %', sqlerrm; return null;
end $$;
create or replace trigger message_avis after insert on hmg.messages for each row when (new.prive is not null) execute function hmg.message_avis();
-- ce que le responsable est seul à voir : une alerte grave part même la nuit, une candidature attend le matin
create or replace function hmg.bureau_avis() returns trigger language plpgsql security definer set search_path to '' as $$
declare x jsonb := to_jsonb(new); gr uuid; c uuid; alerte boolean := tg_table_name = 'signalements';
begin
  if alerte and ((x->>'gravite')::int < 2 or tg_op = 'UPDATE' and (x->>'gravite')::int <= (to_jsonb(old)->>'gravite')::int) or not alerte and x->>'etat' <> 'attente' then return null; end if;
  gr := case when alerte then (x->>'groupe')::uuid else (select y.groupe from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id = (x->>'membre')::uuid) end;
  for c in select z.id from hmg.membres z join hmg.equipes y on y.id = z.equipe where y.groupe = gr and z.coach loop
    perform hmg.avertir(c, case when alerte then 'alerte' else 'candidature' end, case when not alerte then (select nom from hmg.membres where id = (x->>'membre')::uuid) end, not alerte or (x->>'gravite')::int < 3);
  end loop;
  perform hmg.envoyer_avis(); return null;
exception when others then raise warning 'hmg.bureau_avis : %', sqlerrm; return null;
end $$;
create or replace trigger alerte_avis after insert or update of gravite on hmg.signalements for each row execute function hmg.bureau_avis();
create or replace trigger candidature_avis after insert or update of etat on hmg.candidatures for each row execute function hmg.bureau_avis();
-- un nouveau membre, pour le responsable seul : une fois par personne, jamais pour un changement de groupe ni un profil d'essai. Personne n'est oublié :
-- ceux qui arrivent moins de cinq minutes après la dernière annonce, ou la nuit, sont comptés ensemble dans la suivante. Une panne ici n'empêche jamais d'entrer
create or replace function hmg.arrivee_avis() returns trigger language plpgsql security definer set search_path to '' as $$
declare c uuid;
begin
  for c in select z.id from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.coach and y.groupe = (select groupe from hmg.equipes where id = new.equipe)
    and exists (select 1 from hmg.appareils p where p.membre = z.id and p.avis is not null) loop
    update hmg.avis set nombre = nombre + 1, de = new.nom where membre = c and genre = 'arrivee' and envoye is null and pris is null and quand > now() - interval '1 day';
    if not found then
      insert into hmg.avis (membre, genre, de, quand) values (c, 'arrivee', new.nom,
        hmg.au_calme(greatest(now(), (select max(pris) + interval '5 minutes' from hmg.avis where membre = c and genre = 'arrivee'))));
    end if;
  end loop;
  perform hmg.envoyer_avis(); return null;
exception when others then raise warning 'hmg.arrivee_avis : %', sqlerrm; return null;
end $$;
create or replace trigger arrivee_avis after insert on hmg.membres for each row when (not new.coach and new.essai is null) execute function hmg.arrivee_avis();
-- La porte de la fonction « avis », comme celle de l'IA. Les deux clés du site naissent dans la fonction et restent ici.
create or replace function public.hmg_avis(op text, mot text, a jsonb default '{}') returns jsonb language plpgsql security definer set search_path to '' as $$
declare ids bigint[];
begin
  if not exists (select 1 from hmg.reglages where cle = 'avis_mot' and valeur = mot) then return '{"err":"interdit"}'; end if;
  if op = 'cles' then
    if not exists (select 1 from hmg.reglages where cle = 'avis_privee') and a->>'publique' ~ '^[A-Za-z0-9_-]{87}$' and a->>'privee' <> '' then
      insert into hmg.reglages values ('avis_privee', a->>'privee'), ('avis_publique', a->>'publique');
    end if;
  elsif op = 'prendre' then
    -- une question de la nuit qui a déjà sa réponse ne réveille personne
    update hmg.avis v set envoye = now() from hmg.membres z join hmg.equipes y on y.id = z.equipe where z.id = v.membre and v.genre = 'question' and v.envoye is null and v.quand > v.cree and v.quand <= now()
      and not exists (select 1 from hmg.membres x join hmg.equipes e on e.id = x.equipe join lateral (select * from hmg.messages where prive = x.id and (z.coach or pour is null or pour = z.id) order by id desc limit 1) g on true
        where e.groupe = y.groupe and x.id <> z.id and g.auteur = x.id and g.id > x.regle and g.titre is distinct from 'carnet');
    select array_agg(id) into ids from (select id from hmg.avis where envoye is null and essais < 3 and quand <= now() and quand > now() - interval '1 day' and (pris is null or pris < now() - interval '2 minutes') order by id limit 60 for update skip locked) q;
    update hmg.avis set pris = now(), essais = essais + 1 where id = any(ids);
    return jsonb_build_object('cles', (select jsonb_object_agg(replace(cle, 'avis_', ''), valeur) from hmg.reglages where cle in ('avis_privee', 'avis_publique')),
      'avis', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'genre', v.genre, 'de', v.de, 'nombre', v.nombre,
          'tels', coalesce((select jsonb_agg(p.avis || jsonb_build_object('t', encode(p.empreinte, 'hex'))) from hmg.appareils p where p.membre = v.membre and p.avis is not null), '[]')) order by v.id)
        from hmg.avis v where v.id = any(ids)), '[]'));
  elsif op = 'rendre' then
    update hmg.avis set envoye = now() where id in (select value::bigint from jsonb_array_elements_text(coalesce(a->'partis', '[]')));
    update hmg.appareils set avis = null where encode(empreinte, 'hex') in (select value from jsonb_array_elements_text(coalesce(a->'morts', '[]')));
    if a->>'panne' is not null then insert into hmg.pannes (quoi) values (left(a->>'panne', 160)) on conflict (quoi) do update set n = pannes.n + 1, dernier = now(); end if;
    return '{"ok":true}';
  else return '{"err":"invalide"}'; end if;
  return (select jsonb_object_agg(replace(cle, 'avis_', ''), valeur) from hmg.reglages where cle in ('avis_privee', 'avis_publique'));
end $$;
insert into hmg.reglages values ('avis_mot', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;
-- pour les allumer, une fois la fonction publiée : voir serveur/avis/README.md

-- --------------------------------------------------------- les vidéos du responsable (Supabase Storage)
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
revoke execute on function public.hmg_ia(text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.hmg_avis(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.hmg_ia(text, text, jsonb), public.hmg_avis(text, text, jsonb) to service_role;
grant execute on function hmg.agir(text, text, jsonb), hmg.entrer(text, text, jsonb), hmg.aide(text, text, jsonb), hmg.parcours(text, text, jsonb), hmg.parrainer(text, text, jsonb), hmg.tracer(text, text, jsonb), hmg.depot_ok(text), hmg.retrait_ok(text), public.hmg(text, text, jsonb) to anon, authenticated;

-- Ménage de nuit : équipes sans aucune visite depuis 6 mois, vieux compteurs, places de vidéo jamais utilisées.
select cron.schedule('hmg_menage', '23 3 * * *', $$
  update hmg.videos set etat = 'retrait' where equipe in (select id from hmg.equipes where vivante < now() - interval '6 months');
  delete from hmg.equipes where vivante < now() - interval '6 months';
  delete from hmg.compteurs where jour < current_date - 7;
  delete from hmg.videos where etat = 'attente' and cree < now() - interval '2 days';
  delete from hmg.cles_coach where fin < now() - interval '30 days';
  delete from hmg.images where cree < now() - interval '14 days';
  delete from hmg.envois_evolution
  where cree < now() - interval '1 day';
  delete from hmg.signalements where cree < now() - interval '90 days';
  delete from hmg.pannes where dernier < now() - interval '14 days';
  delete from hmg.avis where cree < now() - interval '3 days';
$$);
-- Toutes les cinq minutes, les messages restés sans lecture après une panne de l'IA.
select cron.schedule('hmg_ia', '*/5 * * * *', 'select hmg.reveiller()');
-- et les notifications du matin, ou celles qu'un téléphone n'a pas encore reçues.
select cron.schedule('hmg_avis', '*/5 * * * *', 'select hmg.envoyer_avis()');
-- Le parcours d'un membre s'efface après 60 jours, les nombres par étape après un an.
select cron.schedule('hmg_parcours', '33 3 * * *', $$
  delete from hmg.visites where debut < now() - interval '60 days';
  delete from hmg.etapes where jour < current_date - 365;
$$);
