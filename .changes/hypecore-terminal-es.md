---
impacto: capacidade_nova
secao: adicionado
titulo: O instalador e o atualizador falam em espanhol por padrão
---

As mensagens que o instalador e o atualizador mostram no terminal (atualização,
backup, restauração, verificação de saúde, e-mails de acesso, troca de e-mail e
de senha, recuperação de MFA, instalação em servidor único e provisionamento do
Supabase) agora têm versão em espanhol.

Quando ninguém escolheu o idioma, o padrão passa a ser espanhol: na pergunta do
instalador, apertar Enter escolhe "Español", e a atualização usa o idioma
guardado no `.env` (`DESKCOMM_IDIOMA_CLI`) ou, se não houver, espanhol. Quem
prefere português escolhe "1) Português" na pergunta ou põe
`DESKCOMM_IDIOMA_CLI=pt-BR` no `.env` (ou no ambiente) e o kit continua em
português. O idioma do sistema perguntado na instalação (`APP_LOCALE`) também
passa a sugerir espanhol.
