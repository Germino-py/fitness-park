# Les notifications

« Karim t'a répondu » pour un membre, « Une question t'attend » pour ceux qui aident, une alerte, une candidature ou un nouveau membre pour le responsable. Une notification dit qui et quoi, jamais ce qui est écrit : elle s'affiche sur un écran verrouillé.

1. Un message, une alerte ou une candidature arrive. Un déclencheur de la base (`hmg.message_avis`, `hmg.bureau_avis`, `hmg.arrivee_avis`) range ce qu'il y a à dire dans `hmg.avis` (`hmg.avertir`).
2. La base réveille la fonction Supabase `avis` (`hmg.envoyer_avis`), tout de suite puis toutes les cinq minutes s'il reste quelque chose.
3. La fonction prend la liste (`public.hmg_avis('prendre')`), chiffre chaque notification pour le téléphone qui la reçoit, et la confie à Apple, Google, Mozilla ou Microsoft, qui la livrent sans pouvoir la lire.
4. Elle rend compte (`rendre`) : un téléphone qui n'en veut plus est oublié, un envoi raté repart plus tard, trois fois au plus.

- `index.ts` : la fonction. `envoi.mjs` : les mots, le chiffrement (RFC 8291) et la signature (RFC 8292), sans bibliothèque, vérifiés par `outils/tests/avis.test.js` avec l'exemple de la norme.
- **Clés** : la fonction crée les deux clés du site à son premier réveil et les range dans `hmg.reglages`. Personne ne les copie. Ne les efface pas : tous les téléphones devraient redire oui.
- **Porte** : comme `ia`, un mot de passe donné par la base (`x-hmg-mot`). Le site ne peut pas l'appeler.
- **Calme** : une question n'est jamais annoncée entre 23 h et 7 h 30, elle l'est à 7 h 30 si personne n'a répondu. Dix minutes au moins séparent deux annonces de questions. Seule une alerte grave passe la nuit, pour le responsable.
- **Nouveau membre** (demande de HMG du 01/01/2027) : « Léa a rejoint HMG », pour le responsable seul, une fois par personne. Cinq minutes au moins séparent deux annonces ; ceux qui entrent entre-temps, ou la nuit, sont comptés ensemble (`avis.nombre`).
- **iPhone** : Apple n'accepte que l'appli posée sur l'écran d'accueil, à partir d'iOS 16.4.
- **Dépense** : aucune. 3000 réveils par jour au plus.

## Allumer, éteindre

```sql
-- allumer, une fois la fonction publiée (verify_jwt à faux : c'est le mot de passe qui protège la porte)
insert into hmg.reglages values ('avis_adresse', 'https://yxkudultggrcsphxguud.supabase.co/functions/v1/avis') on conflict (cle) do update set valeur = excluded.valeur;
-- le premier réveil, qui crée les clés. Sans elles, l'appli ne propose pas les notifications.
select net.http_post(url := (select valeur from hmg.reglages where cle = 'avis_adresse'), body := '{}'::jsonb,
  headers := jsonb_build_object('content-type', 'application/json', 'x-hmg-mot', (select valeur from hmg.reglages where cle = 'avis_mot')));
-- éteindre
update hmg.reglages set cle = 'avis_adresse_eteinte' where cle = 'avis_adresse';
```
