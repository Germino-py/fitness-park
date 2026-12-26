# L'IA qui lit les messages

Elle est là à toute heure. Elle prépare une réponse pour les assistants coachs et signale au responsable ce qui n'est pas normal. Elle n'écrit jamais à un membre.

1. Un message arrive. `hmg.regles` et `js/aide.js` font tout de suite le travail simple, sans IA.
2. La base réveille la fonction Supabase `ia` (déclencheur `message_neuf`, `hmg.reveiller`).
3. La fonction prend les messages pas encore lus (`hmg.veille('prendre')`) : sans prénom, numéros et adresses masqués, sans ceux du responsable. Elle les donne à Claude Haiku 5.5.
4. Elle rend les alertes et les propositions (`hmg.veille('rendre')`). L'écran de l'assistant les affiche dans les cinq secondes.

- `index.ts` : la fonction. `tri.mjs` : la consigne, la forme de la réponse et le tri, vérifiés par `outils/tests/ia.test.js`.
- **Clé** : `ANTHROPIC_API_KEY`, un secret du projet Supabase, que le responsable pose lui-même. Jamais dans ce dépôt ni dans une discussion.
- **Porte** : la base donne un mot de passe à la fonction, qui le lui rend à chaque appel (`public.hmg_ia`). Le site ne peut pas l'appeler.
- **Dépense** : 500 réveils par jour au plus, et rien quand il n'y a rien à lire. La recharge automatique du compte Claude doit rester coupée.
- **Panne** : elle s'affiche dans l'espace privé (« IA : plus de crédit », « IA : clé refusée »). Les messages sont repris toutes les cinq minutes pendant 24 heures. Le chat et les réponses toutes prêtes continuent sans elle.

## Allumer, éteindre, essayer

```sql
-- allumer
insert into hmg.reglages values ('ia_adresse', 'https://yxkudultggrcsphxguud.supabase.co/functions/v1/ia') on conflict (cle) do update set valeur = excluded.valeur;
-- éteindre
update hmg.reglages set cle = 'ia_adresse_eteinte' where cle = 'ia_adresse';
-- essayer avec de faux messages, sans rien écrire ; la réponse arrive dans net._http_response
select net.http_post(url := 'https://yxkudultggrcsphxguud.supabase.co/functions/v1/ia', body := '{"essai":true}', timeout_milliseconds := 60000,
  headers := jsonb_build_object('content-type', 'application/json', 'x-hmg-mot', (select valeur from hmg.reglages where cle = 'ia_mot')));
```

La fonction se publie sans vérification de jeton (`verify_jwt` à faux) : c'est le mot de passe qui protège la porte.
