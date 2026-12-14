# Comentarios automáticos (estilo ManyChat) — plan v1

Estado: propuesta, sin código. Destino: **núcleo** (la operación de redes sociales
queda incompleta sin comentarios; sin activarlo, nada cambia para quien no lo use).

## Qué ya existe (no se rehace)
- DMs de Instagram y Facebook Messenger como canales del Inbox
  (`lib/channels/social/catalog.ts`, `inbox: true`, puertas `direta` e `intermediada`).
- La IA responde en el Inbox; etiquetas, embudos y Seguimientos.

## Qué falta
Responder comentarios de publicaciones y anuncios, y abrir DM desde un comentario.

## Flujo
1. Llega el comentario (webhook de Meta, campo `comments` / `feed`).
2. Se evalúan las reglas de la cuenta, en orden:
   - alcance: una publicación, varias o todas (incluye anuncios);
   - palabras clave (contiene / exacta, sin tildes ni mayúsculas) o "cualquier comentario";
   - exclusiones (palabras que impiden disparar).
3. Acciones de la regla, cada una opcional:
   - respuesta pública (variantes que rotan; nunca la misma dos veces seguidas);
   - DM privado desde el comentario (una vez por comentario, dentro de la ventana de Meta);
   - la IA del agente responde en vez de texto fijo;
   - etiqueta al contacto (`origen: comentario`, id del post) para remarketing;
   - abre negocio en el embudo elegido;
   - ocultar el comentario (spam / insultos) o pasarlo a un humano (quejas).
4. Todo queda en el Inbox como conversación de tipo comentario, con el post enlazado.

## Reglas de seguridad
- Una respuesta por comentario (idempotencia por `organization_id + comment_id`).
- No responder a comentarios de la propia cuenta ni a respuestas de la IA.
- Tope por hora por cuenta para no parecer bot.
- Modo de prueba al crear la regla (igual que los canales), activación manual.
- Auditoría de cada respuesta pública y cada DM.

## Pantallas
- Canales › Redes sociales › Comentarios: lista de reglas, crear/editar, probar con un texto.
- Panel: comentarios recibidos, respondidos, pasados a DM, convertidos en negocio.

## Plataformas
- Instagram y Facebook: fase 1, por la API de Meta (puerta directa).
- TikTok: fase 2, solo si su API permite hoy responder comentarios y DM.

## Pendiente de investigación (Gemini, solo documentación pública)
Ver `HYPECORE-OS` / brief "comentarios-meta-tiktok".
