# DREVIA PM

Sistema de gestión de proyectos, clientes, tareas, pagos y gastos para DREVIA. React + Vite + Supabase.

## Stack

- **Frontend:** React 19 (JS), Vite, Tailwind CSS v4, React Router v7
- **Estado:** Zustand (auth), hooks locales con `useState`/`useEffect` para datos
- **Formularios:** react-hook-form + Zod
- **Backend:** Supabase (Postgres + Auth + Storage + Realtime)
- **Gráficos:** Recharts
- **Drag & drop:** @dnd-kit
- **Exportación:** jsPDF + jspdf-autotable (PDF), xlsx (Excel)
- **Notificaciones:** react-hot-toast

## Setup

### 1. Instalar dependencias

```bash
npm install
```

### 2. Variables de entorno

Copia `.env.example` a `.env` y completa con tus credenciales de Supabase (Project Settings > API):

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

### 3. Base de datos

En el **SQL Editor** de tu proyecto de Supabase, ejecuta todo el contenido de `supabase/schema.sql`. Esto crea:

- 7 tablas: `clientes`, `proyectos`, `tareas`, `pagos`, `historial_pagos`, `gastos`, `archivos`
- Triggers: `updated_at` automático, creación automática del registro de `pagos` al crear un proyecto, y **recálculo automático de `monto_cobrado`/`estado`** en `pagos` cada vez que se inserta/edita/elimina un registro en `historial_pagos`
- Row Level Security en las 7 tablas (cada usuario solo ve sus propios datos)
- Bucket de Storage `proyecto-archivos` con políticas por carpeta de usuario
- Realtime habilitado en `proyectos`, `tareas`, `pagos`, `historial_pagos`, `gastos`

### 4. Usuario

Este sistema es de **un solo usuario**. El login pide "usuario" (no email) y lo mapea internamente a una cuenta real de Supabase Auth — ver `src/store/authStore.js`, objeto `USUARIOS`. Para crear el usuario la primera vez, usa el signup de Supabase Auth (Dashboard > Authentication > Users > Add user) o `supabase.auth.signUp()` una sola vez, y desactiva "Confirm email" en Authentication > Sign In / Up si no quieres verificar por correo.

### 5. Ejecutar

```bash
npm run dev      # desarrollo
npm run build    # build de producción
npm run preview  # previsualizar el build
```

## Estructura

```
src/
  components/    # UI compartida + componentes por módulo (clientes, proyectos, tareas, pagos, gastos)
  hooks/         # useClientes, useProyectos, useTareas, usePagos, useGastos, useArchivos, useDashboardStats, useRealtime
  lib/           # cliente de Supabase
  pages/         # una página por ruta (lazy-loaded)
  schemas/       # validación Zod por entidad
  store/         # authStore (Zustand)
  utils/         # format.js, labels.js, exports.js (PDF/Excel)
supabase/
  schema.sql     # esquema completo de base de datos
```

## Notas de diseño

- **Moneda:** los montos se formatean en MXN (`src/utils/format.js`). Cambiar el `currency` del `Intl.NumberFormat` si se necesita otra.
- **Pagos:** `monto_pendiente` es una columna `GENERATED` en Postgres — nunca se calcula en el frontend. El historial de cobros (`historial_pagos`) es la fuente de verdad; un trigger recalcula `pagos.monto_cobrado` y `pagos.estado` automáticamente.
- **Realtime** solo está activo en Dashboard y en la vista Kanban de Proyectos, para no saturar conexiones.
- **Reportes:** los PDF/Excel se generan 100% en el cliente; `jsPDF` y `xlsx` se cargan con `import()` dinámico solo cuando el usuario exporta, para no inflar el bundle inicial.
- `xlsx` tiene una vulnerabilidad conocida sin fix upstream en npm (usada tal como se solicitó). Si se requiere endurecer seguridad, considerar migrar a `exceljs`.
