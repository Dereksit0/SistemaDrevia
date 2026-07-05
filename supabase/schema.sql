-- ═══════════════════════════════════════════════════════════
-- DREVIA PM — Esquema completo de base de datos
-- Ejecutar TODO este archivo en: Supabase Dashboard > SQL Editor
-- Es idempotente-friendly en lo posible; ejecutar en un proyecto limpio.
-- ═══════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────
-- 1. TABLAS
-- ─────────────────────────────────────────────

-- CLIENTES
create table public.clientes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre      text not null,
  email       text,
  telefono    text,
  empresa     text,
  direccion   text,
  notas       text,
  estado      text not null default 'activo' check (estado in ('activo', 'inactivo')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- PROYECTOS
create table public.proyectos (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id              uuid not null references public.clientes (id) on delete cascade,
  nombre                  text not null,
  descripcion             text,
  tipo                    text not null default 'otro'
                          check (tipo in ('landing', 'ecommerce', 'sistema', 'seo', 'pagina_web', 'otro')),
  estado                  text not null default 'pendiente'
                          check (estado in ('pendiente', 'en_progreso', 'completado', 'pausado')),
  avance                  integer not null default 0 check (avance between 0 and 100),
  presupuesto_total       numeric(12,2) not null default 0 check (presupuesto_total >= 0),
  fecha_inicio            date,
  fecha_entrega_estimada  date,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

-- TAREAS
create table public.tareas (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  proyecto_id  uuid not null references public.proyectos (id) on delete cascade,
  titulo       text not null,
  descripcion  text,
  estado       text not null default 'pendiente'
               check (estado in ('pendiente', 'en_progreso', 'bloqueada', 'completada')),
  prioridad    text not null default 'normal'
               check (prioridad in ('baja', 'normal', 'alta', 'critica')),
  orden        integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- PAGOS (un registro por proyecto; resume el estado de cobro)
-- monto_pendiente es columna GENERADA: nunca se calcula en frontend.
create table public.pagos (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  proyecto_id         uuid not null unique references public.proyectos (id) on delete cascade,
  monto_total         numeric(12,2) not null default 0 check (monto_total >= 0),
  monto_cobrado       numeric(12,2) not null default 0 check (monto_cobrado >= 0),
  monto_pendiente     numeric(12,2) generated always as (monto_total - monto_cobrado) stored,
  proxima_fecha_cobro date,
  estado              text not null default 'pendiente'
                      check (estado in ('pendiente', 'parcial', 'pagado')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- HISTORIAL DE PAGOS (cada cobro individual registrado)
create table public.historial_pagos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pago_id      uuid not null references public.pagos (id) on delete cascade,
  proyecto_id  uuid not null references public.proyectos (id) on delete cascade,
  monto        numeric(12,2) not null check (monto > 0),
  fecha_pago   date not null default current_date,
  tipo         text not null default 'cuota' check (tipo in ('anticipo', 'cuota', 'final')),
  metodo       text,
  notas        text,
  created_at   timestamptz not null default now()
);

-- GASTOS
create table public.gastos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  proyecto_id  uuid not null references public.proyectos (id) on delete cascade,
  descripcion  text not null,
  monto        numeric(12,2) not null check (monto > 0),
  fecha        date not null default current_date,
  categoria    text not null default 'otro'
               check (categoria in ('software', 'hosting', 'terceros', 'marketing', 'otro')),
  created_at   timestamptz not null default now()
);

-- ARCHIVOS (metadata; el binario vive en Storage, bucket "proyecto-archivos")
create table public.archivos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  proyecto_id  uuid not null references public.proyectos (id) on delete cascade,
  nombre       text not null,
  storage_path text not null,
  tamano       bigint not null default 0,
  tipo_mime    text,
  created_at   timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- 2. ÍNDICES
-- ─────────────────────────────────────────────

create index idx_clientes_user        on public.clientes (user_id);
create index idx_proyectos_user       on public.proyectos (user_id);
create index idx_proyectos_cliente    on public.proyectos (cliente_id);
create index idx_proyectos_estado     on public.proyectos (estado);
create index idx_proyectos_entrega    on public.proyectos (fecha_entrega_estimada);
create index idx_tareas_user          on public.tareas (user_id);
create index idx_tareas_proyecto      on public.tareas (proyecto_id);
create index idx_tareas_estado        on public.tareas (estado);
create index idx_tareas_prioridad     on public.tareas (prioridad);
create index idx_pagos_user           on public.pagos (user_id);
create index idx_pagos_proyecto       on public.pagos (proyecto_id);
create index idx_pagos_estado         on public.pagos (estado);
create index idx_pagos_proxima_fecha  on public.pagos (proxima_fecha_cobro);
create index idx_historial_user       on public.historial_pagos (user_id);
create index idx_historial_pago       on public.historial_pagos (pago_id);
create index idx_historial_proyecto   on public.historial_pagos (proyecto_id);
create index idx_historial_fecha      on public.historial_pagos (fecha_pago);
create index idx_gastos_user          on public.gastos (user_id);
create index idx_gastos_proyecto      on public.gastos (proyecto_id);
create index idx_gastos_fecha         on public.gastos (fecha);
create index idx_gastos_categoria     on public.gastos (categoria);
create index idx_archivos_proyecto    on public.archivos (proyecto_id);

-- ─────────────────────────────────────────────
-- 3. TRIGGERS
-- ─────────────────────────────────────────────

-- 3a. updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_clientes_updated_at  before update on public.clientes  for each row execute function public.set_updated_at();
create trigger trg_proyectos_updated_at before update on public.proyectos for each row execute function public.set_updated_at();
create trigger trg_tareas_updated_at    before update on public.tareas    for each row execute function public.set_updated_at();
create trigger trg_pagos_updated_at     before update on public.pagos     for each row execute function public.set_updated_at();

-- 3b. Al crear un proyecto, se genera automáticamente su registro en pagos
create or replace function public.crear_pago_para_proyecto()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.pagos (user_id, proyecto_id, monto_total)
  values (new.user_id, new.id, new.presupuesto_total);
  return new;
end;
$$;

create trigger trg_proyecto_crea_pago
  after insert on public.proyectos
  for each row execute function public.crear_pago_para_proyecto();

-- 3c. Si cambia el presupuesto del proyecto, se sincroniza monto_total en pagos
create or replace function public.sync_presupuesto_pago()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.presupuesto_total is distinct from old.presupuesto_total then
    update public.pagos
    set monto_total = new.presupuesto_total
    where proyecto_id = new.id;
  end if;
  return new;
end;
$$;

create trigger trg_proyecto_sync_presupuesto
  after update on public.proyectos
  for each row execute function public.sync_presupuesto_pago();

-- 3d. LÓGICA CENTRAL: cada movimiento en historial_pagos recalcula
--     monto_cobrado y estado en pagos (el frontend solo escucha via Realtime)
create or replace function public.recalcular_pago()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pago_id uuid;
begin
  v_pago_id := coalesce(new.pago_id, old.pago_id);

  update public.pagos p
  set monto_cobrado = coalesce(
        (select sum(h.monto) from public.historial_pagos h where h.pago_id = v_pago_id), 0),
      estado = case
        when coalesce((select sum(h.monto) from public.historial_pagos h where h.pago_id = v_pago_id), 0) = 0
          then 'pendiente'
        when coalesce((select sum(h.monto) from public.historial_pagos h where h.pago_id = v_pago_id), 0) >= p.monto_total
          then 'pagado'
        else 'parcial'
      end
  where p.id = v_pago_id;

  return coalesce(new, old);
end;
$$;

create trigger trg_historial_recalcula_pago
  after insert or update or delete on public.historial_pagos
  for each row execute function public.recalcular_pago();

-- ─────────────────────────────────────────────
-- 4. ROW LEVEL SECURITY (todas las tablas, sin excepción)
-- ─────────────────────────────────────────────

alter table public.clientes         enable row level security;
alter table public.proyectos        enable row level security;
alter table public.tareas           enable row level security;
alter table public.pagos            enable row level security;
alter table public.historial_pagos  enable row level security;
alter table public.gastos           enable row level security;
alter table public.archivos         enable row level security;

-- Cada usuario solo ve y modifica SUS propios registros
create policy "clientes_own"  on public.clientes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "proyectos_own" on public.proyectos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "tareas_own"    on public.tareas
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "pagos_own"     on public.pagos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "historial_own" on public.historial_pagos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "gastos_own"    on public.gastos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "archivos_own"  on public.archivos
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- 5. STORAGE (bucket para archivos de proyectos)
-- ─────────────────────────────────────────────

insert into storage.buckets (id, name, public)
values ('proyecto-archivos', 'proyecto-archivos', false)
on conflict (id) do nothing;

-- Cada usuario solo accede a su carpeta: <user_id>/<proyecto_id>/<archivo>
create policy "archivos_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'proyecto-archivos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "archivos_read" on storage.objects
  for select to authenticated
  using (bucket_id = 'proyecto-archivos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "archivos_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'proyecto-archivos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ─────────────────────────────────────────────
-- 6. REALTIME (solo las tablas que lo necesitan: Dashboard y Kanban)
-- ─────────────────────────────────────────────

alter publication supabase_realtime add table public.proyectos;
alter publication supabase_realtime add table public.tareas;
alter publication supabase_realtime add table public.pagos;
alter publication supabase_realtime add table public.historial_pagos;
alter publication supabase_realtime add table public.gastos;
