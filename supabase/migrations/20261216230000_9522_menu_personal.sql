-- manifest: HYPECORE 9522 — `user_organizations.menu_pessoal`: cada persona arregla su barra lateral en cada empresa (atajos fijados, ítems ocultos y orden). Solo presentación: no da ni quita acceso.
--
-- Por vínculo (persona × empresa), en la misma fila donde ya vive `interface_settings`.
-- jsonb sin CHECK de forma: quien escribe valida con Zod (`lib/navigation/menu-pessoal.ts`)
-- y quien lee tolera basura (`lerMenuPessoal` devuelve el menú de siempre). null = sin
-- preferencia. La escritura es de la propia persona sobre su propia fila
-- (`app/actions/shell/salvarMenuPessoal.ts`, filtro por user_id + organization_id).
alter table public.user_organizations add column if not exists menu_pessoal jsonb;

comment on column public.user_organizations.menu_pessoal is
  'Menu pessoal da barra lateral (atalhos, ocultos, ordem) desta pessoa nesta empresa. Só apresentação. HYPECORE 9522.';
