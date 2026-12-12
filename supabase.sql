-- À coller une fois dans Supabase > SQL Editor.
-- La table n'est pas lisible directement : on passe uniquement par deux fonctions
-- qui exigent la clé secrète de la famille.
create table if not exists jours (
  famille text not null,
  jour text not null,
  donnees jsonb not null,
  modifie timestamptz not null default now(),
  primary key (famille, jour)
);
alter table jours enable row level security;
revoke all on jours from anon, authenticated;

create or replace function lire_jours(k text)
returns table(jour text, donnees jsonb)
language sql security definer set search_path = public as $$
  select jour, donnees from jours where famille = k and length(k) >= 30;
$$;

create or replace function ecrire_jour(k text, j text, d jsonb)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if length(k) < 30 then raise exception 'clé invalide'; end if;
  insert into jours(famille, jour, donnees) values (k, j, d)
  on conflict (famille, jour) do update set donnees = excluded.donnees, modifie = now();
end;
$$;

grant execute on function lire_jours(text) to anon;
grant execute on function ecrire_jour(text, text, jsonb) to anon;
