-- ACHORADO — Salón de la Fama (RANKING.md)
-- Pegar entero en Supabase ▸ SQL Editor ▸ Run. Se puede volver a correr (no borra jugadores).
--
-- Cada equipo (navegador) es un jugador: el juego inventa un id (uuid) y un secreto la primera vez y los guarda en
-- localStorage['achorado.perfil.v1']. La tabla no se puede leer ni escribir directo con la llave pública (RLS sin
-- políticas): todo pasa por las dos funciones de abajo, que validan, topan los números y calculan el puntaje aquí.
-- El secreto nunca se guarda: solo su sha256.

create table if not exists public.ranking_jugadores (
  id            uuid primary key,
  secreto_hash  text        not null,
  nombre        text        not null,
  niveles       int         not null default 0,
  distritos     int         not null default 0,
  xp            int         not null default 0,
  zombies       int         not null default 0,
  dificultad    text,
  puntos        int         not null default 0,
  creado        timestamptz not null default now(),
  actualizado   timestamptz not null default now(),
  logrado       timestamptz not null default now()   -- cuándo llegó a su puntaje actual (desempata: el primero gana)
);
create index if not exists ranking_jugadores_orden on public.ranking_jugadores (puntos desc, logrado asc);

alter table public.ranking_jugadores enable row level security;   -- sin políticas: nadie la toca directo
revoke all on table public.ranking_jugadores from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then execute 'revoke all on table public.ranking_jugadores from anon'; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then execute 'revoke all on table public.ranking_jugadores from authenticated'; end if;
end $$;

-- El puntaje (el mismo cálculo que js/engine/perfil.js muestra en pantalla)
create or replace function public.ranking_puntos(p_niveles int, p_distritos int, p_xp int, p_zombies int)
returns int language sql immutable as $$
  select p_niveles * 1000 + p_distritos * 250 + p_xp + p_zombies * 2
$$;

-- Nombre: sin caracteres de control, espacios juntados, 2–16 letras
create or replace function public.ranking_nombre(p text)
returns text language sql immutable as $$
  select case when char_length(n) >= 2 then n else 'ANÓNIMO' end
  from (select left(btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), 16) as n) s
$$;

-- Enviar el progreso de un equipo. Devuelve {ok, puntos, puesto, total} o {ok:false, error}.
-- Los números solo suben (se queda el mayor). Topes: 14 niveles (CHORRILLOS.md: galeón y lancha; SANISIDRO.md; LINCE.md), 14 distritos, 2380 XP (nivel 15 del árbol),
-- y los zombies no suben más de 5 por segundo desde el último envío (+300 de una vez si pasó medio minuto o más):
-- lo que no entra ahora entra en los envíos siguientes, porque el juego siempre manda el total.
create or replace function public.ranking_enviar(
  p_id uuid, p_secreto text, p_nombre text,
  p_niveles int, p_distritos int, p_xp int, p_zombies int, p_dificultad text default null)
returns json language plpgsql security definer set search_path = public as $$
declare
  h text; r public.ranking_jugadores; nom text; dif text;
  nv int; ds int; x int; zb int; pts int; pu bigint; tot bigint; seg double precision;
begin
  if p_id is null or p_secreto is null or char_length(p_secreto) < 16 or char_length(p_secreto) > 128 then
    return json_build_object('ok', false, 'error', 'datos');
  end if;
  h   := encode(sha256(convert_to(p_secreto, 'UTF8')), 'hex');
  nom := ranking_nombre(p_nombre);
  dif := case when p_dificultad in ('papaya', 'tranqui', 'achorado', 'bravazo') then p_dificultad else null end;
  nv  := least(greatest(coalesce(p_niveles, 0), 0), 14);
  ds  := least(greatest(coalesce(p_distritos, 0), 0), 14);
  x   := least(greatest(coalesce(p_xp, 0), 0), 2380);
  zb  := greatest(coalesce(p_zombies, 0), 0);

  select * into r from public.ranking_jugadores where id = p_id for update;
  if not found then
    zb  := least(zb, 5000);
    pts := ranking_puntos(nv, ds, x, zb);
    insert into public.ranking_jugadores (id, secreto_hash, nombre, niveles, distritos, xp, zombies, dificultad, puntos)
    values (p_id, h, nom, nv, ds, x, zb, dif, pts)
    on conflict (id) do nothing;
    if not found then return json_build_object('ok', false, 'error', 'reintenta'); end if;
  else
    if r.secreto_hash <> h then return json_build_object('ok', false, 'error', 'secreto'); end if;
    seg := least(greatest(extract(epoch from (now() - r.actualizado)), 0), 86400);
    zb  := least(zb, r.zombies + floor(seg * 5)::int + case when seg >= 30 then 300 else 0 end);
    nv := greatest(nv, r.niveles); ds := greatest(ds, r.distritos); x := greatest(x, r.xp); zb := greatest(zb, r.zombies);
    pts := ranking_puntos(nv, ds, x, zb);
    update public.ranking_jugadores
       set nombre = nom, niveles = nv, distritos = ds, xp = x, zombies = zb, dificultad = coalesce(dif, r.dificultad), puntos = pts,
           actualizado = case when zb > r.zombies then now() else r.actualizado end,   -- el reloj de los zombies corre desde el último que entró
           logrado = case when pts > r.puntos then now() else r.logrado end
     where id = p_id;
  end if;

  select * into r from public.ranking_jugadores where id = p_id;
  select count(*) + 1 into pu from public.ranking_jugadores
   where puntos > r.puntos or (puntos = r.puntos and (logrado < r.logrado or (logrado = r.logrado and id < r.id)));
  select count(*) into tot from public.ranking_jugadores;
  return json_build_object('ok', true, 'nombre', r.nombre, 'puntos', r.puntos, 'puesto', pu, 'total', tot);
end $$;

-- Los mejores (máx. 100). p_id (opcional) marca tu fila con yo = true; el id de los demás no sale.
create or replace function public.ranking_top(p_limite int default 50, p_id uuid default null)
returns table (puesto bigint, nombre text, puntos int, niveles int, distritos int, xp int, zombies int, dificultad text, yo boolean)
language sql stable security definer set search_path = public as $$
  select row_number() over (order by j.puntos desc, j.logrado asc, j.id asc) as puesto,
         j.nombre, j.puntos, j.niveles, j.distritos, j.xp, j.zombies, j.dificultad, (p_id is not null and j.id = p_id) as yo
    from public.ranking_jugadores j
   order by j.puntos desc, j.logrado asc, j.id asc
   limit least(greatest(coalesce(p_limite, 50), 1), 100)
$$;

revoke all on function public.ranking_enviar(uuid, text, text, int, int, int, int, text) from public;
revoke all on function public.ranking_top(int, uuid) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'grant execute on function public.ranking_enviar(uuid, text, text, int, int, int, int, text) to anon, authenticated';
    execute 'grant execute on function public.ranking_top(int, uuid) to anon, authenticated';
  end if;
end $$;
