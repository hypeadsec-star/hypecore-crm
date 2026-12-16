-- manifest: HYPECORE 9521 — `ai_agents.avatar`: la foto del agente (Sofía, Andrés, Valentina, Mateo, Camila…) elegida de la galería fija del producto; null = sin foto (se ve la inicial).
--
-- Guarda solo el identificador de la galería (`lib/ai/agents/avatares.ts`), nunca una
-- URL libre: la imagen la sirve la propia instalación desde `public/avatares/`, así que
-- no hay enlace externo que vigilar. El CHECK es de forma (minúsculas, 2 a 24), no de
-- lista: una galería que crece no exige migration nueva ni rompe el update.sh de un clon.
-- No es versionada: cambiar la foto no cambia cómo responde el agente.
alter table public.ai_agents add column if not exists avatar text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conname = 'ai_agents_avatar_forma' and conrelid = 'public.ai_agents'::regclass
  ) then
    update public.ai_agents set avatar = null where avatar is not null and avatar !~ '^[a-z]{2,24}$';
    alter table public.ai_agents
      add constraint ai_agents_avatar_forma check (avatar is null or avatar ~ '^[a-z]{2,24}$');
  end if;
end
$$;

comment on column public.ai_agents.avatar is
  'Id da foto do agente na galeria do produto (lib/ai/agents/avatares.ts). null = sem foto. HYPECORE 9521.';
