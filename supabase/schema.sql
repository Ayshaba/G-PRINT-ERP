-- =====================================================================
-- G PRINT — schéma Supabase (à coller dans SQL Editor puis "Run")
-- Aucune donnée fictive : toutes les tables démarrent vides.
-- Le PREMIER compte créé devient automatiquement Administrateur.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Rôles & profils ----------
do $$ begin
  create type role_t as enum ('admin','commercial','graphiste','technicien','comptable');
exception when duplicate_object then null; end $$;

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  nom text not null default '',
  email text,
  role role_t not null default 'commercial',
  actif boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, nom, role)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'nom', split_part(new.email,'@',1)),
    case when (select count(*) from profiles) = 0 then 'admin'::role_t else 'commercial'::role_t end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role::text from profiles where id = auth.uid() and actif
$$;

create or replace function public.has_role(r text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.app_role() = any(r), false)
$$;

-- ---------- Numérotation automatique (DEV-2026-001, CMD-2026-001) ----------
create table if not exists counters (
  prefix text not null, year int not null, n int not null default 0,
  primary key (prefix, year)
);

create or replace function public.next_ref(p text) returns text
language plpgsql security definer set search_path = public as $$
declare y int := extract(year from now())::int; v int;
begin
  insert into counters (prefix, year, n) values (p, y, 1)
  on conflict (prefix, year) do update set n = counters.n + 1
  returning n into v;
  return p || '-' || y || '-' || lpad(v::text, 3, '0');
end $$;

-- ---------- Tables métier ----------
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  type text not null default 'entreprise' check (type in ('entreprise','particulier')),
  adresse text, telephone text, email text, notes text,
  created_at timestamptz not null default now()
);

