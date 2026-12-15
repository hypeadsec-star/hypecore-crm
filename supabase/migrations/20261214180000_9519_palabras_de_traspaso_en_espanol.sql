-- manifest: HYPECORE 0.4.3 — palabras de traspaso a una persona en español. (1) ai_agent_versions.handoff_keywords nace con ['hablar con una persona','hablar con un humano','persona real','asesor'] en vez del valor heredado en portugués; (2) los BORRADORES que todavía tienen exactamente el valor portugués de fábrica pasan al español. Las versiones publicadas no se tocan (fn_ai_agent_version_content_immutable): se corrigen publicando una versión nueva desde la pantalla. Idempotente; espejo al final del baseline.
-- Por qué: un cliente que escribe "quiero hablar con una persona" nunca disparaba
-- "falar com humano", y la pantalla sugería esas palabras en portugués. La regla
-- fija de detección (lib/agent-engine/agent/human-handoff.ts) también reconoce
-- el español desde la 0.4.3; esta migration alinea el valor guardado.

alter table public.ai_agent_versions
  alter column handoff_keywords
  set default array['hablar con una persona', 'hablar con un humano', 'persona real', 'asesor']::text[];

update public.ai_agent_versions
   set handoff_keywords = array['hablar con una persona', 'hablar con un humano', 'persona real', 'asesor']::text[]
 where status = 'draft'
   and handoff_keywords = array['falar com humano', 'atendente', 'pessoa real']::text[];

notify pgrst, 'reload schema';
