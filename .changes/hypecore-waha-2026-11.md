---
impacto: nada_mudou
secao: corrigido
titulo: O WhatsApp deixa de falhar com "Connection Failure" (WAHA 2026.11.1)
---

A imagem do WAHA que o kit fixa passa de `2026.7.2` para `2026.11.1`
(`latest-2026.11.1` em x86 e `noweb-arm-2026.11.1` em ARM64). A versão antiga
fazia o WhatsApp recusar a conexão com "Connection Failure"; a nova foi provada
em produção.

Não é preciso editar nada: a atualização troca o `WAHA_IMAGE` do `.env` só
quando ele ainda tem EXATAMENTE o valor antigo que o próprio kit gravava.
Quem escolheu outra imagem (WAHA Plus, outra versão, outro registro) mantém a
sua. As sessões do WhatsApp ficam no volume e sobrevivem à troca do contêiner.