create table if not exists devis (
  id uuid primary key default gen_random_uuid(),
  numero text unique,
  client_id uuid references clients(id) on delete set null,
  lignes jsonb not null default '[]',
  remise_pct numeric not null default 0,
  tva_pct numeric not null default 18,
  validite date,
  statut text not null default 'brouillon'
    check (statut in ('brouillon','envoye','accepte','refuse','converti')),
  total_ht numeric not null default 0,
  total_ttc numeric not null default 0,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists commandes (
  id uuid primary key default gen_random_uuid(),
  numero text unique,
  devis_id uuid references devis(id) on delete set null,
  client_id uuid references clients(id) on delete set null,
  titre text not null,
  categorie text,
  assigne_a uuid references profiles(id) on delete set null,
  priorite text not null default 'normale' check (priorite in ('normale','haute','urgente')),
  statut text not null default 'attente_bat'
    check (statut in ('attente_bat','impression','finition','pret','livree','annulee')),
  date_livraison timestamptz,
  total numeric not null default 0,
  notes text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists commande_historique (
  id uuid primary key default gen_random_uuid(),
  commande_id uuid not null references commandes(id) on delete cascade,
  message text not null,
  auteur_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists paiements (
  id uuid primary key default gen_random_uuid(),
  commande_id uuid not null references commandes(id) on delete cascade,
  montant numeric not null check (montant > 0),
  mode text not null check (mode in ('wave','orange_money','especes','virement')),
  reference text, note text,
  date timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create table if not exists stock_items (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  categorie text not null default 'Supports & Consommables',
  fournisseur text,
  unite text not null default 'unité',
  quantite numeric not null default 0,
  seuil numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists stock_mouvements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references stock_items(id) on delete cascade,
  type text not null check (type in ('entree','sortie')),
  quantite numeric not null check (quantite > 0),
  reference text,
  auteur_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists depenses (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  categorie text not null,
  libelle text not null,
  mode text,
  montant numeric not null check (montant >= 0),
  created_by uuid default auth.uid()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  format text,
  dossier text,
  taille bigint,
  chemin text not null,
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- ---------- Triggers ----------
create or replace function public.set_numero() returns trigger
language plpgsql as $$
begin
  if new.numero is null or new.numero = '' then
    new.numero := public.next_ref(tg_argv[0]);
  end if;
  return new;
end $$;

drop trigger if exists devis_numero on devis;
create trigger devis_numero before insert on devis
  for each row execute function public.set_numero('DEV');
drop trigger if exists commandes_numero on commandes;
create trigger commandes_numero before insert on commandes
  for each row execute function public.set_numero('CMD');

-- Met à jour la quantité en stock à chaque mouvement
create or replace function public.apply_mouvement() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update stock_items
     set quantite = quantite + case when new.type = 'entree' then new.quantite else -new.quantite end
   where id = new.item_id;
  return new;
end $$;

drop trigger if exists mouvement_apply on stock_mouvements;
create trigger mouvement_apply after insert on stock_mouvements
  for each row execute function public.apply_mouvement();

-- ---------- Sécurité (RLS) ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','clients','devis','commandes','commande_historique',
    'paiements','stock_items','stock_mouvements','depenses','documents','counters']
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
  -- Lecture : tout membre actif de l'équipe (counters : aucun accès direct)
  foreach t in array array['profiles','clients','devis','commandes','commande_historique',
    'paiements','stock_items','stock_mouvements','depenses','documents']
  loop
    execute format('drop policy if exists "%1$s_read" on %1$I', t);
    execute format('create policy "%1$s_read" on %1$I for select to authenticated using (public.app_role() is not null)', t);
  end loop;
end $$;

-- Écriture par rôle (même matrice que l'écran Équipe & Rôles)
drop policy if exists profiles_admin on profiles;
create policy profiles_admin on profiles for update to authenticated
  using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));

drop policy if exists clients_write on clients;
create policy clients_write on clients for all to authenticated
  using (public.has_role(array['admin','commercial'])) with check (public.has_role(array['admin','commercial']));

drop policy if exists devis_write on devis;
create policy devis_write on devis for all to authenticated
  using (public.has_role(array['admin','commercial'])) with check (public.has_role(array['admin','commercial']));

drop policy if exists commandes_insert on commandes;
create policy commandes_insert on commandes for insert to authenticated
  with check (public.has_role(array['admin','commercial']));
drop policy if exists commandes_update on commandes;
create policy commandes_update on commandes for update to authenticated
  using (public.has_role(array['admin','commercial','graphiste','technicien']))
  with check (public.has_role(array['admin','commercial','graphiste','technicien']));
drop policy if exists commandes_delete on commandes;
create policy commandes_delete on commandes for delete to authenticated
  using (public.has_role(array['admin']));

drop policy if exists histo_insert on commande_historique;
create policy histo_insert on commande_historique for insert to authenticated
  with check (public.app_role() is not null);

drop policy if exists paiements_write on paiements;
create policy paiements_write on paiements for all to authenticated
  using (public.has_role(array['admin','comptable','commercial']))
  with check (public.has_role(array['admin','comptable','commercial']));

drop policy if exists stock_items_write on stock_items;
create policy stock_items_write on stock_items for all to authenticated
  using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));

drop policy if exists stock_mv_insert on stock_mouvements;
create policy stock_mv_insert on stock_mouvements for insert to authenticated
  with check (public.has_role(array['admin','technicien']));

drop policy if exists depenses_write on depenses;
create policy depenses_write on depenses for all to authenticated
  using (public.has_role(array['admin','comptable'])) with check (public.has_role(array['admin','comptable']));

drop policy if exists documents_write on documents;
create policy documents_write on documents for all to authenticated
  using (public.has_role(array['admin','commercial','graphiste','comptable']))
  with check (public.has_role(array['admin','commercial','graphiste','comptable']));

-- ---------- Stockage des fichiers (bucket privé "documents") ----------
insert into storage.buckets (id, name, public) values ('documents','documents', false)
on conflict (id) do nothing;

drop policy if exists "documents_obj_read" on storage.objects;
create policy "documents_obj_read" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.app_role() is not null);
drop policy if exists "documents_obj_insert" on storage.objects;
create policy "documents_obj_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.has_role(array['admin','commercial','graphiste','comptable']));
drop policy if exists "documents_obj_delete" on storage.objects;
create policy "documents_obj_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.has_role(array['admin','commercial','graphiste','comptable']));
