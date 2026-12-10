-- À exécuter UNE FOIS dans Supabase > SQL Editor (après schema.sql)
create table if not exists factures (
  id uuid primary key default gen_random_uuid(),
  numero text unique,
  type text not null default 'facture' check (type in ('facture','proforma')),
  commande_id uuid not null references commandes(id) on delete cascade,
  client_id uuid references clients(id) on delete set null,
  total numeric not null default 0,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create or replace function public.set_numero_facture() returns trigger
language plpgsql as $$
begin
  if new.numero is null or new.numero = '' then
    new.numero := public.next_ref(case when new.type = 'proforma' then 'PRO' else 'FAC' end);
  end if;
  return new;
end $$;

drop trigger if exists factures_numero on factures;
create trigger factures_numero before insert on factures
  for each row execute function public.set_numero_facture();

alter table factures enable row level security;
drop policy if exists factures_read on factures;
create policy factures_read on factures for select to authenticated using (public.app_role() is not null);
drop policy if exists factures_write on factures;
create policy factures_write on factures for all to authenticated
  using (public.has_role(array['admin','commercial','comptable']))
  with check (public.has_role(array['admin','commercial','comptable']));

-- Objet du devis / de la facture (ex. « Supports de communication »)
alter table devis add column if not exists objet text;
