-- ════════════════════════════════════════════════════════════════
--  Signéa — schéma Supabase
--  À exécuter dans : Supabase → SQL Editor → New query → Run
-- ════════════════════════════════════════════════════════════════

-- ── Tables ──────────────────────────────────────────────────────

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  prenom text not null,
  nom text not null,
  telephone text,
  entreprise text,
  created_at timestamptz not null default now()
);

create table if not exists documents (
  id uuid primary key,
  owner_id uuid not null references profiles(id) on delete cascade,
  titre text not null,
  storage_path text not null,
  token text not null unique,
  status text not null default 'en_attente',   -- en_attente | partiel | complet
  mode text not null default 'zones',          -- zones | libre
  created_at timestamptz not null default now()
);

create table if not exists signataires (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents on delete cascade,
  label text not null,
  completed_at timestamptz
);

create table if not exists fields (
  id uuid primary key default gen_random_uuid(),
  signataire_id uuid not null references signataires on delete cascade,
  page integer not null,          -- index 0-based
  x double precision not null,    -- points PDF, origine bas-gauche
  y double precision not null,
  w double precision not null,
  h double precision not null
);

create table if not exists signatures (
  id uuid primary key default gen_random_uuid(),
  signataire_id uuid not null references signataires on delete cascade,
  signer_name text not null,
  signer_email text,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_documents_owner on documents(owner_id);
create index if not exists idx_documents_token on documents(token);
create index if not exists idx_signataires_doc on signataires(document_id);
create index if not exists idx_fields_sig on fields(signataire_id);

-- ── Row Level Security ──────────────────────────────────────────

alter table profiles    enable row level security;
alter table documents   enable row level security;
alter table signataires enable row level security;
alter table fields      enable row level security;
alter table signatures  enable row level security;

-- Profils : chacun lit et modifie le sien
create policy "profil lisible par son propriétaire" on profiles
  for select using (auth.uid() = id);
create policy "profil modifiable par son propriétaire" on profiles
  for insert with check (auth.uid() = id);
create policy "profil mis à jour par son propriétaire" on profiles
  for update using (auth.uid() = id);

-- Documents : gérés uniquement par leur propriétaire
create policy "documents du propriétaire" on documents
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Signataires / zones / signatures : via la propriété du document
create policy "signataires du propriétaire" on signataires
  for all using (
    exists (select 1 from documents d where d.id = document_id and d.owner_id = auth.uid())
  ) with check (
    exists (select 1 from documents d where d.id = document_id and d.owner_id = auth.uid())
  );

create policy "zones du propriétaire" on fields
  for all using (
    exists (
      select 1 from signataires s join documents d on d.id = s.document_id
      where s.id = signataire_id and d.owner_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from signataires s join documents d on d.id = s.document_id
      where s.id = signataire_id and d.owner_id = auth.uid()
    )
  );

create policy "signatures du propriétaire" on signatures
  for all using (
    exists (
      select 1 from signataires s join documents d on d.id = s.document_id
      where s.id = signataire_id and d.owner_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from signataires s join documents d on d.id = s.document_id
      where s.id = signataire_id and d.owner_id = auth.uid()
    )
  );

-- NB : la page publique de signature (lecture par token, enregistrement des
-- signatures) utilise la clé service_role côté serveur, qui contourne la RLS.

-- ── Storage ─────────────────────────────────────────────────────
-- Prérequis (fait une fois dans Supabase → Storage) :
--   créer un bucket PRIVÉ nommé « documents ».
-- Puis exécuter les policies ci-dessous (SQL Editor) :

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- L'utilisateur lit/écrit uniquement dans son dossier {uid}/...
create policy "lecture son dossier" on storage.objects
  for select using (
    bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "upload son dossier" on storage.objects
  for insert with check (
    bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "suppression son dossier" on storage.objects
  for delete using (
    bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── Auto-création du profil à l'inscription (facultatif mais utile) ──
create or replace function public.cree_profil()
returns trigger as $$
begin
  insert into public.profiles (id, prenom, nom)
  values (new.id, coalesce(new.raw_user_meta_data->>'prenom', '?'),
          coalesce(new.raw_user_meta_data->>'nom', '?'))
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.cree_profil();

-- ── Mise à jour d'une installation existante (exécutée avant l'ajout de la
--    colonne « mode ») : décommenter la ligne ci-dessous et exécuter ──
-- ALTER TABLE documents ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'zones';
