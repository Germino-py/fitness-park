-- Ce que Supabase fournit d'office, pour un Postgres local et jetable. Jamais sur la vraie base.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema storage; create schema cron;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant usage on schema storage, public to anon, authenticated;
grant all on storage.objects to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table cron.job (jobname text primary key, schedule text, command text);
create function cron.schedule(text, text, text) returns void language sql as
  'insert into cron.job values ($1, $2, $3) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command';
