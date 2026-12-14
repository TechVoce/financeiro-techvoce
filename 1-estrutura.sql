-- Financeiro Tech Você: estrutura do banco (rodar uma vez no SQL Editor do Supabase)
create table if not exists public.docs(
  path text primary key,
  collection text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists docs_collection_idx on public.docs(collection);
alter table public.docs enable row level security;
drop policy if exists "equipe le" on public.docs;
drop policy if exists "equipe cria" on public.docs;
drop policy if exists "equipe altera" on public.docs;
drop policy if exists "equipe apaga" on public.docs;
create policy "equipe le" on public.docs for select to authenticated using (true);
create policy "equipe cria" on public.docs for insert to authenticated with check (true);
create policy "equipe altera" on public.docs for update to authenticated using (true) with check (true);
create policy "equipe apaga" on public.docs for delete to authenticated using (true);
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;
alter table public.docs replica identity full;

-- Comprovantes (fotos e PDFs), privados
insert into storage.buckets(id,name,public) values ('comprovantes','comprovantes',false) on conflict (id) do nothing;
drop policy if exists "equipe le comprovantes" on storage.objects;
drop policy if exists "equipe envia comprovantes" on storage.objects;
create policy "equipe le comprovantes" on storage.objects for select to authenticated using (bucket_id='comprovantes');
create policy "equipe envia comprovantes" on storage.objects for insert to authenticated with check (bucket_id='comprovantes');

-- Permissão de uso da tabela para usuários logados (o acesso anônimo continua bloqueado)
grant select, insert, update, delete on public.docs to authenticated;
