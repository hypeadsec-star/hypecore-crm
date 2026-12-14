-- manifest: HYPECORE — solo Ecuador y solo español. (1) organizations.country pasa a 'EC' (y currency BRL → USD) en las organizaciones con locale 'es%' cuyo país es BR o nulo; (2) organizations.locale = 'es' en TODAS las organizaciones; (3) los DEFAULT de la tabla para organizaciones nuevas pasan a locale 'es', country 'EC', currency 'USD' y timezone 'America/Guayaquil'. El CHECK organizations_country_check (^[A-Z]{2}$) ya admite 'EC'. Idempotente; espejo al final del baseline.
-- HYPECORE: decisión del dueño — "no voy a apuntar nunca a Brasil ni a Portugal" y
-- "la interfaz solo en español". La pantalla Configuración › Organización ofrece
-- solo Ecuador y ya no existe selector de idioma; el código resuelve la interfaz
-- siempre a 'es' (lib/i18n/idiomas.ts). Esta migration alinea los DATOS y los
-- DEFAULT con esa decisión.
--
-- Una sola sentencia lee los valores ANTIGUOS de cada fila (en un UPDATE todas
-- las expresiones del SET ven la fila previa), así que país y moneda se deciden
-- por el `locale` que la organización tenía ANTES de forzar 'es'. Solo se toca
-- country cuando es BR o nulo, y currency solo cuando sigue en el default BRL
-- de esas mismas filas: quien eligió otra moneda la conserva.
--
-- ⚠️ Re-aplicar (el update.sh repite el apéndice del baseline): después de la
-- primera pasada todas las organizaciones tienen locale 'es', así que la regla
-- converge a "toda organización con país BR/nulo pasa a EC". Es lo decidido por
-- el dueño; el timezone NO se reescribe (cambiaría los horarios de la agenda
-- de quien ya opera) — solo el DEFAULT de las nuevas.

update public.organizations
   set country  = case
                    when locale like 'es%' and (country is null or country = 'BR') then 'EC'
                    else country
                  end,
       currency = case
                    when locale like 'es%' and (country is null or country = 'BR') and currency = 'BRL' then 'USD'
                    else currency
                  end,
       locale   = 'es'
 where locale is distinct from 'es'
    or (locale like 'es%' and (country is null or country = 'BR'));

alter table public.organizations alter column locale   set default 'es';
alter table public.organizations alter column country  set default 'EC';
alter table public.organizations alter column currency set default 'USD';
alter table public.organizations alter column timezone set default 'America/Guayaquil';

comment on column public.organizations.country is
  'El país DE LA ORGANIZACIÓN (ISO-3166 alpha-2, mayúsculas). Desde la 9518 el producto se vende solo en Ecuador: la columna nace en EC y la pantalla solo ofrece EC; null (filas antiguas) se lee como Brasil en lib/legal/perfil-do-pais.ts. De él salen el rótulo y la validación del documento del contacto, la ley citada en el PDF de acceso del titular, el calendario de días hábiles del plazo y los patrones de dato personal que el anonimizador redacta.';
