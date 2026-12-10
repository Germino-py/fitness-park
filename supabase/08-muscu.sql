-- 08 · MUSCU (js/muscu.js) : les profils (toi, tes potes, tes clients), les séances notées et les mesures.
-- Validé par Mino le 10/12/2026. N'efface rien : une table et trois fonctions en plus, et le dossier d'images du PNJ.
-- Chaque compte HMG garde son carnet (un document JSON ≤ 256 Ko). Le coach (admin) voit les carnets de tout le monde.
-- Le compte supprimé emporte son carnet (clé étrangère en cascade sur players).

create table if not exists public.muscu (
  voter text primary key references public.players(voter) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.muscu enable row level security;   -- aucun accès direct : seulement par les fonctions ci-dessous
revoke all on public.muscu from anon, authenticated;

create or replace function public.muscu_save(p_data jsonb) returns json
  language plpgsql security definer set search_path = public as $$
declare v text;
begin
  perform app.require_access();
  v := app.ensure_player();
  if p_data is null or jsonb_typeof(p_data) <> 'object' then return json_build_object('ok', false, 'why', 'invalide'); end if;
  if octet_length(p_data::text) > 262144 then return json_build_object('ok', false, 'why', 'trop_gros'); end if;
  insert into muscu (voter, data, updated_at) values (v, p_data, now())
    on conflict (voter) do update set data = excluded.data, updated_at = now();
  return json_build_object('ok', true);
end $$;

create or replace function public.muscu_load() returns json
  language plpgsql security definer set search_path = public as $$
declare v text; d jsonb;
begin
  perform app.require_access();
  v := app.ensure_player();
  select data into d from muscu where voter = v;
  return json_build_object('ok', true, 'data', d);
end $$;

-- Le coach : tous les carnets, avec le numéro et le pseudo du compte
create or replace function public.muscu_team() returns json
  language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then return json_build_object('ok', false, 'why', 'admin'); end if;
  return json_build_object('ok', true, 'team', coalesce((
    select json_agg(json_build_object('no', p.visitor_no, 'pseudo', ps.pseudo, 'data', m.data, 'updated_at', m.updated_at) order by m.updated_at desc)
      from muscu m join players p on p.voter = m.voter left join pseudos ps on ps.voter = m.voter), '[]'::json));
end $$;

revoke all on function public.muscu_save(jsonb) from public, anon, authenticated;
revoke all on function public.muscu_load() from public, anon, authenticated;
revoke all on function public.muscu_team() from public, anon, authenticated;
grant execute on function public.muscu_save(jsonb) to authenticated;
grant execute on function public.muscu_load() to authenticated;
grant execute on function public.muscu_team() to authenticated;

-- Images du PNJ (dos, pecs, épaules, jambes, bras) : lecture publique, envoi par l'admin seulement
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('muscu', 'muscu', true, 5242880, array['image/webp', 'image/png', 'image/jpeg'])
  on conflict (id) do nothing;
