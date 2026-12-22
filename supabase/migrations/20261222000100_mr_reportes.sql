-- Mi Ruta: reportes efímeros y límites de uso.
-- Solo el servidor (service_role) accede. RLS sin políticas = nadie más.

create table public.mr_reportes (
  id uuid primary key,
  sesion_hash text not null unique check (sesion_hash ~ '^[0-9a-f]{64}$'),
  ruta_id text not null check (ruta_id ~ '^[0-9]{3}$'),
  tipo text not null check (tipo in ('en_bus', 'esperando')),
  lat double precision,
  lng double precision,
  creado_en timestamptz not null,
  actualizado_en timestamptz not null,
  vence_en timestamptz not null,
  -- Quien espera no comparte ubicación; quien va en el bus, solo dentro de Managua.
  constraint mr_reportes_ubicacion check (
    (tipo = 'esperando' and lat is null and lng is null)
    or (tipo = 'en_bus' and lat is not null and lng is not null
        and lat between 11.98 and 12.28 and lng between -86.45 and -86.10)
  ),
  constraint mr_reportes_vigencia check (
    vence_en > creado_en and vence_en <= creado_en + interval '2 hours'
  )
);
create index mr_reportes_vence_en on public.mr_reportes (vence_en);

create table public.mr_limites (
  clave text primary key check (length(clave) <= 120),
  ventana_fin timestamptz not null,
  usos integer not null
);
create index mr_limites_ventana_fin on public.mr_limites (ventana_fin);

alter table public.mr_reportes enable row level security;
alter table public.mr_limites enable row level security;

-- Suma un uso de forma atómica. Devuelve false si se superó el máximo.
create function public.mr_consumir_limite(p_clave text, p_maximo integer, p_ventana_seg integer)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  insert into public.mr_limites as l (clave, ventana_fin, usos)
  values (p_clave, now() + make_interval(secs => p_ventana_seg), 1)
  on conflict (clave) do update set
    usos = case when l.ventana_fin <= now() then 1 else least(l.usos + 1, p_maximo + 1) end,
    ventana_fin = case when l.ventana_fin <= now() then excluded.ventana_fin else l.ventana_fin end
  returning usos <= p_maximo;
$$;

create function public.mr_limpiar()
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.mr_reportes where vence_en <= now();
  delete from public.mr_limites where ventana_fin <= now();
$$;

revoke all on table public.mr_reportes, public.mr_limites from public, anon, authenticated;
revoke all on function public.mr_consumir_limite(text, integer, integer) from public, anon, authenticated;
revoke all on function public.mr_limpiar() from public, anon, authenticated;

grant select, insert, update, delete on table public.mr_reportes, public.mr_limites to service_role;
grant execute on function public.mr_consumir_limite(text, integer, integer) to service_role;
grant execute on function public.mr_limpiar() to service_role;
