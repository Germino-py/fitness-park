-- Vérifications de casier07.sql, jouées par tester.sh sur une base locale jetable. Jamais sur Supabase.
create schema essai;
grant usage on schema essai to anon;
create table essai.resultats (id serial, nom text, ok boolean, detail text);
create function essai.egal(nom text, obtenu text, attendu text) returns void language sql security definer as
$$ insert into essai.resultats (nom, ok, detail) values (nom, obtenu is not distinct from attendu, format('obtenu %s, attendu %s', obtenu, attendu)) $$;
create function essai.refuse(nom text, requete text) returns void language plpgsql as $$
begin
  execute requete;
  perform essai.egal(nom, 'accepté', 'refusé');
exception when insufficient_privilege then perform essai.egal(nom, 'refusé', 'refusé');
end $$;
create function essai.s(n integer) returns text language sql immutable as $$ select upper(md5('secret' || n)) $$;
create function essai.a(n integer) returns text language sql immutable as $$ select upper(md5('a' || n) || md5('b' || n)) $$;

set role anon;   -- le navigateur n'a que ces droits-là
select essai.refuse('table des invitations fermée', 'select * from casier07.letters');
select essai.refuse('table des copies fermée', 'select * from casier07.copies');
select essai.refuse('effacement direct fermé', 'delete from casier07.letters');
select essai.refuse('compteur fermé', 'select casier07.reserve(false)');

select essai.egal('invitation créée', c07_duo('create', essai.s(1), essai.s(2)), 'created');
select essai.egal('lien repris avec une autre clé', c07_duo('create', essai.s(1), essai.s(9)), 'conflict');
select essai.egal('clé de lecture reprise', c07_duo('create', essai.s(8), essai.s(2)), 'conflict');
select essai.egal('même secret deux fois', c07_duo('create', essai.s(3), essai.s(3)), 'invalid');
select essai.egal('secret trop court', c07_duo('create', 'ABC', essai.s(4)), 'invalid');
select essai.egal('opération inconnue', c07_duo('liste', essai.s(1)), 'invalid');
select essai.egal('rien à lire encore', c07_duo('read', essai.s(2)), 'waiting');
select essai.egal('le lien de l’ami ne lit rien', c07_duo('read', essai.s(1)), 'gone');
select essai.egal('la clé du joueur ne vote pas', c07_duo('vote', essai.s(2), null, 1), 'gone');
select essai.egal('troisième choix refusé', c07_duo('vote', essai.s(1), null, 2), 'invalid');
select essai.egal('première réponse', c07_duo('vote', essai.s(1), null, 1), 'sent');
select essai.egal('même réponse renvoyée', c07_duo('vote', essai.s(1), null, 1), 'sent');
select essai.egal('autre réponse ensuite', c07_duo('vote', essai.s(1), null, 0), 'taken');
select essai.egal('lecture', c07_duo('read', essai.s(2)), '1');
select essai.egal('ouverture', c07_duo('close', essai.s(2)), '1');
select essai.egal('ouverture rejouée après coupure', c07_duo('close', essai.s(2)), '1');
select essai.egal('effacement', c07_duo('remove', essai.s(2)), 'closed');
select essai.egal('plus rien ensuite', c07_duo('read', essai.s(2)), 'gone');

select c07_duo('create', essai.s(5), essai.s(6));
select essai.egal('ouverture sans réponse', c07_duo('close', essai.s(6)), 'closed');
select essai.egal('ami en retard', c07_duo('vote', essai.s(5), null, 0), 'gone');

select essai.egal('copie déposée', c07_transfer('save', essai.a(1), repeat('QUJD', 20)), 'saved');
select essai.egal('même adresse refusée', c07_transfer('save', essai.a(1), repeat('REVG', 20)), 'conflict');
select essai.egal('copie reprise intacte', c07_transfer('read', essai.a(1)), repeat('QUJD', 20));
select essai.egal('mauvais code', c07_transfer('read', essai.a(2)), 'gone');
select essai.egal('copie trop grosse', c07_transfer('save', essai.a(3), repeat('QUJD', 1025)), 'invalid');
select essai.egal('texte libre refusé', c07_transfer('save', essai.a(3), repeat('<b>', 100)), 'invalid');
select essai.egal('copie effacée', c07_transfer('remove', essai.a(1)), 'closed');
select essai.egal('plus de copie', c07_transfer('read', essai.a(1)), 'gone');
select c07_duo('create', essai.s(20), essai.s(21));
select c07_transfer('save', essai.a(20), repeat('QUJD', 20));
reset role;

select essai.egal('30 jours pour répondre', (select round(extract(epoch from until_ts - now()) / 86400)::text from casier07.letters limit 1), '30');
select essai.egal('48 heures pour changer de téléphone', (select round(extract(epoch from until_ts - now()) / 3600)::text from casier07.copies limit 1), '48');
select essai.egal('aucun secret en clair', (select count(*)::text from casier07.letters l where l::text ilike '%' || essai.s(20) || '%'), '0');
update casier07.letters set until_ts = now() - interval '1 second';
update casier07.copies set until_ts = now() - interval '1 second';
insert into casier07.capacity (slot) values (current_date - 3);
set role anon;
select essai.egal('réponse hors délai', c07_duo('vote', essai.s(20), null, 1), 'gone');
select essai.egal('lecture hors délai', c07_duo('read', essai.s(21)), 'gone');
select essai.egal('copie hors délai', c07_transfer('read', essai.a(20)), 'gone');
reset role;
select command as menage from cron.job where jobname = 'casier07_expiry' \gset
:menage
select essai.egal('le ménage efface tout ce qui a expiré',
  (select (select count(*) from casier07.letters) || '/' || (select count(*) from casier07.copies) || '/' || (select count(*) from casier07.capacity)), '0/0/1');

update casier07.capacity set letters = 10000, copies = 2000 where slot = current_date;
set role anon;
select essai.egal('plafond d’invitations du jour', c07_duo('create', essai.s(30), essai.s(31)), 'full');
select essai.egal('plafond de copies du jour', c07_transfer('save', essai.a(30), repeat('QUJD', 20)), 'full');
reset role;
update casier07.capacity set letters = 0, copies = 0;
