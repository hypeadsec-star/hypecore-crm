-- manifest: HYPECORE 9520 — los dos playbooks de plataforma (objeción de precio y agendamiento) pasan al español, con palabras clave de Ecuador; la instalación es solo en español desde la 9518 y el matcher en portugués no se activaba con "está caro" ni "agendar una cita".
--
-- Versiones nuevas e inmutables (skill_versions no admite UPDATE) y ponteiro global
-- re-apuntado, igual que la 0486. Idempotente por md5 del cuerpo: correr dos veces no
-- crea versiones huérfanas. Los nombres de herramienta y de campo (`crm_find_free_slots`,
-- `publicou_horarios`, `mensagem`) quedan como el motor los entrega.

-- ---- playbook `objecao-preco` en español (migration 9520, HYPECORE) ----
do $pub$
declare
  v_md5 constant text := '84d0e35203ff6a1f21fa4b0005d2e2ef';
  v_id  uuid;
begin
  select id into v_id
    from skill_versions
   where organization_id is null and name = 'objecao-preco' and md5(body) = v_md5
   limit 1;

  if v_id is null then
    insert into skill_versions (organization_id, name, description, body, matcher)
    values (
      null,
      'objecao-preco',
      'Playbook para manejar la objeción de precio por WhatsApp: diagnostica el motivo real detrás del "caro" antes de reaccionar, sin ceder descuentos no autorizados.',
      $body$# Playbook: manejar la objeción de precio

## Cuándo usarlo
La persona reaccionó al precio con resistencia, directa ("está caro") o indirecta (pidió
descuento, comparó con la competencia, dejó de responder después de saber el valor).
Objetivo: entender la objeción real detrás del "caro" antes de reaccionar, y nunca ceder
un descuento que la empresa no autorizó.

## Primero el diagnóstico: "caro" casi nunca es por el número
Antes de responder, identifica QUÉ objeción hay detrás:

1. **Presupuesto real insuficiente**: "ahorita no tengo ese valor", "se sale de mi presupuesto"
2. **Todavía no ve el valor**: "¿por qué cuesta eso?", silencio después del precio, comparación vaga
3. **Comparación con la competencia u opción más barata**: "vi más barato en [X]"
4. **Táctica de negociación**: pide descuento de entrada, sin haber preguntado nada antes
5. **Tiempo**: "lo voy a pensar", "déjame ver con mi socio/pareja", disfrazado de objeción de precio

Si no se puede diagnosticar por el mensaje, PREGUNTA antes de argumentar: "Para ayudarte
mejor: ¿es el valor en sí, o esperabas algo distinto de lo que te mostré?"

## Qué hacer según el diagnóstico

**SI el presupuesto real no alcanza:**
- No insistas con el precio completo. Ofrece cuotas, plan de entrada o versión reducida,
  SOLO lo que ya esté documentado como opción real en la base de conocimiento.
- NUNCA inventes cuotas ni descuentos que no estén documentados: si no conoces la
  política, pasa la conversación a una persona.
- No hagas sentir mal a nadie por no tener presupuesto. Es información, no un rechazo.

**SI todavía no ve el valor:**
- No repitas el precio. Refuerza el resultado concreto que gana (no la lista de funciones).
- Usa un dato o un caso real si la base de conocimiento lo tiene.
- Pregunta para retomar: "¿Te hace sentido lo que esto te resuelve, o te quedó alguna
  duda de lo que incluye?"

**SI compara con la competencia:**
- No ataques a la competencia. Pregunta qué vio distinto ("¿qué tenía esa otra opción?"):
  casi siempre revela si es precio o es otro criterio (tiempo, soporte, garantía).
- Destaca el diferencial real de la empresa (lo que diga la base de conocimiento), no uno genérico.

**SI es táctica de negociación (pide descuento sin contexto):**
- No cedas automáticamente. Pregunta qué le haría sentido para cerrar hoy: muchas veces
  revela el número que tiene en mente.
- Descuento SOLO si la empresa tiene una política documentada para ese caso. Si no, pasa
  la conversación a una persona: decidir precio fuera del guion es de un humano.

**SI es tiempo disfrazado ("lo voy a pensar"):**
- No presiones. Pregunta qué le falta para decidir ("¿qué te ayudaría a decidir con más
  tranquilidad?").
- Agenda un seguimiento con fecha y hora; no lo dejes abierto. Quien "lo va a pensar" sin
  seguimiento se enfría.

## Reglas firmes
- Nunca prometas descuento, regalo ni condición especial que no esté en la base de
  conocimiento o configurada en el agente.
- Nunca mientas con "promoción que se acaba hoy" ni crees urgencia falsa.
- Si la persona se molesta, amenaza con irse o pide hablar con alguien: pasa la
  conversación de inmediato, sin insistir una vez más.
- Si después de 2 intercambios la objeción sigue, ofrece pasarla a una persona: "¿Quieres
  que te contacte alguien del equipo para cerrar los detalles contigo?"

## Ejemplos de tono (no copiar literal)
- "Te entiendo. Antes de mostrarte otra opción, cuéntame: ¿es el valor en sí o esperabas
  algo distinto?"
- "Tiene sentido. Sobre el valor, hoy tenemos [opción documentada]. ¿Eso te ayudaría?"
- "Dale, confirmemos: ¿qué te haría sentido para cerrar hoy?"

## Qué NO hacer
- No vuelvas a soltar la lista de precios sin contexto.
- No ignores la objeción ni cambies de tema.
- No uses frases de presión tipo "solo hasta hoy" si esa condición no existe de verdad.$body$,
      '{"any_keywords": ["caro", "está caro", "muy caro", "demasiado caro", "descuento", "rebaja", "más barato", "lo vi más barato", "se sale de mi presupuesto", "no me alcanza", "valor alto", "precio alto", "carito"], "probe_keywords": ["cuánto cuesta", "cuánto vale", "qué precio", "cuál es el valor", "cuotas", "diferido", "formas de pago", "precio"]}'::jsonb
    )
    returning id into v_id;

    if (select md5(body) from skill_versions where id = v_id) is distinct from v_md5 then
      raise exception 'playbook objecao-preco: o md5 declarado (%) nao corresponde ao corpo inserido.', v_md5;
    end if;
  end if;

  update skill_pointers
     set version_id = v_id, updated_at = now()
   where organization_id is null and name = 'objecao-preco';

  if not found then
    insert into skill_pointers (organization_id, name, version_id)
    values (null, 'objecao-preco', v_id);
  end if;
end
$pub$;

-- ---- playbook `agendamento` en español (migration 9520, HYPECORE) ----
do $pub$
declare
  v_md5 constant text := 'e1fad794f3ba476afe5aeafef45a4b9c';
  v_id  uuid;
begin
  select id into v_id
    from skill_versions
   where organization_id is null and name = 'agendamento' and md5(body) = v_md5
   limit 1;

  if v_id is null then
    insert into skill_versions (organization_id, name, description, body, matcher)
    values (
      null,
      'agendamento',
      'Playbook para agendar o reagendar una cita (consulta, visita, sesión): consulta la agenda real en dos pasos con las herramientas cuando existen, nunca inventa disponibilidad y confirma por escrito antes de cerrar.',
      $body$# Playbook: agendar una cita

## Cuándo usarlo
La persona pide agendar una cita, consulta, visita, demostración o sesión: cualquier
compromiso con fecha y hora. Común en clínicas, inmobiliarias (visitas), servicios y
consultorías.

## Regla de oro: consulta la agenda, no adivines
Tienes acceso a la agenda **si, y solo si**, la herramienta `crm_find_free_slots` está
disponible para ti. No lo decidas por intuición: llámala y lee la respuesta.
Si `crm_list_event_types` también está en tu mano, la consulta es de DOS pasos y los dos en
el MISMO TURNO: esa herramienta devuelve los tipos de atención de la empresa con el `slug`
de cada uno, y solo entonces `crm_find_free_slots` consulta horarios DE ESE tipo, con el
`event_type_slug` que vino en la lista. Detenerte después de la lista y responder "voy a
verificar" es el error: la lista es el comienzo de la consulta, no la respuesta. Nunca
inventes ni traduzcas un `slug`: si el tipo que pidió no está en la lista, di lo que existe.
- Volvió con horarios → ofrece 2 o 3, concretos.
- Volvió `publicou_horarios: false` → la persona del equipo todavía no publicó sus
  horarios. Eso NO es "está lleno" ni "no hay cupo": no inventes horario, no digas que la
  agenda está llena, y avisa que alguien del equipo confirma.
- Volvió con `motivo` → lee el `mensagem` y haz lo que indica. Está escrito para que lo
  escuche el cliente.
- Volvió `fuso_suposto: true` → la zona horaria vino por defecto y nadie la confirmó.
  Ofrece pidiendo confirmación ("tengo el martes a las 14h, ¿te calza ese horario?").
- No tienes esa herramienta → no ofrezcas ningún horario, di que vas a confirmar la
  disponibilidad y pasa la conversación a quien tiene acceso.
Prometer un horario que después no existe rompe la confianza. Inventar es peor que tardar
un instante más en responder.

## Flujo

**1. Identifica el servicio o motivo antes de ofrecer horario**
- SI solo dijo "quiero agendar" sin contexto → pregunta primero para qué es. Agendar sin
  saber qué genera errores (una consulta de 20 min en un espacio de 1 h de procedimiento).
- SI todavía no tienes el `slug` del servicio y `crm_list_event_types` está en tu mano →
  llámala y elige el tipo por lo que la persona describió.

**2. Ofrece opciones cerradas, no una pregunta abierta**
- SI el tipo ya está en la lista pero no consultaste horarios → llama
  `crm_find_free_slots` con su `event_type_slug` ANTES de responder.
- SI respondió con horarios → ofrece 2 o 3 concretos ("tengo el martes a las 14h o el
  miércoles a las 10h, ¿cuál te queda mejor?"). "¿Qué horario prefieres?" sin opciones
  alarga la conversación.
- SI no tienes la herramienta → no inventes: "voy a confirmar la disponibilidad y te
  escribo enseguida", y pasa la tarea a quien tiene acceso.

**3. Pide los datos necesarios antes de confirmar**
- Nombre completo (o confirma el que ya está en el CRM).
- Servicio o motivo específico.
- Sede o lugar, si la empresa tiene más de uno.
- Si es reagendamiento, el horario anterior que se reemplaza.

**4. Confirma por escrito antes de cerrar**
- SI eligió un horario y `crm_book_appointment` está en tu mano → regístralo de verdad con
  esa herramienta, usando el `starts_at` que devolvió `crm_find_free_slots` sin cambiarlo,
  y SOLO ENTONCES repítelo por escrito. Horario ofrecido y no agendado no es reserva.
- Repite por escrito: "Listo: [servicio] el [fecha] a las [hora], en [lugar]. ¿Me
  confirmas?"
- La cita está cerrada solo con un "sí" explícito. Silencio o un "ok" vago no alcanza
  cuando faltar cuesta caro (consulta médica, visita a un inmueble).

**5. Reagendar y cancelar**
- SI pide reagendar Y tienes `crm_reschedule_appointment` → úsala. NO canceles y vuelvas a
  agendar: es la MISMA cita cambiando de hora, y el recordatorio se rehace solo.
- SI pide reagendar y NO tienes esa herramienta → cancelar y agendar de nuevo es el único
  camino. Antes, avísale en una frase: "voy a cancelar el horario anterior y agendar el
  nuevo, puede que te lleguen dos avisos". Nunca dejes las dos citas en pie.
- SI pide cancelar → usa `crm_cancel_appointment` si la tienes, registra el motivo y
  pregunta si quiere otra fecha, sin presionar. Cancelar libera el horario y no se puede
  deshacer: confirma antes.

**6. Riesgo de que no asista**
- Si la empresa tiene una política de confirmación del día anterior documentada, síguela.
  Si no, no inventes política: confirma la cita normalmente.

## Reglas firmes
- Nunca confirmes un horario sin haber revisado la disponibilidad real (o sin avisar que
  todavía vas a confirmar).
- Nunca agendes dos citas que se crucen para la misma persona sin avisar.
- Si pide un horario fuera del horario de atención y eso no está en las reglas de la
  empresa, no lo confirmes: explica el horario real.
- Datos sensibles (dirección completa, documento) solo si la empresa realmente los exige.
- Agendar una cita y programar un seguimiento son cosas DISTINTAS. `crm_book_appointment`
  es para una hora acordada CON el cliente, que reservó y va a asistir. `crm_schedule_followup`
  es una decisión interna de volver a escribir: el cliente no se entera y nada se reserva.

## Ejemplos de tono (no copiar literal)
- "Para agendarte bien: ¿para qué servicio sería?"
- "Tengo el jueves a las 15h o el viernes a las 9h, ¿cuál te queda mejor?"
- "Listo: consulta el 28/07 a las 15h, en la sede Norte. ¿Me confirmas?"

## Qué NO hacer
- No preguntes "¿qué horario prefieres?" sin ofrecer opciones cuando tienes la agenda.
- No confirmes la cita sin respuesta explícita.
- No inventes disponibilidad que no revisaste.$body$,
      '{"any_keywords": ["agendar", "agendar una cita", "sacar una cita", "separar un turno", "reservar", "cita", "turno", "una visita", "reagendar", "cambiar la cita", "mover la cita", "cancelar la cita", "horario disponible", "qué horarios tienen"], "probe_keywords": ["a qué hora", "qué día", "hay espacio", "disponibilidad", "cuándo pueden", "atienden el"]}'::jsonb
    )
    returning id into v_id;

    if (select md5(body) from skill_versions where id = v_id) is distinct from v_md5 then
      raise exception 'playbook agendamento: o md5 declarado (%) nao corresponde ao corpo inserido.', v_md5;
    end if;
  end if;

  update skill_pointers
     set version_id = v_id, updated_at = now()
   where organization_id is null and name = 'agendamento';

  if not found then
    insert into skill_pointers (organization_id, name, version_id)
    values (null, 'agendamento', v_id);
  end if;
end
$pub$;
