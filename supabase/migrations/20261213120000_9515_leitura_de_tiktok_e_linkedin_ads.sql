-- manifest: HYPECORE — o painel de leitura de anúncios aceita TikTok Ads e LinkedIn Ads. `ad_insights_connections.platform` passa a admitir 'tiktok_ads' e 'linkedin_ads' além de 'meta_ads'/'google_ads' (drop + add idempotente da constraint `ad_insights_connections_platform_conhecida`). Só a tabela da credencial de LEITURA muda: `ad_platform_connections` (conversões) e `ad_hierarchy_cache` (atribuição de contato) seguem em meta_ads/google_ads porque não há transporte nem atribuição para as duas plataformas novas. Nenhum dado é tocado; linhas existentes continuam válidas.
-- HYPECORE: a agência vê Meta, TikTok e LinkedIn no mesmo lugar (Análise).
--
-- A credencial de leitura é uma linha por (organização, plataforma) e o índice
-- único `ad_insights_connections_org_platform_uk` já cobre as plataformas novas:
-- só o CHECK de vocabulário precisava abrir. Mesmo desenho da 0214 — RLS ligada,
-- zero policies, grants só do service_role — herdado sem mexer.
--
-- Por que NÃO estender também `ad_platform_connections` e `ad_hierarchy_cache`:
-- a primeira é o eixo de CONVERSÕES (escreve venda na plataforma) e a segunda
-- guarda o nome do anúncio de onde o contato veio. Nenhuma das duas existe para
-- TikTok/LinkedIn, e abrir o CHECK ali afirmaria uma capacidade que o produto não
-- tem — o operador poderia gravar uma linha que nenhum worker consome (anti-
-- pattern 3: evento sem consumer).
--
-- Idempotente: `drop constraint if exists` + `add constraint`. Rodar de novo
-- recria a mesma regra. Sem BEGIN/COMMIT, portável em psql puro.

alter table public.ad_insights_connections
  drop constraint if exists ad_insights_connections_platform_conhecida;

alter table public.ad_insights_connections
  add constraint ad_insights_connections_platform_conhecida
  check (platform in ('meta_ads', 'google_ads', 'tiktok_ads', 'linkedin_ads'));
