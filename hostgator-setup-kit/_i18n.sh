#!/usr/bin/env bash
# Idioma da LINHA DE COMANDO do kit — o idioma em que install.sh/_common.sh
# falam com quem instala. É DISTINTO do idioma que o CRM instalado usa com os
# clientes da empresa (aquele mora em user_metadata.locale/organizations, e
# continua todo em português por padrão, escolhido pela pessoa na tela).
#
# HYPECORE: o padrão é ESPANHOL. Quem decide o idioma, nesta ordem:
#   1. IDIOMA_CLI (escolha feita por `perguntar_idioma_cli` neste processo);
#   2. DESKCOMM_IDIOMA_CLI (pt-BR ou es) — vem do ambiente ou do .env, que
#      `load_env` exporta; `t()` o consulta a CADA chamada, então um .env lido
#      depois de carregar este arquivo (update.sh, backup.sh…) já vale, sem
#      misturar mensagens de `_common.sh` num idioma e as do script em outro;
#   3. es. Quem quer português escolhe pt-BR (pergunta do install.sh,
#      DESKCOMM_IDIOMA_CLI=pt-BR no ambiente ou no .env) e a escolha persiste.
# Este arquivo NÃO lê o ambiente nem o .env ao ser carregado.
IDIOMA_CLI="${IDIOMA_CLI:-}"

# Tabela pt-BR → es. A CHAVE é sempre o texto em português, byte a byte — o
# mesmo contrato de lib/i18n/dicionario.ts na aplicação web: a chave nunca
# muda, só o valor por idioma. Mensagem com valor que só existe em tempo de
# execução (nome de arquivo, URL, número, saída de outro comando) usa
# placeholders {1}, {2}… na chave E no valor; quem chama passa os valores como
# argumentos de t(), nunca embutidos na chave. Placeholder por posição, e não
# %s do printf, porque texto de erro real às vezes carrega um % de verdade
# (porcentagem, encoding de URL) — com {N} isso nunca precisa de escape.
# A tabela só é montada em bash >= 4.4. Em 4.2 (CentOS 7) a atribuição composta
# recusa toda chave que começa com "[" ou contém "[…]" ("bad array subscript"):
# a tabela sairia furada e com erros no terminal. Medido com bash:4.2 (falha),
# 4.4, 5.0, 5.1 e 5.2 (carregam); 4.3 não foi testado, e 4.4 é o piso medido.
# Sem tabela, t() devolve a própria chave em português — o comportamento que
# esse bash sempre teve — e perguntar_idioma_cli não oferece o espanhol.
# I18N_BASH_MINIMO (major*100+minor) existe para os testes simularem bash antigo.
_I18N_TABELA=0
if [ $((BASH_VERSINFO[0] * 100 + BASH_VERSINFO[1])) -ge "${I18N_BASH_MINIMO:-404}" ]; then
_I18N_TABELA=1
declare -A _ES=(
  ["Este servidor usa arquitetura '{1}', mas o DeskcommCRM não publica imagens para ela (linux/amd64 e linux/arm64 estão disponíveis)."]="Este servidor usa arquitectura '{1}', pero DeskcommCRM no publica imágenes para ella (linux/amd64 y linux/arm64 están disponibles)."
  ["  Use uma VPS x86_64/amd64 ou ARM64/aarch64. Repetir o download não resolve."]="  Usa una VPS x86_64/amd64 o ARM64/aarch64. Repetir la descarga no soluciona nada."
  ["Este servidor usa arquitetura '{1}', e as imagens publicadas do DeskcommCRM são linux/amd64 e linux/arm64."]="Este servidor usa arquitectura '{1}', y las imágenes publicadas de DeskcommCRM son linux/amd64 y linux/arm64."
  ["  (WAHA trocado para a variante oficial ARM64: {1})"]="  (WAHA cambiado a la variante oficial ARM64: {1})"
  ["  ⚠ Só uma das duas chaves dos avisos com o app fechado (VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY) está no .env. Não gerei a outra, para não quebrar o par."]="  ⚠ Solo una de las dos claves de los avisos con la app cerrada (VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY) está en el .env. No generé la otra, para no romper el par."
  ["  ⚠ Não criei as chaves dos avisos com o app fechado: não consigo escrever no .env. Confira a permissão do arquivo e rode a atualização de novo."]="  ⚠ No creé las claves de los avisos con la app cerrada: no puedo escribir en el .env. Revisa el permiso del archivo y ejecuta la actualización de nuevo."
  ["    Para o kit gerar um par novo, apague as duas linhas e rode: bash hostgator-setup-kit/update.sh"]="    Para que el kit genere un par nuevo, borra las dos líneas y ejecuta: bash hostgator-setup-kit/update.sh"
  ["  ⚠ Não consegui gerar as chaves dos avisos com o app fechado; o resto segue normal. Para tentar de novo: bash hostgator-setup-kit/update.sh"]="  ⚠ No pude generar las claves de los avisos con la app cerrada; lo demás sigue normal. Para intentarlo de nuevo: bash hostgator-setup-kit/update.sh"
  ["✓ app e worker reiniciados para ligar os avisos com o app fechado"]="✓ app y worker reiniciados para activar los avisos con la app cerrada"
  ["⚠ Criei as chaves dos avisos com o app fechado, mas não consegui reiniciar o app e o worker. Os avisos ligam quando eles reiniciarem, o que acontece sozinho na próxima atualização."]="⚠ Creé las claves de los avisos con la app cerrada, pero no pude reiniciar la app y el worker. Los avisos se activan cuando se reinicien, lo que ocurre solo en la próxima actualización."
  ["✓ chaves dos avisos com o app fechado criadas (uma vez só: não troque, trocar desliga os avisos de todo aparelho já inscrito)"]="✓ claves de los avisos con la app cerrada creadas (una sola vez: no las cambies, cambiarlas apaga los avisos de todo dispositivo ya suscrito)"
  ["Como esta instalação JÁ EXISTE, sigo em frente: as imagens da versão alvo serão construídas nesta própria VPS."]="Como esta instalación YA EXISTE, sigo adelante: las imágenes de la versión destino se construirán en esta misma VPS."
  ["Leva de 15 a 25 minutos. Uma instalação NOVA exige x86_64/amd64 ou ARM64/aarch64 com imagens publicadas."]="Tarda de 15 a 25 minutos. Una instalación NUEVA requiere x86_64/amd64 o ARM64/aarch64 con imágenes publicadas."
  ["  (rede '{1}' criada — é por ela que o Traefik alcança o CRM)"]="  (red '{1}' creada: por ella Traefik llega al CRM)"
  ["A rede Docker '{1}' (a do Nginx Proxy Manager) não existe.
Rode 'docker network ls', identifique a rede do seu NPM (Settings > a que o
contêiner dele já está conectado) e ponha PROXY_NETWORK_NAME=<nome> no .env
antes de tentar de novo."]="La red Docker '{1}' (la del Nginx Proxy Manager) no existe.
Ejecuta 'docker network ls', identifica la red de tu NPM (Settings > la red a
la que su contenedor ya está conectado) y pon PROXY_NETWORK_NAME=<nombre> en
el .env antes de volver a intentarlo."
  ["Não consegui criar a rede Docker '{1}'. O Docker respondeu:
  {2}"]="No pude crear la red Docker '{1}'. Docker respondió:
  {2}"
  ["A rede Docker '{1}' não existe.
Rode 'docker network ls', identifique a rede do seu Traefik e ponha
TRAEFIK_NETWORK=<nome> no .env antes de tentar de novo."]="La red Docker '{1}' no existe.
Ejecuta 'docker network ls', identifica la red de tu Traefik y pon
TRAEFIK_NETWORK=<nombre> en el .env antes de volver a intentarlo."
  ["A rede '{1}' tem driver '{2}', e o app precisa
de uma bridge para o Traefik alcançar o contêiner. Se o seu Traefik roda em modo
host (é o caso quando 'docker ps' não mostra porta publicada nele), APAGUE a linha
TRAEFIK_NETWORK do .env: o kit cria e usa a rede '{3}'.
Senão, rode 'docker network ls' e ponha a bridge certa em TRAEFIK_NETWORK no .env.
Se for uma overlay do Swarm, ela precisa ter sido criada com --attachable —
sem isso um contêiner de compose comum não consegue entrar nela."]="La red '{1}' tiene el driver '{2}', y la app necesita
una bridge para que Traefik alcance el contenedor. Si tu Traefik corre en modo
host (es el caso cuando 'docker ps' no muestra un puerto publicado en él), BORRA
la línea TRAEFIK_NETWORK del .env: el kit crea y usa la red '{3}'.
Si no, ejecuta 'docker network ls' y pon la bridge correcta en TRAEFIK_NETWORK en el .env.
Si es una overlay de Swarm, tiene que haberse creado con --attachable —
sin eso un contenedor de compose común no puede entrar en ella."
  ["REVERSE_PROXY=cloudflared não é suportado no modo single-server, porque o Supabase self-hosted depende do Caddy para publicar as APIs (Auth, REST, Storage...). Use o proxy padrão (Caddy) ou o Cloudflare Tunnel apenas com o Supabase na nuvem."]="REVERSE_PROXY=cloudflared no es compatible con el modo single-server, porque el Supabase self-hosted depende de Caddy para publicar las APIs (Auth, REST, Storage...). Usa el proxy por defecto (Caddy), o el Cloudflare Tunnel solo con el Supabase en la nube."
  ["REVERSE_PROXY=cloudflared exige CLOUDFLARE_TUNNEL_TOKEN no .env.
Crie o túnel em Zero Trust > Networks > Tunnels, copie o token para essa linha
e rode de novo. Em Public Hostnames, aponte o seu domínio para http://app:3000."]="REVERSE_PROXY=cloudflared exige CLOUDFLARE_TUNNEL_TOKEN en el .env.
Crea el túnel en Zero Trust > Networks > Tunnels, copia el token a esa línea
y vuelve a ejecutar. En Public Hostnames, apunta tu dominio a http://app:3000."
  ["✓ Cloudflare Tunnel: o Caddy fica desligado e o cloudflared publica por app:3000"]="✓ Cloudflare Tunnel: Caddy queda apagado y cloudflared publica por app:3000"
  ["  (lembre de bloquear /api/v1/webhooks/waha no WAF da Cloudflare — ver docker-compose.cloudflared.yml)"]="  (recuerda bloquear /api/v1/webhooks/waha en el WAF de Cloudflare — ver docker-compose.cloudflared.yml)"
  ["Pausando o sistema para mexer no banco com segurança."]="Pausando el sistema para modificar la base de datos con seguridad."
  ["⛔ PEÇAS DO BANCO NÃO VOLTARAM depois da atualização:"]="⛔ PARTES DE LA BASE DE DATOS NO VOLVIERON después de la actualización:"
  ["   Enquanto elas estiverem paradas, o CRM não consegue ler nem gravar."]="   Mientras estén detenidas, el CRM no puede leer ni escribir."
  ["   Para subir à mão:  docker start {1}"]="   Para levantarlas a mano:  docker start {1}"
  ["   O CRM segue PARADO de propósito. Resolva as regras antes de subir."]="   El CRM sigue DETENIDO a propósito. Resuelve las reglas antes de levantarlo."
  ["Modo single-server sem {1}/.env — rode install-single-server.sh."]="Modo single-server sin {1}/.env — ejecuta install-single-server.sh."
  ["Atualizando o Supabase desta VPS ({1} → {2})"]="Actualizando el Supabase de esta VPS ({1} → {2})"
  ["⚠ O Supabase não foi atualizado; segue na versão {1}. A próxima atualização tenta de novo."]="⚠ Supabase no se actualizó; sigue en la versión {1}. La próxima actualización lo vuelve a intentar."
  ["⚠ As imagens prontas desta versão não servem para esta VPS."]="⚠ Las imágenes listas de esta versión no sirven para esta VPS."
  ["  O motivo mais comum é a arquitetura dela ser diferente da das imagens"]="  El motivo más común es que su arquitectura sea distinta de la de las imágenes"
  ["  publicadas: o registro responde que não tem manifest para a arquitetura"]="  publicadas: el registro responde que no tiene manifest para la arquitectura"
  ["  daqui. Não é problema da sua VPS nem do seu acesso."]="  de aquí. No es un problema de tu VPS ni de tu acceso."
  ["  Vou construir as três imagens aqui, do código desta versão."]="  Voy a construir las tres imágenes aquí, a partir del código de esta versión."
  ["  Leva de 15 a 25 minutos e a tela fica sem novidade nesse tempo —"]="  Toma de 15 a 25 minutos y la pantalla no muestra novedades en ese tiempo —"
  ["  não é travamento, pode deixar rodando."]="  no significa que se colgó, puedes dejarlo corriendo."
  ["✖ A construção das imagens aqui falhou (o erro está logo acima)."]="✖ La construcción de las imágenes aquí falló (el error está justo arriba)."
  ["✖ As imagens foram construídas, mas os serviços não subiram."]="✖ Las imágenes se construyeron, pero los servicios no arrancaron."
  ["Não achei {1}. Rode a partir da pasta do projeto."]="No encontré {1}. Ejecuta esto desde la carpeta del proyecto."
  ["Falta o .env (rode install.sh primeiro)."]="Falta el .env (ejecuta install.sh primero)."
  ["• parte do banco não aplicou (disputa com o app no ar ou conexão instável) — aplicando de novo, é seguro (passada {1} de {2}). O que não aplicou:"]="• parte de la base de datos no se aplicó (disputa con la app activa o conexión inestable) — aplicando de nuevo, es seguro (pasada {1} de {2}). Lo que no se aplicó:"
  ["Usuário não encontrado."]="Usuario no encontrado."
  ["⚠ 'crontab' não encontrado — instale o pacote 'cron' e rode de novo pra ativar as automações."]="⚠ No se encontró 'crontab' — instala el paquete 'cron' y vuelve a ejecutar esto para activar las automatizaciones."
  ["⚠ falta INTERNAL_SECRET/INTERNAL_CRON_SECRET — não ativei o cron das automações."]="⚠ Falta INTERNAL_SECRET/INTERNAL_CRON_SECRET — no activé el cron de las automatizaciones."
  ["⚠ falta NEXT_PUBLIC_APP_URL — não ativei o cron das automações."]="⚠ Falta NEXT_PUBLIC_APP_URL — no activé el cron de las automatizaciones."
  ["⚠ não consegui gravar {1} — não ativei o cron das automações."]="⚠ No pude guardar {1} — no activé el cron de las automatizaciones."
  ["✓ automações ativas (vigia do event-log-drain; quem drena é o contêiner scheduler)"]="✓ Automatizaciones activas (vigía del event-log-drain; quien drena es el contenedor scheduler)"
  ["Higienizando eventos pendentes antigos (1ª ativação do cron)"]="Depurando eventos pendientes antiguos (1.ª activación del cron)"
  ["✓ eventos pendentes com mais de 7 dias marcados como concluídos"]="✓ Eventos pendientes con más de 7 días marcados como concluidos"
  ["⚠ não consegui higienizar eventos antigos — confira manualmente a tabela event_log se necessário."]="⚠ No pude depurar eventos antiguos — revisa manualmente la tabla event_log si hace falta."
  ["⚠ não consegui gerar a senha nova das rotinas — tento de novo na próxima atualização."]="⚠ No pude generar la contraseña nueva de las rutinas — lo intento de nuevo en la próxima actualización."
  ["Trocando a senha interna das rotinas (a antiga ficou no log do sistema)"]="Cambiando la contraseña interna de las rutinas (la anterior quedó en el log del sistema)"
  ["⚠ não consegui reiniciar o app com a senha nova — mantive a antiga e tento de novo na próxima atualização."]="⚠ No pude reiniciar la app con la contraseña nueva — mantuve la anterior y lo intento de nuevo en la próxima actualización."
  ["⚠ o app ainda não respondeu depois da troca — a senha nova já está no .env e segue valendo."]="⚠ La app todavía no respondió después del cambio — la contraseña nueva ya está en el .env y sigue vigente."
  ["✓ senha interna das rotinas trocada — a que ficou gravada no log do sistema não abre mais nada"]="✓ Contraseña interna de las rutinas cambiada — la que quedó grabada en el log del sistema ya no abre nada"
  ["  Recomendado (não obrigatório): apagar os logs antigos, onde a senha velha aparece."]="  Recomendado (no obligatorio): borrar los logs antiguos, donde aparece la contraseña anterior."
  ["  Numa VPS Ubuntu/Debian, como root:"]="  En una VPS Ubuntu/Debian, como root:"
  ["⚠ 'crontab' não encontrado — o botão de atualizar pela tela não vai funcionar."]="⚠ No se encontró 'crontab' — el botón de actualizar desde la pantalla no va a funcionar."
  ["⚠ falta INTERNAL_SECRET — não ativei o agente de atualização."]="⚠ Falta INTERNAL_SECRET — no activé el agente de actualización."
  ["⚠ falta NEXT_PUBLIC_APP_URL — não ativei o agente de atualização."]="⚠ Falta NEXT_PUBLIC_APP_URL — no activé el agente de actualización."
  ["✓ atualização pela tela ativa (agente a cada 5 minutos)"]="✓ Actualización desde la pantalla activa (agente cada 5 minutos)"
  ["✓ chave de cifra dos segredos gerada e gravada no .env"]="✓ Clave de cifrado de los secretos generada y guardada en el .env"
  ["✓ chave de cifra ativa no banco (segredos de webhook são guardados cifrados)"]="✓ Clave de cifrado activa en la base de datos (los secretos de webhook se guardan cifrados)"
  ["⚠ não consegui semear a chave de cifra no banco — segredos de webhook não poderão ser salvos até rodar update.sh de novo."]="⚠ No pude sembrar la clave de cifrado en la base de datos — los secretos de webhook no podrán guardarse hasta volver a ejecutar update.sh."
  ["✓ chave de cifra do CPF gerada e gravada no .env"]="✓ Clave de cifrado del CPF generada y guardada en el .env"
  ["✓ chave de cifra do CPF ativa no banco (contato com CPF é salvo cifrado)"]="✓ Clave de cifrado del CPF activa en la base de datos (el contacto con CPF se guarda cifrado)"
  ["⚠ não consegui semear a chave de cifra do CPF no banco — o contato será salvo sem CPF até rodar update.sh de novo."]="⚠ No pude sembrar la clave de cifrado del CPF en la base de datos — el contacto se guardará sin CPF hasta volver a ejecutar update.sh."

  # ── install.sh: banner() e show_recovery() ──────────────────────────────
  ["  Agentes de IA que atendem no WhatsApp, dentro do seu CRM."]="  Agentes de IA que atienden por WhatsApp, dentro de tu CRM."
  ["  Open-source · roda no seu servidor · os dados são seus."]="  Open-source · corre en tu servidor · los datos son tuyos."
  ["A instalação parou. Nada ficou pela metade sem conserto."]="La instalación se detuvo. Nada quedó a medias sin solución."
  ["Como voltar atrás e recomeçar do zero:"]="Cómo volver atrás y empezar de cero:"
  ["apaga a configuração digitada"]="borra la configuración ingresada"
  ["derruba o que subiu"]="derriba lo que se levantó"
  ["começa de novo"]="empieza de nuevo"
  ["apaga o marcador desta instalação"]="borra el marcador de esta instalación"
  ["⚠ Não consegui gravar o marcador desta instalação (arquivo .deskcomm-instalado). O CRM está no ar; numa arquitetura sem imagens publicadas, a atualização pode pedir uma VPS suportada até o marcador existir."]="⚠ No pude escribir el marcador de esta instalación (archivo .deskcomm-instalado). El CRM está en línea; en una arquitectura sin imágenes publicadas, la actualización puede pedir una VPS compatible hasta que exista el marcador."
  ["Se o schema chegou a ser aplicado e você quer o banco limpo de novo,"]="Si el esquema llegó a aplicarse y quieres la base de datos limpia de nuevo,"
  ["abra o Supabase > SQL Editor e rode (ATENÇÃO: apaga todos os dados):"]="abre Supabase > SQL Editor y ejecuta (ATENCIÓN: borra todos los datos):"

  # ── install.sh: validadores (v_domain, v_email, v_hex, v_locale, v_supabase_url, v_sb_key, v_db_url, v_anthropic, v_openrouter) ──
  ["Digite só o domínio, sem https:// — ex.: crm.suaempresa.com.br"]="Escribe solo el dominio, sin https:// — ej.: crm.tuempresa.com.mx"
  ["Digite só o domínio, sem barra nem caminho — ex.: crm.suaempresa.com.br"]="Escribe solo el dominio, sin barra ni ruta — ej.: crm.tuempresa.com.mx"
  ["Isso não parece um domínio (falta o ponto) — ex.: crm.suaempresa.com.br"]="Esto no parece un dominio (falta el punto) — ej.: crm.tuempresa.com.mx"
  ["E-mail inválido — precisa ter @ e um domínio, ex.: voce@suaempresa.com.br"]="Correo inválido — necesita @ y un dominio, ej.: tu@tuempresa.com.mx"
  ["Use um código de cor como #7a5cd6 — cerquilha e 6 dígitos —, ou Enter para a cor do sistema"]="Usa un código de color como #7a5cd6 — numeral y 6 dígitos —, o Enter para el color del sistema"
  ["Escolha 1 (Português) ou 2 (Español) — ou Enter para Português"]="Elige 1 (Português) o 2 (Español) — o Enter para Português"
  ["Cole a URL completa, começando com https:// — ex.: https://abcdefgh.supabase.co"]="Pega la URL completa, empezando con https:// — ej.: https://abcdefgh.supabase.co"
  ["A URL precisa começar com https://. Na nuvem ela fica em Settings > API > Project URL (termina em .supabase.co); num Supabase próprio, é o endereço do seu servidor."]="La URL debe empezar con https://. En la nube está en Settings > API > Project URL (termina en .supabase.co); en un Supabase propio, es la dirección de tu servidor."
  ["O modo single-server exige SUPABASE_INTERNAL_URL com http:// ou https:// para validar o Supabase local."]="El modo single-server requiere SUPABASE_INTERNAL_URL con http:// o https:// para validar el Supabase local."
  ["Não consegui alcançar {1} — confira se o projeto existe, está ativo (projeto pausado não responde) e se o VPS tem internet."]="No pude conectar con {1} — revisa que el proyecto exista, esté activo (un proyecto pausado no responde) y que la VPS tenga internet."
  ["{1} respondeu (HTTP {2}), mas não é o Supabase: o serviço de login dele não atendeu em /auth/v1/verify. Confira o endereço (e a porta, se houver outro painel no servidor)."]="{1} respondió (HTTP {2}), pero no es Supabase: su servicio de login no atendió en /auth/v1/verify. Revisa la dirección (y el puerto, si hay otro panel en el servidor)."
  ["Essa é a chave '{1}', e aqui eu preciso da '{2}'. Em Settings > API elas ficam uma embaixo da outra — confira qual copiou."]="Esa es la clave '{1}', y aquí necesito la '{2}'. En Settings > API están una debajo de la otra — revisa cuál copiaste."
  ["Essa chave é de OUTRO projeto Supabase ({1}), e a URL que você deu é do projeto {2}. Copie as duas do mesmo projeto."]="Esa clave es de OTRO proyecto de Supabase ({1}), y la URL que diste es del proyecto {2}. Copia las dos del mismo proyecto."
  ["Isso não parece uma chave do Supabase (elas começam com 'eyJ' ou 'sb_'). Pegue em Settings > API."]="Esto no parece una clave de Supabase (empiezan con 'eyJ' o 'sb_'). Consíguela en Settings > API."
  ["  ⚠ não consegui checar a chave online (sem resposta do Supabase); sigo com ela."]="  ⚠ no pude comprobar la clave en línea (Supabase no respondió); sigo con ella."
  ["O Supabase recusou essa chave (resposta {1}). Confira se copiou a '{2}' inteira, sem espaço no fim."]="Supabase rechazó esa clave (respuesta {1}). Revisa que hayas copiado la '{2}' completa, sin espacio al final."
  ["Resposta inesperada do Supabase ao testar a chave ({1}). Confira a chave e o projeto."]="Respuesta inesperada de Supabase al probar la clave ({1}). Revisa la clave y el proyecto."
  ["A connection string começa com postgresql:// — copie em Settings > Database > Connection string, modo URI."]="La connection string empieza con postgresql:// — cópiala en Settings > Database > Connection string, modo URI."
  ["Você colou a string com o [YOUR-PASSWORD] no meio — troque isso pela senha do banco (a que você definiu ao criar o projeto)."]="Pegaste la cadena con [YOUR-PASSWORD] en el medio — cambia eso por la contraseña de la base de datos (la que definiste al crear el proyecto)."
  ["Essa é a 'Direct connection' do Supabase — ela só existe em IPv6 e o VPS é IPv4, então nunca conecta."]="Esa es la 'Direct connection' de Supabase — solo existe en IPv6 y la VPS es IPv4, así que nunca conecta."
  ["Volte em Settings > Database e copie a do Session pooler (o host termina em .pooler.supabase.com)."]="Vuelve a Settings > Database y copia la del Session pooler (el host termina en .pooler.supabase.com)."
  ["Essa connection string é do projeto '{1}', mas a URL que você deu é do projeto '{2}'. Precisam ser o mesmo projeto."]="Esa connection string es del proyecto '{1}', pero la URL que diste es del proyecto '{2}'. Tienen que ser el mismo proyecto."
  ["Não consegui conectar no banco. O Postgres respondeu:"]="No pude conectar con la base de datos. Postgres respondió:"
  ["O Postgres recusou o certificado TLS: a cadeia dele não está na trust store desta máquina (SELF_SIGNED_CERT_IN_CHAIN)."]="Postgres rechazó el certificado TLS: su cadena no está en el trust store de esta máquina (SELF_SIGNED_CERT_IN_CHAIN)."
  ["SUPABASE_SSL_ROOT_CERT já está declarada — confira se o arquivo é o prod-ca-2021.crt oficial do Supabase e se o hostname da connection string bate com o certificado."]="SUPABASE_SSL_ROOT_CERT ya está declarada — comprueba que el archivo es el prod-ca-2021.crt oficial de Supabase y que el hostname de la connection string coincide con el certificado."
  ["Declare SUPABASE_SSL_ROOT_CERT no .env, apontando para a CA oficial do Supabase:"]="Declara SUPABASE_SSL_ROOT_CERT en el .env, apuntando a la CA oficial de Supabase:"
  ["Quase sempre é a senha com caractere especial: na URL ela precisa ser codificada."]="Casi siempre es la contraseña con un carácter especial: en la URL debe estar codificada."
  ["Troque  @ por %40   :  por %3A   /  por %2F   ?  por %3F   #  por %23"]="Cambia  @ por %40   :  por %3A   /  por %2F   ?  por %3F   #  por %23"
  ["Senha do banco errada. É a senha do PROJETO (definida ao criá-lo), não a da sua conta Supabase."]="Contraseña de la base de datos incorrecta. Es la contraseña del PROYECTO (definida al crearlo), no la de tu cuenta de Supabase."
  ["Dá pra redefinir em Settings > Database > Reset database password."]="Puedes restablecerla en Settings > Database > Reset database password."
  ["Isso é o problema de IPv6: use a connection string do Session pooler, não a Direct connection."]="Este es el problema de IPv6: usa la connection string del Session pooler, no la Direct connection."
  ["A chave da Anthropic começa com 'sk-ant-'. Pegue em console.anthropic.com > API Keys."]="La clave de Anthropic empieza con 'sk-ant-'. Consíguela en console.anthropic.com > API Keys."
  ["  ⚠ não consegui checar a chave online; sigo com ela."]="  ⚠ no pude comprobar la clave en línea; sigo con ella."
  ["A Anthropic recusou essa chave (401). Confira se está ativa e se copiou inteira."]="Anthropic rechazó esa clave (401). Revisa que esté activa y que la hayas copiado completa."
  ["  ⚠ a Anthropic respondeu {1} ao testar a chave; sigo com ela."]="  ⚠ Anthropic respondió {1} al probar la clave; sigo con ella."
  ["A chave da OpenRouter começa com 'sk-or-'. Pegue em openrouter.ai/keys."]="La clave de OpenRouter empieza con 'sk-or-'. Consíguela en openrouter.ai/keys."
  ["A OpenRouter recusou essa chave (401). Confira se está ativa e se copiou inteira."]="OpenRouter rechazó esa clave (401). Revisa que esté activa y que la hayas copiado completa."
  ["  ⚠ a OpenRouter respondeu {1} ao testar a chave; sigo com ela."]="  ⚠ OpenRouter respondió {1} al probar la clave; sigo con ella."
  ["A chave da OpenAI começa com 'sk-'. Pegue em platform.openai.com > API keys (ou deixe em branco)."]="La clave de OpenAI empieza con 'sk-'. Consíguela en platform.openai.com > API keys (o déjala en blanco)."
  ["A OpenAI recusou essa chave (401). Confira se está ativa e se copiou inteira."]="OpenAI rechazó esa clave (401). Revisa que esté activa y que la hayas copiado completa."
  ["  ⚠ a OpenAI respondeu {1} ao testar a chave; sigo com ela."]="  ⚠ OpenAI respondió {1} al probar la clave; sigo con ella."
  ["Senha muito curta ({1} caracteres). Use pelo menos 8 — é a senha de admin do seu CRM."]="Contraseña muy corta ({1} caracteres). Usa al menos 8 — es la contraseña de admin de tu CRM."

  # ── install.sh: ask_one() — o motor genérico de todas as perguntas ──────
  ["Falta {1} (modo --yes exige .env preenchido)."]="Falta {1} (el modo --yes requiere el .env completo)."
  ["A entrada terminou antes de eu receber {1}. Rode o instalador num terminal interativo."]="La entrada terminó antes de recibir {1}. Ejecuta el instalador en una terminal interactiva."
  ["  Esse campo é obrigatório. (digite 'voltar' para refazer a pergunta anterior)"]="  Este campo es obligatorio. (escribe 'voltar' para rehacer la pregunta anterior)"
  ["  Esse valor parece ter sido colado 2x seguidas (o campo é secreto e não mostra o que você cola). Cole uma vez só."]="  Este valor parece haberse pegado 2 veces seguidas (el campo es secreto y no muestra lo que pegas). Pégalo una sola vez."
  ["  (digite 'voltar' para refazer a pergunta anterior)"]="  (escribe 'voltar' para rehacer la pregunta anterior)"
  ["  ✓ recebido ({1} caracteres)"]="  ✓ recibido ({1} caracteres)"

  # ── install.sh: Fase 1 (Preflight) ───────────────────────────────────────
  ["⚠ Docker não está instalado — é o motor que roda o CRM."]="⚠ Docker no está instalado — es el motor que hace correr al CRM."
  ["  Posso instalar agora? (S/n) "]="  ¿Puedo instalarlo ahora? (S/n) "
  ["  Instalando (get.docker.com — o instalador oficial). Leva 1-2 minutos…"]="  Instalando (get.docker.com — el instalador oficial). Toma 1-2 minutos…"
  ["  Últimas linhas do instalador do Docker:"]="  Últimas líneas del instalador de Docker:"
  ["Não consegui instalar o Docker (log em {1}). Rode 'curl -fsSL https://get.docker.com | sh' e tente de novo."]="No pude instalar Docker (log en {1}). Ejecuta 'curl -fsSL https://get.docker.com | sh' y vuelve a intentarlo."
  ["Docker instalou mas não ficou no PATH. Reabra o terminal e rode de novo."]="Docker se instaló pero no quedó en el PATH. Vuelve a abrir la terminal y ejecuta esto de nuevo."
  ["✓ Docker instalado"]="✓ Docker instalado"
  ["Sem Docker não dá para seguir. Instale com: curl -fsSL https://get.docker.com | sh"]="Sin Docker no se puede continuar. Instálalo con: curl -fsSL https://get.docker.com | sh"
  ["'{1}' não encontrado. Instale antes de continuar."]="No se encontró '{1}'. Instálalo antes de continuar."
  ["'docker compose' (v2) não encontrado."]="No se encontró 'docker compose' (v2)."
  ["O daemon do Docker não está rodando (ou seu usuário não tem permissão)."]="El daemon de Docker no está corriendo (o tu usuario no tiene permiso)."
  ["✓ docker, git, openssl, curl ok"]="✓ docker, git, openssl, curl ok"
  ["⚠ Este servidor tem ~{1}MB de RAM. O CRM sobe, mas fica no limite:"]="⚠ Este servidor tiene ~{1}MB de RAM. El CRM arranca, pero queda al límite:"
  ["  são 7 contêineres e o WhatsApp usa ~150MB por número conectado."]="  son 7 contenedores, y WhatsApp usa ~150MB por número conectado."
  ["  Adicione swap antes de operar — ver docs/runbooks/waha-hostgator.md."]="  Agrega swap antes de operar — consulta docs/runbooks/waha-hostgator.md."
  ["✓ rodando dentro do repositório"]="✓ corriendo dentro del repositorio"
  ["✓ repositório em ./{1}"]="✓ repositorio en ./{1}"
  ["Clonando {1} ..."]="Clonando {1} ..."
  ["Instalação interrompida para não derrubar o CRM que já está no ar nesta VPS."]="Instalación interrumpida para no derribar el CRM que ya está activo en esta VPS."
  ["✓ .env existente carregado"]="✓ .env existente cargado"
  ["✓ retomando: {1} resposta(s) guardadas da tentativa anterior"]="✓ retomando: {1} respuesta(s) guardadas del intento anterior"
  ["  (para responder tudo de novo do zero: rm {1})"]="  (para responder todo de nuevo desde cero: rm {1})"
  ["  (o token do Supabase é de conta e nunca entra no rascunho: ele é perguntado de novo. Enter pula)"]="  (el token de Supabase es de cuenta y nunca entra en el borrador: se vuelve a preguntar. Enter lo salta)"
  ["  (as portas 80/443 já estão com esta instalação — seguindo)"]="  (los puertos 80/443 ya están con esta instalación — continuando)"

  # ── install.sh: detección de proxy (Traefik en modo host, puertos ocupados) ──
  ["imagem"]="imagen"
  ["⚠ As portas {1} estão ocupadas, mas NENHUM contêiner as publica."]="⚠ Los puertos {1} están ocupados, pero NINGÚN contenedor los publica."
  ["  O único Traefik em modo host aqui é '{1}'{2}."]="  El único Traefik en modo host aquí es '{1}'{2}."
  ["  O único Traefik em modo host aqui é '{1}'{2},"]="  El único Traefik en modo host aquí es '{1}'{2},"
  ["  Em modo host o Docker não mostra as portas, então não consigo PROVAR que é ele"]="  En modo host, Docker no muestra los puertos, así que no puedo PROBAR que sea él"
  ["  quem atende o seu domínio — poderia ser um nginx/apache instalado no servidor."]="  quien atiende tu dominio — podría ser un nginx/apache instalado en el servidor."
  ["  Se for ele, o CRM sai publicado por ele e tudo funciona."]="  Si es él, el CRM queda publicado por él y todo funciona."
  ["  Se não for, o site vai subir e não responder — sem erro nenhum na tela."]="  Si no lo es, el sitio va a arrancar y no responderá — sin ningún error en pantalla."
  ["  É o '{1}' que atende o seu site? (s/N) "]="  ¿Es '{1}' quien atiende tu sitio? (s/N) "
  ["Ok, não vou arriscar. Descubra quem está com as portas 80/443 (ex.: 'ss -ltnp | grep :80')
e, se for mesmo um Traefik, ponha REVERSE_PROXY=traefik no .env e rode de novo."]="Ok, no voy a arriesgarme. Descubre quién tiene los puertos 80/443 (ej.: 'ss -ltnp | grep :80')
y, si de verdad es un Traefik, pon REVERSE_PROXY=traefik en el .env y vuelve a ejecutar esto."
  ["✖ As portas {1} estão ocupadas, mas NENHUM contêiner as publica."]="✖ Los puertos {1} están ocupados, pero NINGÚN contenedor los publica."
  ["  e em modo host o Docker não mostra porta — não dá para provar que é ele quem atende."]="  y en modo host Docker no muestra puertos — no se puede probar que sea él quien atiende."
  ["  Publicar o CRM atrás do proxy errado instala 'com sucesso' um site que não responde,"]="  Publicar el CRM detrás del proxy equivocado instala 'con éxito' un sitio que no responde,"
  ["  então em modo --yes eu paro aqui em vez de chutar."]="  así que en modo --yes me detengo aquí en vez de adivinar."
  ["  É esse Traefik mesmo? Ponha no .env e rode de novo:"]="  ¿Es realmente ese Traefik? Ponlo en el .env y vuelve a ejecutar esto:"
  ["  Não é? Confira quem está com as portas: ss -ltnp | grep -E ':80|:443'"]="  ¿No lo es? Revisa quién tiene los puertos: ss -ltnp | grep -E ':80|:443'"
  ["Não consigo identificar com certeza o dono das portas {1} em modo --yes."]="No puedo identificar con certeza quién tiene los puertos {1} en modo --yes."
  ["⚠ Detectei um Traefik já rodando neste VPS (contêiner '{1}', ocupando 80/443)."]="⚠ Detecté un Traefik ya corriendo en esta VPS (contenedor '{1}', ocupando 80/443)."
  ["  Vou publicar o CRM através dele em vez de subir um proxy próprio —"]="  Voy a publicar el CRM a través de él en vez de levantar un proxy propio —"
  ["  desligar o Traefik quebraria o que a sua hospedagem instalou."]="  apagar el Traefik rompería lo que tu hosting instaló."
  ["✖ Já existe um DeskcommCRM NO AR nesta VPS, instalado em {1}."]="✖ Ya existe un DeskcommCRM ACTIVO en esta VPS, instalado en {1}."
  ["  Esta pasta ({1}) é outra cópia do repo. As duas se chamam"]="  Esta carpeta ({1}) es otra copia del repo. Las dos se llaman"
  ["  DeskcommCRM, então o Docker dá às duas o MESMO nome de projeto"]="  DeskcommCRM, así que Docker les da a ambas el MISMO nombre de proyecto"
  ["  ('{1}') — e instalar aqui recriaria os contêineres daquela."]="  ('{1}') — e instalar aquí recrearía los contenedores de aquella."
  ["  Na prática: o CRM que está no ar passaria a rodar com o .env DESTA pasta"]="  En la práctica: el CRM que está activo pasaría a correr con el .env de ESTA carpeta"
  ["  (outro banco, outras chaves), e as conexões de WhatsApp cairiam."]="  (otra base de datos, otras claves), y las conexiones de WhatsApp se caerían."
  ["  Quer atualizar o que já existe? Use aquela pasta:"]="  ¿Quieres actualizar lo que ya existe? Usa aquella carpeta:"
  ["  Quer mesmo uma SEGUNDA instalação nesta VPS? Ela precisa de nome de"]="  ¿De verdad quieres una SEGUNDA instalación en esta VPS? Necesita nombre de"
  ["  projeto e domínio próprios — ponha no .env desta pasta, antes de rodar:"]="  proyecto y dominio propios — ponlos en el .env de esta carpeta, antes de ejecutar:"
  ["Instalação interrompida para não derrubar o DeskcommCRM que está no ar em {1}."]="Instalación interrumpida para no derribar el DeskcommCRM que está activo en {1}."
  ["✖ As portas {1} já estão ocupadas {2}."]="✖ Los puertos {1} ya están ocupados {2}."
  ["✖ A porta {1} já está ocupada {2}."]="✖ El puerto {1} ya está ocupado {2}."
  ["  O CRM precisa dessas duas portas para publicar o site com HTTPS. Subir um"]="  El CRM necesita esos dos puertos para publicar el sitio con HTTPS. Levantar un"
  ["  segundo proxy nelas não funciona: o Docker recusa e a instalação para."]="  segundo proxy en ellos no funciona: Docker lo rechaza y la instalación se detiene."
  ["  Como resolver, na ordem do mais provável:"]="  Cómo resolverlo, en orden de lo más probable:"
  ["  1. Já é outro DeskcommCRM neste servidor? Então use aquele — entre na"]="  1. ¿Ya es otro DeskcommCRM en este servidor? Entonces usa aquel — entra en"
  ["     pasta dele e rode: bash hostgator-setup-kit/update.sh"]="     su carpeta y ejecuta: bash hostgator-setup-kit/update.sh"
  ["  2. Não usa mais o que está ocupando? Desligue e rode este instalador de novo:"]="  2. ¿Ya no usas lo que lo está ocupando? Apágalo y vuelve a ejecutar este instalador:"
  ["       docker stop {1}"]="       docker stop {1}"
  ["  3. Quer manter os dois no ar? Aí o CRM tem de sair por um proxy só, e isso"]="  3. ¿Quieres mantener los dos activos? Entonces el CRM tiene que salir por un solo proxy, y eso"
  ["     é configuração manual — o kit automatiza esse caminho apenas para"]="     es configuración manual — el kit automatiza ese camino solo para"
  ["     Traefik (ponha REVERSE_PROXY=traefik no .env)."]="     Traefik (pon REVERSE_PROXY=traefik en el .env)."
  ["Libere as portas {1} (ou use a instalação que já existe) e rode de novo."]="Libera los puertos {1} (o usa la instalación que ya existe) y vuelve a ejecutar esto."
  ["Libere a porta {1} (ou use a instalação que já existe) e rode de novo."]="Libera el puerto {1} (o usa la instalación que ya existe) y vuelve a ejecutar esto."

  # ── install.sh: Supabase automático + selección de proveedor de IA ─────────
  ["Criando o projeto Supabase automaticamente"]="Creando el proyecto de Supabase automáticamente"
  ["Não consegui criar o projeto Supabase. Crie no painel e rode de novo sem SUPABASE_ACCESS_TOKEN."]="No pude crear el proyecto de Supabase. Créalo en el panel y vuelve a ejecutar esto sin SUPABASE_ACCESS_TOKEN."
  ["O provisionamento não devolveu as 4 credenciais. Crie o projeto no painel e rode de novo sem SUPABASE_ACCESS_TOKEN."]="El aprovisionamiento no devolvió las 4 credenciales. Crea el proyecto en el panel y vuelve a ejecutar esto sin SUPABASE_ACCESS_TOKEN."
  ["✓ Supabase pronto — as 4 credenciais entraram sozinhas"]="✓ Supabase listo — las 4 credenciales se completaron solas"
  ["Qual inteligência artificial vai atender seus clientes?"]="¿Qué inteligencia artificial va a atender a tus clientes?"
  ["[1] OpenRouter  — uma chave, centenas de modelos de vários fabricantes."]="[1] OpenRouter  — una clave, cientos de modelos de varios fabricantes."
  ["O caminho mais simples para experimentar. (openrouter.ai/keys)"]="El camino más simple para experimentar. (openrouter.ai/keys)"
  ["[2] Anthropic   — o Claude. É o que melhor segue instruções longas e usa"]="[2] Anthropic   — Claude. Es el que mejor sigue instrucciones largas y usa"
  ["as ferramentas do CRM. (console.anthropic.com)"]="las herramientas del CRM. (console.anthropic.com)"
  ["[3] OpenAI      — o GPT. (platform.openai.com/api-keys)"]="[3] OpenAI      — GPT. (platform.openai.com/api-keys)"
  ["Dá para trocar depois, e por parte do sistema, em Agente de IA → Provedores."]="Puedes cambiarlo después, y elegir uno distinto para cada parte del sistema, en Agente de IA → Proveedores."
  ["Escolha (Enter = {1}): "]="Elige (Enter = {1}): "
  ["Digite 1, 2 ou 3."]="Escribe 1, 2 o 3."
  ["pelo contêiner '{1}'{2}"]="por el contenedor '{1}'{2}"
  ["por um programa do próprio servidor"]="por un programa del propio servidor"

  # ── install.sh: versión objetivo (canal stable/latest) ──────────────────
  ["⚠ A versão {1} ainda não tem as três imagens publicadas."]="⚠ La versión {1} todavía no tiene las tres imágenes publicadas."
  ["mais recente"]="más reciente"
  ["  Instalando pelo canal 'stable' (a última versão completa)."]="  Instalando por el canal 'stable' (la última versión completa)."
  ["⚠ As imagens do worker e do agendador ainda não estão publicadas."]="⚠ Las imágenes del worker y del agendador todavía no están publicadas."
  ["  Elas serão construídas neste servidor — leva alguns minutos a mais."]="  Se van a construir en este servidor — toma algunos minutos más."
  ["  Rode 'bash hostgator-setup-kit/update.sh' quando a próxima versão sair."]="  Ejecuta 'bash hostgator-setup-kit/update.sh' cuando salga la próxima versión."
  ["⚠ Não consegui descobrir a última versão publicada (rede?)."]="⚠ No pude averiguar la última versión publicada (¿red?)."
  ["  Instalando pelo canal 'latest'. Depois rode: bash hostgator-setup-kit/update.sh"]="  Instalando por el canal 'latest'. Después ejecuta: bash hostgator-setup-kit/update.sh"
  ["✖ Não há release numérica completa para ARM64, ou a WAHA escolhida não oferece ARM64."]="✖ No hay una release numérica completa para ARM64, o la WAHA elegida no ofrece ARM64."
  ["  Confira registry, visibilidade das quatro imagens e WAHA_IMAGE; depois repita."]="  Revisa el registry, la visibilidad de las cuatro imágenes y WAHA_IMAGE; después repite."

  # ── install.sh: FIELDS[] — los prompts de la entrevista, vía field_at() ──
  ["Domínio do CRM (ex: crm.suaempresa.com.br)"]="Dominio del CRM (ej: crm.tuempresa.com.mx)"
  ["Seu e-mail (avisos de SSL)"]="Tu correo (avisos de SSL)"
  ["Imagem Docker do app"]="Imagen Docker de la app"
  ["Supabase Project URL (Settings > API)"]="Supabase Project URL (Settings > API)"
  ["Supabase anon key (Settings > API)"]="Supabase anon key (Settings > API)"
  ["Supabase service_role key (Settings > API)"]="Supabase service_role key (Settings > API)"
  ["Supabase connection string — Session pooler, modo URI (Settings > Database)"]="Supabase connection string — Session pooler, modo URI (Settings > Database)"
  ["Token de acesso do Supabase — configura os links de e-mail (supabase.com/dashboard/account/tokens). NÃO fica salvo. Enter pula"]="Token de acceso de Supabase — configura los enlaces de correo (supabase.com/dashboard/account/tokens). NO se guarda. Enter lo salta"
  ["Chave da OpenRouter — a IA que atende (openrouter.ai/keys; Enter pula: dá para cadastrar depois pela tela, em IA › Credenciais)"]="Clave de OpenRouter — la IA que atiende (openrouter.ai/keys; Enter la salta: puedes registrarla después desde la pantalla, en IA › Credenciales)"
  ["Chave da OpenAI — a IA que atende (platform.openai.com/api-keys; Enter pula: dá para cadastrar depois pela tela, em IA › Credenciais)"]="Clave de OpenAI — la IA que atiende (platform.openai.com/api-keys; Enter la salta: puedes registrarla después desde la pantalla, en IA › Credenciales)"
  ["Chave da Anthropic — a IA que atende (console.anthropic.com; Enter pula: dá para cadastrar depois pela tela, em IA › Credenciais)"]="Clave de Anthropic — la IA que atiende (console.anthropic.com; Enter la salta: puedes registrarla después desde la pantalla, en IA › Credenciales)"
  ["Chave da OpenAI — para ouvir áudios; a base de conhecimento aceita OpenRouter (Enter pula: dá para cadastrar depois pela tela, em IA › Credenciais)"]="Clave de OpenAI — para escuchar audios; la base de conocimiento acepta OpenRouter (Enter la salta: puedes registrarla después desde la pantalla, en IA › Credenciales)"
  ["E-mail do primeiro admin (dono)"]="Correo del primer admin (dueño)"
  ["Senha do primeiro admin (mínimo 8 caracteres)"]="Contraseña del primer admin (mínimo 8 caracteres)"
  ["Nome que aparece na interface (Enter para o padrão)"]="Nombre que aparece en la interfaz (Enter para el predeterminado)"
  ["Idioma do sistema — 1) Português  2) Español (Enter = Español)"]="Idioma del sistema — 1) Português  2) Español (Enter = Español)"
  ["Cor da sua marca em hex, ex.: #7a5cd6 (Enter usa a cor do sistema)"]="Color de tu marca en hex, ej.: #7a5cd6 (Enter usa el color del sistema)"
  ["E-mail de suporte que SEUS clientes veem (Enter pula)"]="Correo de soporte que ven TUS clientes (Enter lo salta)"
  ["Chave da Resend — envia convite e e-mail de LGPD (resend.com/api-keys; Enter pula: dá para configurar depois, em Admin → E-mail)"]="Clave de Resend — envía invitación y correo de LGPD (resend.com/api-keys; Enter la salta: puedes configurarlo después, en Admin → E-mail)"
  ["Remetente dos e-mails, de um domínio verificado na Resend (Enter pula)"]="Remitente de los correos, de un dominio verificado en Resend (Enter lo salta)"

  # ── install.sh: entrevista y pantalla de confirmación ────────────────────
  ["Dica: em qualquer pergunta, digite 'voltar' para refazer a anterior."]="Consejo: en cualquier pregunta, escribe 'voltar' para rehacer la anterior."
  ["A chave da OpenAI é opcional, mas sem ela a IA não ouve áudio nem consulta a base de conhecimento."]="La clave de OpenAI es opcional, pero sin ella la IA no escucha audio ni consulta la base de conocimiento."
  ["  Essa já é a primeira pergunta."]="  Esa ya es la primera pregunta."
  ["Confira antes de eu escrever a configuração:"]="Revisa antes de que escriba la configuración:"
  ["(vazio)"]="(vacío)"
  ["Está tudo certo? (Enter = continuar / número = corrigir): "]="¿Está todo bien? (Enter = continuar / número = corregir): "
  ["Digite o número do item que quer corrigir, ou Enter para continuar."]="Escribe el número del ítem que quieres corregir, o Enter para continuar."
  ["Número fora da lista."]="Número fuera de la lista."
  ["✖ {1} inválido:"]="✖ {1} inválido:"
  ["Corrija o .env e rode de novo."]="Corrige el .env y vuelve a ejecutar esto."
  ["✓ segredos prontos"]="✓ secretos listos"

  # ── install.sh: red del Traefik, telemetría, escritura del .env ─────────
  ["  (o Traefik roda em modo host, então o CRM publica numa rede própria: {1})"]="  (Traefik corre en modo host, así que el CRM publica en una red propia: {1})"
  ["O seu Traefik está em mais de uma rede Docker ({1}) e não sei por qual ele alcança os sites.
Ponha TRAEFIK_NETWORK=<nome> no .env com a rede certa antes de tentar de novo."]="Tu Traefik está en más de una red Docker ({1}) y no sé por cuál llega a los sitios.
Pon TRAEFIK_NETWORK=<nombre> en el .env con la red correcta antes de volver a intentarlo."
  ["Não consegui descobrir a rede Docker do seu Traefik. Rode 'docker network ls',
identifique a rede dele e ponha TRAEFIK_NETWORK=<nome> no .env antes de tentar de novo."]="No pude averiguar la red Docker de tu Traefik. Ejecuta 'docker network ls',
identifica su red y pon TRAEFIK_NETWORK=<nombre> en el .env antes de volver a intentarlo."
  ["  (entrypoints do seu Traefik: {1} para HTTP, {2} para HTTPS)"]="  (entrypoints de tu Traefik: {1} para HTTP, {2} para HTTPS)"
  ["Telemetria de erros (opcional)"]="Telemetría de errores (opcional)"
  ["Podemos receber os relatórios de ERRO desta instalação (stack trace) para"]="Podemos recibir los reportes de ERROR de esta instalación (stack trace) para"
  ["corrigir bugs que afetam todo mundo. CPF, telefone e e-mail são substituídos,"]="corregir errores que afectan a todos. El CPF, teléfono y correo se sustituyen,"
  ["cabeçalhos sensíveis removidos e tokens de webhook/convite redigidos da URL."]="se quitan los encabezados sensibles y se redactan los tokens de webhook/invitación de la URL."
  ["NÃO enviamos rastreamento de performance nem replay de sessão."]="NO enviamos rastreo de rendimiento ni repetición de sesión."
  ["Seus dados de clientes, conversas e banco NUNCA saem daqui."]="Tus datos de clientes, conversaciones y base de datos NUNCA salen de aquí."
  ["Você pode mudar depois no .env, a qualquer momento."]="Puedes cambiarlo después en el .env, en cualquier momento."
  ["  Enviar relatórios de erro anonimizados? (s/N) "]="  ¿Enviar reportes de error anonimizados? (s/N) "
  ["✓ Telemetria de erros ligada — obrigado, isso ajuda o projeto."]="✓ Telemetría de errores activada — gracias, esto ayuda al proyecto."
  ["✓ Telemetria desligada — nada será enviado."]="✓ Telemetría desactivada — no se enviará nada."
  ["Escrevendo .env"]="Escribiendo .env"
  ["→ preservando {1} variável(is) que você acrescentou à mão"]="→ preservando {1} variable(s) que agregaste a mano"
  ["⚠ APP_IMAGE está pinado por digest."]="⚠ APP_IMAGE está fijado por digest."
  ["  O worker e o scheduler ficam em 'stable' — ajuste WORKER_IMAGE/SCHEDULER_IMAGE"]="  El worker y el scheduler quedan en 'stable' — ajusta WORKER_IMAGE/SCHEDULER_IMAGE"
  ["  no .env se você precisa deles num digest específico também."]="  en el .env si también los necesitas en un digest específico."

  # ── install.sh: escritura del .env (fin) y verificación de DNS ───────────
  ["✓ .env escrito (permissão 600)"]="✓ .env escrito (permiso 600)"
  ["Conferindo DNS de {1}"]="Revisando el DNS de {1}"
  ["✓ {1} → {2} (aponta pra este VPS)"]="✓ {1} → {2} (apunta a esta VPS)"
  ["⚠ {1} resolve para '{2}' e o IP deste VPS é '{3}'."]="⚠ {1} resuelve a '{2}' y el IP de esta VPS es '{3}'."
  ["nada"]="nada"
  ["desconhecido"]="desconocido"
  ["  O SSL (Let's Encrypt) só será emitido quando o A-record apontar pra cá."]="  El SSL (Let's Encrypt) solo se emitirá cuando el registro A apunte hacia aquí."
  ["  No painel do seu domínio, crie um registro A apontando {1}"]="  En el panel de tu dominio, crea un registro A que apunte {1}"
  ["  para {1}. Costuma valer em poucos minutos."]="  hacia {1}. Suele tardar solo unos minutos en aplicarse."
  ["o IP deste servidor"]="el IP de este servidor"
  ["  Enter = conferir de novo"]="  Enter = revisar de nuevo"
  ["  c     = continuar assim mesmo (o site sobe sem cadeado até o DNS valer)"]="  c     = continuar de todas formas (el sitio arranca sin candado hasta que el DNS surta efecto)"
  ["  s     = sair e voltar depois (o que você já respondeu fica guardado)"]="  s     = salir y volver después (lo que ya respondiste queda guardado)"
  ["  Seguindo sem o DNS pronto — lembre de apontar o A-record."]="  Continuando sin el DNS listo — recuerda apuntar el registro A."
  ["Ajuste o A-record de {1} para {2} e rode o instalador de novo."]="Ajusta el registro A de {1} hacia {2} y vuelve a ejecutar el instalador."
  ["✓ {1} → {2} (agora aponta pra este VPS)"]="✓ {1} → {2} (ahora apunta a esta VPS)"
  ["  Ainda não propagou. Dá pra esperar e tentar de novo."]="  Todavía no se propagó. Puedes esperar y volver a intentarlo."
  ["Aplicando o schema no Supabase (baseline.sql)"]="Aplicando el esquema en Supabase (baseline.sql)"

  # ── install.sh: aplicación del baseline.sql ──────────────────────────────
  ["✓ extensões (vector, citext, pg_trgm) habilitadas no public"]="✓ extensiones (vector, citext, pg_trgm) habilitadas en public"
  ["⚠ não consegui habilitar as extensões — o schema pode falhar abaixo."]="⚠ no pude habilitar las extensiones — el esquema puede fallar más abajo."
  ["  Supabase próprio? Criar extensão exige o dono do banco: rode de novo com"]="  ¿Supabase propio? Crear una extensión requiere ser dueño de la base de datos: vuelve a ejecutar esto con"
  ["• schema já existe — re-aplicando em modo update (erros 'já existe' são esperados e ficam no log)"]="• el esquema ya existe — reaplicando en modo actualización (errores 'ya existe' son esperados y quedan en el log)"
  ["✓ schema re-aplicado (apêndice de migrations incluído)"]="✓ esquema reaplicado (apéndice de migrations incluido)"
  ["⚠ Erros no banco que NÃO são os esperados (log completo: {1}):"]="⚠ Errores en la base de datos que NO son los esperados (log completo: {1}):"
  ["✓ schema aplicado (log: {1})"]="✓ esquema aplicado (log: {1})"
  ["baseline falhou num banco NOVO — o schema ficaria incompleto (sem RLS). Log completo: {1}
     Se o erro fala em permissão: o baseline exige o DONO do banco. Num Supabase próprio,
     rode de novo com SUPABASE_DB_ADMIN_URL='postgresql://<dono>:<senha>@<host>:5432/postgres'
     — ela roda só o schema e NÃO é gravada no .env dos contêineres."]="el baseline falló en una base de datos NUEVA — el esquema quedaría incompleto (sin RLS). Log completo: {1}
     Si el error menciona permisos: el baseline requiere ser el DUEÑO de la base de datos. En un Supabase propio,
     vuelve a ejecutar esto con SUPABASE_DB_ADMIN_URL='postgresql://<dueño>:<contraseña>@<host>:5432/postgres'
     — esa cadena solo aplica el esquema y NO se guarda en el .env de los contenedores."
  ["✓ verificação: {1} tabelas no schema public"]="✓ verificación: {1} tablas en el schema public"
  ["⚠ verificação: só {1} tabelas no schema public — confira {2}"]="⚠ verificación: solo {1} tablas en el schema public — revisa {2}"
  ["⚠ supabase/baseline.sql não encontrado — pulei (aplique o schema manualmente)."]="⚠ no se encontró supabase/baseline.sql — lo salté (aplica el esquema manualmente)."

  # ── install.sh: pendencia_dos_emails() — Supabase en la nube ─────────────
  ["FALTA UM PASSO, e ele é no painel do Supabase"]="FALTA UN PASO, y es en el panel de Supabase"
  ["Os e-mails de acesso (esqueci minha senha, confirmação de cadastro e"]="Los correos de acceso (olvidé mi contraseña, confirmación de registro y"
  ["aceite de convite) ainda não levam para este app. Sem este passo,"]="aceptación de invitación) todavía no llevan a esta app. Sin este paso,"
  ["ninguém consegue redefinir a própria senha."]="nadie puede restablecer su propia contraseña."
  ["O que o passo automático encontrou:"]="Lo que encontró el paso automático:"
  ["Em https://supabase.com/dashboard → seu projeto → Authentication →"]="En https://supabase.com/dashboard → tu proyecto → Authentication →"
  ["URL Configuration, preencha:"]="URL Configuration, completa:"
  ["Depois é só salvar — não precisa reiniciar nada aqui."]="Después solo guarda — no hace falta reiniciar nada aquí."
  ["Para o instalador fazer isso sozinho da próxima vez, rode"]="Para que el instalador haga esto solo la próxima vez, ejecuta"
  ["\`bash hostgator-setup-kit/install.sh\` de novo e informe o token de"]="\`bash hostgator-setup-kit/install.sh\` de nuevo e indica el token de"
  ["acesso quando ele perguntar (supabase.com/dashboard/account/tokens)."]="acceso cuando lo pida (supabase.com/dashboard/account/tokens)."

  # ── install.sh: pendencia_dos_emails_proprio() — Supabase self-hosted ───
  ["FALTA UM PASSO, no SEU Supabase"]="FALTA UN PASO, en TU Supabase"
  ["Os e-mails de acesso (confirmar cadastro e redefinir senha) ainda saem no"]="Los correos de acceso (confirmar registro y restablecer contraseña) todavía salen con la"
  ["modelo padrão do GoTrue. O link desse modelo NÃO fecha a sessão quando o"]="plantilla predeterminada de GoTrue. El enlace de esa plantilla NO cierra la sesión cuando el"
  ["clique vem do webmail — a conta é confirmada e a pessoa entra sem"]="clic viene del webmail — la cuenta se confirma y la persona entra sin"
  ["organização e sem menu."]="organización y sin menú."
  ["Como o seu Supabase é próprio, não há painel na nuvem nem API para isto:"]="Como tu Supabase es propio, no hay panel en la nube ni API para esto:"
  ["a configuração é por variável de ambiente do serviço \`auth\` (GoTrue)."]="la configuración es por variable de entorno del servicio \`auth\` (GoTrue)."
  ["Acrescente ao compose DELE — não a este:"]="Agrégalo al compose DE ÉL — no a este:"
  ["Tem de ser URL http(s)."]="Tiene que ser una URL http(s)."
  ["O GoTrue cola no fim do SITE_URL tudo o que não"]="GoTrue pega al final del SITE_URL todo lo que no"
  ["começa com \`http\` e busca por HTTP — um caminho de arquivo faz o cliente"]="empiece con \`http\` y lo busca por HTTP — una ruta de archivo hace que el cliente"
  ["receber a tela de login dentro do e-mail."]="reciba la pantalla de inicio de sesión dentro del correo."
  ["Depois reinicie só o auth do seu Supabase e confira aqui com:"]="Después reinicia solo el auth de tu Supabase y revísalo aquí con:"

  # ── install.sh: pendencia_da_ia() ────────────────────────────────────────
  ["A IA ainda não atende — falta cadastrar a chave"]="La IA todavía no atiende — falta registrar la clave"
  ["Você deixou a chave de IA para depois, e o CRM está no ar sem ela. O que"]="Dejaste la clave de IA para después, y el CRM está activo sin ella. Lo que"
  ["ainda não funciona é o agente: ele responde quando uma credencial existir."]="todavía no funciona es el agente: responderá en cuanto exista una credencial."
  ["Quando tiver a chave da {1}, cadastre em:"]="Cuando tengas la clave de {1}, regístrala en:"
  ["A chave fica CIFRADA no banco — não precisa mexer no .env nem reiniciar nada."]="La clave queda CIFRADA en la base de datos — no hace falta tocar el .env ni reiniciar nada."

  # ── install.sh: pendencia_do_email() ─────────────────────────────────────
  ["O envio de e-mail ainda não funciona"]="El envío de correo todavía no funciona"
  ["Você deixou a chave da Resend para depois e não preencheu um SMTP. O CRM"]="Dejaste la clave de Resend para después y no completaste un SMTP. El CRM"
  ["está no ar; o que não sai é o convite para a equipe e o e-mail com o PDF"]="está activo; lo que no sale es la invitación para el equipo y el correo con el PDF"
  ["de LGPD."]="de LGPD."
  ["Para ligar, cadastre em Admin → E-mail o servidor SMTP próprio ou o"]="Para activarlo, registra en Admin → E-mail el servidor SMTP propio o el"
  ["serviço externo (Resend). O que a tela salva fica CIFRADO no banco e"]="servicio externo (Resend). Lo que la pantalla guarda queda CIFRADO en la base de datos y"
  ["prevalece sobre o .env."]="prevalece sobre el .env."
  ["No SEU Supabase, os e-mails de acesso (senha, cadastro) também saem pelo"]="En TU Supabase, los correos de acceso (contraseña, registro) también salen por el"
  ["SMTP do CRM. Depois de salvar na tela, rode:"]="SMTP del CRM. Después de guardar en la pantalla, ejecuta:"

  # ── install.sh: creación del admin, arranque de la stack, healthcheck ───
  ["✓ dono criado e promovido a super-admin"]="✓ dueño creado y promovido a super-admin"
  ["Não consegui promover o admin. Confira a service_role key, a URL e a connection string do Supabase.
     Este passo lê auth.users e escreve em public: num Supabase próprio ele precisa do dono do
     banco — declare SUPABASE_DB_ADMIN_URL e rode de novo."]="No pude promover al admin. Revisa la service_role key, la URL y la connection string de Supabase.
     Este paso lee auth.users y escribe en public: en un Supabase propio necesita ser el dueño de la
     base de datos — declara SUPABASE_DB_ADMIN_URL y vuelve a ejecutar esto."
  ["Colocando o CRM no ar"]="Poniendo el CRM en línea"
  ["Puxando a imagem e subindo os serviços"]="Descargando la imagen y levantando los servicios"
  ["⚠ Não consegui puxar todas as imagens do registro."]="⚠ No pude descargar todas las imágenes del registro."
  ["  Sigo assim mesmo: o que faltar é construído aqui (mais lento, mesmo resultado)."]="  Continúo de todas formas: lo que falte se construye aquí (más lento, mismo resultado)."
  ["Não coloquei o CRM no ar: {1} A construção local segue fechada por padrão, e numa instalação não há versão anterior para onde voltar. Para construir as imagens aqui DE PROPÓSITO (mais lento, exige memória): {2}"]="No pude poner el CRM en línea: {1} La construcción local sigue cerrada por defecto, y en una instalación no hay versión anterior a la que volver. Para construir las imágenes AQUÍ A PROPÓSITO (más lento, requiere memoria): {2}"
  ["a construção local foi desligada por você mesmo nesta execução (DESKCOMM_BUILD_LOCAL={1}), e o portão obedece — tire a variável ou troque o valor por 1 para construir de propósito."]="la construcción local la desactivaste tú mismo en esta ejecución (DESKCOMM_BUILD_LOCAL={1}), y el portón obedece — quita la variable o cambia el valor a 1 para construir a propósito."
  ["o plugin buildx do Docker não está instalado nesta VPS, e é com ele que confiro se a versão {1} está publicada — sem ele a sonda falha nas quatro imagens e o veredito sai como 'registro fora', o diagnóstico errado para uma VPS cuja rede está boa. Instale o pacote {2} e rode este install.sh de novo."]="el plugin buildx de Docker no está instalado en esta VPS, y con él verifico si la versión {1} está publicada — sin él la sonda falla en las cuatro imágenes y el veredicto sale como 'registro fuera', el diagnóstico equivocado para una VPS cuya red funciona bien. Instala el paquete {2} y ejecuta este install.sh de nuevo."
  ["o registro de imagens não respondeu para a versão {1} (DNS/rede, ou a tag ainda sem nenhuma imagem publicada — de fora os dois se parecem, e o kit não adivinha pelo texto do erro). Sem resposta do registro a construção aqui gastaria a memória desta VPS à toa, que é o defeito da #1955. Rode este install.sh de novo em alguns minutos."]="el registro de imágenes no respondió para la versión {1} (DNS/red, o la tag todavía sin ninguna imagen publicada — desde afuera los dos se parecen, y el kit no adivina por el texto del error). Sin respuesta del registro la construcción aquí gastaría la memoria de esta VPS sin motivo, que es el defecto de la #1955. Ejecuta este install.sh de nuevo en unos minutos."
  ["Não coloquei o CRM no ar: nem as imagens prontas desta versão nem a construção aqui funcionaram. O erro está logo acima; para reproduzir só a construção: {1}"]="No pude poner el CRM en línea: ni las imágenes listas de esta versión ni la construcción local funcionaron. El error está justo arriba; para reproducir solo la construcción: {1}"
  ["✓ containers no ar"]="✓ contenedores en línea"
  ["  (as três imagens desta versão foram construídas aqui nesta VPS: as prontas"]="  (las tres imágenes de esta versión se construyeron aquí en esta VPS: las ya"
  ["   não servem para a arquitetura dela. É mais lento e não precisa de nada manual.)"]="   listas no sirven para su arquitectura. Es más lento y no requiere nada manual.)"
  ["Aguardando o app ficar saudável"]="Esperando a que la app esté saludable"
  ["✓ app no ar e saudável"]="✓ app en línea y saludable"
  ["⚠ os contêineres subiram, mas o app não respondeu que está saudável."]="⚠ los contenedores arrancaron, pero la app no respondió que está saludable."
  ["  última resposta: {1}"]="  última respuesta: {1}"
  ["Semeando o catálogo de modelos de IA"]="Sembrando el catálogo de modelos de IA"
  ["✓ catálogo de modelos semeado"]="✓ catálogo de modelos sembrado"
  ["⚠ não consegui semear o catálogo de modelos agora; o agendador tenta de novo às 04:15 UTC."]="⚠ no pude sembrar el catálogo de modelos ahora; el agendador lo vuelve a intentar a las 04:15 UTC."
  ["  detalhe: {1}"]="  detalle: {1}"
  ["Ativando as automações"]="Activando las automatizaciones"

  # ── install.sh: pantalla "quase lá" (app no respondió saludable todavía) ─
  ["Quase lá — falta o app responder"]="Ya casi — falta que la app responda"
  ["A configuração está salva e os contêineres estão no ar. Você NÃO precisa"]="La configuración está guardada y los contenedores están en línea. NO necesitas"
  ["refazer nada — falta o app dizer que está saudável."]="rehacer nada — falta que la app diga que está saludable."
  ["O motivo mais comum é uma chave faltando ou errada no .env. O log diz qual:"]="El motivo más común es una clave faltante o incorrecta en el .env. El log dice cuál:"
  ["procure por: [env] Falha de validação"]="busca: [env] Falha de validação"
  ["Diagnóstico completo dos serviços:"]="Diagnóstico completo de los servicios:"
  ["Depois de corrigir o .env, é só subir de novo (nada é perdido):"]="Después de corregir el .env, solo levántalo de nuevo (no se pierde nada):"
  ["Travou? Leve o log para a comunidade — tem gente que já passou por isso:"]="¿Se atascó? Lleva el log a la comunidad — hay gente que ya pasó por esto:"
  # variante "quase lá" sem certificado: o app no confió en el HTTPS de su propio dominio
  ["Quase lá — falta o cadeado (HTTPS) do seu domínio"]="Ya casi — falta el candado (HTTPS) de tu dominio"
  ["refazer nada — o certificado de {1} ainda não saiu."]="rehacer nada — el certificado de {1} todavía no salió."
  ["Isso leva alguns minutos depois que o domínio aponta para esta VPS."]="Eso tarda algunos minutos después de que el dominio apunta a esta VPS."
  ["Espere alguns minutos e confira (o certo é responder 307):"]="Espera algunos minutos y verifica (lo correcto es que responda 307):"
  ["Quando der 307, rode de novo o mesmo comando de instalação: ele confere"]="Cuando dé 307, vuelve a ejecutar el mismo comando de instalación: revisa"
  ["o que falta e termina, sem apagar nada."]="lo que falta y termina, sin borrar nada."

  # ── install.sh: telemetria_no_banner() ───────────────────────────────────
  ["  Telemetria: DESLIGADA — nenhum relatório de erro sai desta instalação."]="  Telemetría: DESACTIVADA — ningún reporte de error sale de esta instalación."
  ["  Para ligar, ponha SENTRY_DSN=comunidade (ou o seu DSN) no .env e rode: {1}"]="  Para activarla, pon SENTRY_DSN=comunidade (o tu DSN) en el .env y ejecuta: {1}"
  ["  Telemetria: LIGADA — só relatórios de erro anonimizados vão ao Sentry do"]="  Telemetría: ACTIVADA — solo reportes de error anonimizados van al Sentry del"
  ["  projeto. Para desligar, ponha SENTRY_DSN='off' no .env e rode: {1}"]="  proyecto. Para desactivarla, pon SENTRY_DSN='off' en el .env y ejecuta: {1}"

  # ── install.sh: mensaje final "Instalación concluida" (DONE) ────────────
  ["Instalação concluída!"]="¡Instalación completada!"
  ["Acesse:"]="Entra en:"
  ["(o SSL leva ~1min pra emitir no primeiro acesso)"]="(el SSL tarda ~1min en emitirse en el primer acceso)"
  ["Faça login com:"]="Inicia sesión con:"
  ["e-mail:"]="correo:"
  ["senha:"]="contraseña:"
  ["(a que você definiu)"]="(la que definiste)"
  ["(a que você definiu ou a de OWNER_PASSWORD no .env da pasta do CRM)"]="(la que definiste o la de OWNER_PASSWORD en el .env de la carpeta del CRM)"
  ["Conecte o WhatsApp (2º passo do onboarding):"]="Conecta WhatsApp (2.º paso de la configuración inicial):"
  ["Deixe o WhatsApp JÁ ABERTO em Configurações → Aparelhos conectados"]="Deja WhatsApp YA ABIERTO en Configuración → Dispositivos vinculados"
  ["antes de abrir a tela — o QR code vale só uns minutos. Se expirar,"]="antes de abrir la pantalla — el código QR dura solo unos minutos. Si expira,"
  ["o próprio CRM tem o botão \"Gerar novo QR Code\"."]="el propio CRM tiene el botón \"Generar nuevo código QR\"."
  ["A verificação em duas etapas é OPCIONAL: quem quiser liga em"]="La verificación en dos pasos es OPCIONAL: quien quiera la activa en"
  ["Configurações → Segurança (guarde os códigos de recuperação)."]="Configuración → Seguridad (guarda los códigos de recuperación)."
  ["Perdeu o celular?"]="¿Perdiste el celular?"
  ["A comunidade"]="La comunidad"
  ["É onde saem os avisos de versão nova, os agentes que outras pessoas já"]="Es donde salen los avisos de versión nueva, los agentes que otras personas ya"
  ["configuraram e a resposta de quem roda exatamente este CRM:"]="configuraron y la respuesta de quien corre exactamente este CRM:"
  ["Comandos úteis:"]="Comandos útiles:"
  ["ver logs:"]="ver logs:"
  ["reiniciar:"]="reiniciar:"
  ["atualizar:"]="actualizar:"
  ["backup:"]="backup:"
  ["trocar config:"]="cambiar config:"
  ["(mostra tudo o que você respondeu e deixa corrigir por número)"]="(muestra todo lo que respondiste y permite corregir por número)"
  ["recomeçar:"]="empezar de nuevo:"
  ["(derruba tudo; depois rode o install.sh de novo)"]="(derriba todo; después vuelve a ejecutar install.sh)"

  # ── install.sh: títulos de step() restantes ──────────────────────────────
  ["Verificando dependências"]="Verificando dependencias"
  ["Localizando o projeto"]="Localizando el proyecto"
  ["Configuração"]="Configuración"
  ["Gerando segredos"]="Generando secretos"
  ["Criando o primeiro admin ({1})"]="Creando el primer admin ({1})"
  ["Fase"]="Fase"
  ["Preparando o servidor"]="Preparando el servidor"
  ["Suas informações"]="Tu información"
  ["Banco de dados e domínio"]="Base de datos y dominio"
  ["conferindo"]="verificando"
  ["desconhecida"]="desconocida"
  ["anterior"]="anterior"
  ["Conferindo a rota pública do Supabase no Traefik"]="Verificando la ruta pública de Supabase en Traefik"
  ["✓ a rota pública /auth/v1/* chega ao GoTrue do Supabase (o Traefik está publicando as APIs)"]="✓ la ruta pública /auth/v1/* llega a GoTrue de Supabase (Traefik está publicando las APIs)"
  ["Não sei sondar a rota pública do Supabase sem a URL do domínio e a anon key. Confira NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY no .env."]="No sé sondear la ruta pública de Supabase sin la URL del dominio y la anon key. Revisa NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en el .env."
  ["A rota pública do Supabase não pegou no Traefik: {1} devolveu {2}, e quem respondeu foi o CRM, não o GoTrue do Supabase. As etiquetas de /auth/v1/* não chegaram ao Envoy (issue #2099) — sem elas a instalação termina verde e o login só falha no primeiro acesso. Confira REVERSE_PROXY=traefik no .env e as etiquetas de hostgator-setup-kit/supabase-single-server.override.yml, e rode a instalação de novo."]="La ruta pública de Supabase no quedó publicada en Traefik: {1} devolvió {2}, y quien respondió fue el CRM, no GoTrue de Supabase. Las etiquetas de /auth/v1/* no llegaron al Envoy (issue #2099) — sin ellas la instalación termina en verde y el login solo falla en el primer acceso. Revisa REVERSE_PROXY=traefik en el .env y las etiquetas de hostgator-setup-kit/supabase-single-server.override.yml, y ejecuta la instalación de nuevo."
  ["Não consegui provar a rota pública do Supabase: {1} devolveu {2}, e o esperado era 200 do GoTrue. A instalação segue, porque isso costuma ser o domínio ainda sem certificado/DNS. Se o login falhar, pode ser a rota do Supabase no Traefik que não pegou (issue #2099): confira REVERSE_PROXY=traefik no .env, o cadeado de {3} e as etiquetas de hostgator-setup-kit/supabase-single-server.override.yml."]="No pude probar la ruta pública de Supabase: {1} devolvió {2}, y lo esperado era 200 de GoTrue. La instalación sigue, porque esto suele ser el dominio todavía sin certificado/DNS. Si el login falla, puede ser la ruta de Supabase en Traefik que no quedó publicada (issue #2099): revisa REVERSE_PROXY=traefik en el .env, el candado de {3} y las etiquetas de hostgator-setup-kit/supabase-single-server.override.yml."
  ["  ⚠ Não converti o consentimento de telemetria: não consigo escrever no .env. Confira a permissão do arquivo e rode a atualização de novo."]="  ⚠ No convertí el consentimiento de telemetría: no puedo escribir en el .env. Revisa el permiso del archivo y ejecuta la actualización de nuevo."
  ["  ⚠ Não converti o consentimento de telemetria no .env; a telemetria segue como estava. Para converter à mão: SENTRY_DSN=comunidade."]="  ⚠ No convertí el consentimiento de telemetría en el .env; la telemetría sigue como estaba. Para convertir a mano: SENTRY_DSN=comunidade."
  ["✓ consentimento de telemetria preservado: o .env passou de SENTRY_DSN vazio para SENTRY_DSN=comunidade (vazio agora significa desligado; vale no próximo reinício do app)"]="✓ consentimiento de telemetría conservado: el .env pasó de SENTRY_DSN vacío a SENTRY_DSN=comunidade (vacío ahora significa desactivado; se aplica en el próximo reinicio de la app)"
  ["  (WAHA atualizado de {1} para a versão {2}, a que o kit fixa agora)"]="  (WAHA actualizado de {1} a la versión {2}, la que el kit fija ahora)"
  # ── Mensagens dos demais scripts do kit (update, backup, restore, healthcheck…) ──
  # Chave = texto em português byte a byte, como acima; {N} = valor dinâmico.
  ["⚠ SUPABASE_DOCKER_NETWORK={1} está no .env, mas essa rede não existe neste servidor (docker network ls). Sigo SEM ligar o CRM à rede do Supabase; se o banco é o supabase-db, o worker não vai achá-lo. Corrija o nome no .env ou suba o Supabase antes de atualizar."]="⚠ SUPABASE_DOCKER_NETWORK={1} está en el .env, pero esa red no existe en este servidor (docker network ls). Sigo SIN conectar el CRM a la red de Supabase; si la base de datos es supabase-db, el worker no la va a encontrar. Corrige el nombre en el .env o levanta Supabase antes de actualizar."
  ["Cadastro direto no Supabase: FECHADO (a instalação está em 'só convite'; convites seguem funcionando)."]="Registro directo en Supabase: CERRADO (la instalación está en 'solo invitación'; las invitaciones siguen funcionando)."
  ["Cadastro direto no Supabase: ABERTO (acompanha o modo '{1}' da instalação)."]="Registro directo en Supabase: ABIERTO (sigue el modo '{1}' de la instalación)."
  ["  ─── CONFIRA UMA COISA, UMA VEZ SÓ ─────────────────────"]="  ─── VERIFICA UNA COSA, UNA SOLA VEZ ─────────────────────"
  ["⚠ Não consegui reiniciar o auth do Supabase com o modo de cadastro (#1653)."]="⚠ No pude reiniciar el auth de Supabase con el modo de registro (#1653)."
  ["⚠ Não consegui reiniciar o auth do Supabase com o SMTP do CRM."]="⚠ No pude reiniciar el auth de Supabase con el SMTP del CRM."
  ["⚠ O proxy NÃO foi recriado: a configuração nova não passou na conferência do Caddy."]="⚠ El proxy NO se recreó: la configuración nueva no pasó la verificación de Caddy."
  ["  O proxy anterior segue no ar e o CRM continua respondendo. A causa mais comum"]="  El proxy anterior sigue en pie y el CRM sigue respondiendo. La causa más común"
  ["  é um arquivo seu em caddy-sites/. O que o Caddy disse:"]="  es un archivo tuyo en caddy-sites/. Lo que dijo Caddy:"
  ["  Depois de corrigir, confira: docker compose {1} run --rm --no-deps caddy caddy validate --config /etc/caddy/Caddyfile"]="  Después de corregir, verifica: docker compose {1} run --rm --no-deps caddy caddy validate --config /etc/caddy/Caddyfile"
  ["  e só com a conferência limpa aplique: docker compose {1} up -d --force-recreate caddy"]="  y solo con la verificación limpia aplica: docker compose {1} up -d --force-recreate caddy"
  ["✓ proxy recarregado com a configuração desta versão"]="✓ proxy recargado con la configuración de esta versión"
  ["⚠ não consegui recriar o proxy — rode: docker compose {1} up -d --force-recreate caddy"]="⚠ no pude recrear el proxy — ejecuta: docker compose {1} up -d --force-recreate caddy"
  ["✓ app saudável (status geral: healthy)"]="✓ app saludable (estado general: healthy)"
  ["⚠ app DEGRADADO (status geral: degraded) — algum subsistema não está funcionando;"]="⚠ app DEGRADADO (estado general: degraded) — algún subsistema no está funcionando;"
  ["  o JSON acima diz qual. Isto NÃO é 'saudável'."]="  el JSON de arriba dice cuál. Esto NO es 'saludable'."
  ["⛔ app NÃO está saudável (status geral: unhealthy) — algum subsistema está fora;"]="⛔ app NO está saludable (estado general: unhealthy) — algún subsistema está caído;"
  ["  o JSON acima diz qual. Logs: docker compose logs --tail=50 app worker"]="  el JSON de arriba dice cuál. Logs: docker compose logs --tail=50 app worker"
  ["⛔ não deu para saber a saúde do app (status geral: {1})."]="⛔ no se pudo saber la salud del app (estado general: {1})."
  ["  resposta: {1}"]="  respuesta: {1}"
  ["⚠ não consegui medir o espaço livre em disco (df falhou) — sigo sem a checagem de espaço."]="⚠ no pude medir el espacio libre en disco (df falló) — sigo sin la verificación de espacio."
  ["  apagado: {1}"]="  borrado: {1}"
  ["⚠ não consegui apagar {1} — ele segue no disco"]="⚠ no pude borrar {1} — sigue en el disco"
  ["✓ backups antigos: {1} apagado(s); mantendo os {2} mais recentes de cada tipo"]="✓ backups antiguos: {1} borrado(s); conservo los {2} más recientes de cada tipo"
  ["  (poda de imagens desligada: DESKCOMM_PODA_IMAGENS=0 no .env)"]="  (poda de imágenes desactivada: DESKCOMM_PODA_IMAGENS=0 en el .env)"
  ["⚠ a poda de camadas soltas não rodou (Docker ocupado?) — a atualização está concluída, siga com ela."]="⚠ la poda de capas sueltas no corrió (¿Docker ocupado?) — la actualización está terminada, sigue con ella."
  ["  imagem antiga removida: {1}"]="  imagen antigua eliminada: {1}"
  ["⚠ não consegui fechar a pasta {1} (chmod 700): os arquivos deste backup saem legíveis só pelo dono, mas a pasta ficou como estava."]="⚠ no pude cerrar la carpeta {1} (chmod 700): los archivos de este backup salen legibles solo por el dueño, pero la carpeta quedó como estaba."
  ["outro backup em curso nesta pasta ({1}) há mais de {2}s — não sigo sem um backup deste momento."]="otro backup en curso en esta carpeta ({1}) desde hace más de {2}s — no sigo sin un backup de este momento."
  ["⚠ outro backup em curso nesta pasta ({1}) — saindo sem tocar em arquivo nenhum. O backup que está rodando publica o dump dele; dois ao mesmo tempo corromperiam o arquivo (#4222)."]="⚠ otro backup en curso en esta carpeta ({1}) — salgo sin tocar ningún archivo. El backup que está corriendo publica su dump; dos al mismo tiempo corromperían el archivo (#4222)."
  ["⚠ não consegui criar a trava {1}: sigo sem exclusão mútua — não rode dois backups ao mesmo tempo nesta pasta."]="⚠ no pude crear el bloqueo {1}: sigo sin exclusión mutua — no ejecutes dos backups al mismo tiempo en esta carpeta."
  ["⚠ flock não existe neste sistema: sigo sem exclusão mútua — não rode dois backups ao mesmo tempo nesta pasta."]="⚠ flock no existe en este sistema: sigo sin exclusión mutua — no ejecutes dos backups al mismo tiempo en esta carpeta."
  ["Aplicando a retenção dos backups (mantém {1} por tipo)"]="Aplicando la retención de los backups (conserva {1} por tipo)"
  ["Dump do banco → {1}/db-{2}.sql.gz"]="Dump de la base de datos → {1}/db-{2}.sql.gz"
  ["o dump do banco falhou no meio (disco cheio? pg_dump interrompido?) — removi o arquivo incompleto. Sem backup válido, não siga com atualização."]="el dump de la base de datos falló a mitad (¿disco lleno? ¿pg_dump interrumpido?) — eliminé el archivo incompleto. Sin backup válido, no sigas con la actualización."
  ["o dump do banco saiu corrompido (gzip -t reprovou) — removi o arquivo para ninguém confiar nele. Sem backup válido, não siga com atualização."]="el dump de la base de datos salió corrupto (gzip -t lo rechazó) — eliminé el archivo para que nadie confíe en él. Sin backup válido, no sigas con la actualización."
  ["✓ banco: {1} (conferido)"]="✓ base de datos: {1} (conferido)"
  ["Snapshot das sessões do WhatsApp → {1}/waha-{2}.tgz"]="Snapshot de las sesiones de WhatsApp → {1}/waha-{2}.tgz"
  ["⚠ não consegui ler o volume das sessões ('{1}'): o backup do banco está feito, mas o pareamento do WhatsApp NÃO entrou nele."]="⚠ no pude leer el volumen de las sesiones ('{1}'): el backup de la base de datos está hecho, pero el emparejamiento de WhatsApp NO entró en él."
  ["⚠ o snapshot das sessões saiu VAZIO — a montagem /app/.sessions do contêiner waha resolveu para '{1}' e não tem sessão gravada. Este backup NÃO salva o pareamento do WhatsApp (o restore vai pedir o QR code de novo). Confira a montagem antes de considerar o backup completo."]="⚠ el snapshot de las sesiones salió VACÍO — el montaje /app/.sessions del contenedor waha resolvió a '{1}' y no tiene sesión guardada. Este backup NO guarda el emparejamiento de WhatsApp (el restore va a pedir el código QR de nuevo). Verifica el montaje antes de considerar el backup completo."
  ["✓ sessões WhatsApp salvas ({1})"]="✓ sesiones de WhatsApp guardadas ({1})"
  ["Arquivos anexados (Storage) → {1}/storage-{2}.tgz"]="Archivos adjuntos (Storage) → {1}/storage-{2}.tgz"
  ["Não consegui salvar os arquivos anexados: este backup NÃO está completo."]="No pude guardar los archivos adjuntos: este backup NO está completo."
  ["✓ anexos: {1}"]="✓ adjuntos: {1}"
  ["Limpando backups antigos (mantém {1} por tipo)"]="Limpiando backups antiguos (conserva {1} por tipo)"
  ["✓ backup concluído em {1}"]="✓ backup terminado en {1}"
  ["Uso: change-email.sh <email-atual> <email-novo>"]="Uso: change-email.sh <email-actual> <email-nuevo>"
  ["'{1}' não parece um e-mail. Nada foi alterado."]="'{1}' no parece un correo. No se cambió nada."
  ["O e-mail novo é o mesmo do atual — nada a fazer."]="El correo nuevo es el mismo que el actual — nada que hacer."
  ["Procurando {1}"]="Buscando {1}"
  ["Usuário '{1}' não encontrado. Confira o endereço com o dono (o instalador cria admin@<domínio>)."]="Usuario '{1}' no encontrado. Verifica la dirección con el dueño (el instalador crea admin@<dominio>)."
  ["Não consegui montar o pedido para '{1}'."]="No pude armar la solicitud para '{1}'."
  ["Falta SUPABASE_SERVICE_ROLE_KEY no .env desta instalação. Rode a partir da pasta do projeto."]="Falta SUPABASE_SERVICE_ROLE_KEY en el .env de esta instalación. Ejecuta desde la carpeta del proyecto."
  ["Trocando o e-mail de login"]="Cambiando el correo de inicio de sesión"
  ["Falha de rede ao falar com o Supabase. Nada foi alterado."]="Fallo de red al hablar con Supabase. No se cambió nada."
  ["O Supabase recusou ({1}). Nada foi alterado. Detalhe: {2}"]="Supabase lo rechazó ({1}). No se cambió nada. Detalle: {2}"
  ["O Supabase respondeu HTTP {1}. Nada foi alterado. Detalhe: {2}"]="Supabase respondió HTTP {1}. No se cambió nada. Detalle: {2}"
  ["✓ login trocado: {1} → {2} (a senha continua a mesma)"]="✓ inicio de sesión cambiado: {1} → {2} (la contraseña sigue igual)"
  ["✓ OWNER_EMAIL do .env atualizado"]="✓ OWNER_EMAIL del .env actualizado"
  ["A partir de agora entre com {1}. A caixa {2} não recebe mais recuperação de senha nem avisos do CRM."]="De ahora en adelante entra con {1}. La cuenta {2} ya no recibe recuperación de contraseña ni avisos del CRM."
  ["Se a senha também se perdeu: bash hostgator-setup-kit/reset-password.sh {1}"]="Si también se perdió la contraseña: bash hostgator-setup-kit/reset-password.sh {1}"
  ["  ✓ abri no navegador. Volte aqui quando terminar."]="  ✓ abrí en el navegador. Vuelve aquí cuando termines."
  ["  Esse é um link de parceria: assinar por ele sai com desconto e ajuda a"]="  Ese es un enlace de afiliado: suscribirte por él sale con descuento y ayuda a"
  ["  manter o projeto. O CRM é MIT e roda em qualquer servidor — se você já"]="  mantener el proyecto. El CRM es MIT y corre en cualquier servidor — si ya"
  ["  tem um, ou prefere outro provedor, funciona igual."]="  tienes uno, o prefieres otro proveedor, funciona igual."
  ["  (sem terminal interativo — segue o resumo dos dois caminhos)"]="  (sin terminal interactiva — sigue el resumen de los dos caminos)"
  ["  (a entrada terminou — deixo os dois caminhos aqui)"]="  (la entrada terminó — dejo los dos caminos aquí)"
  ["  Quando o servidor estiver de pé, rode este mesmo comando de novo e"]="  Cuando el servidor esté en pie, ejecuta este mismo comando de nuevo y"
  ["  escolha a opção 2 — eu te dou o passo seguinte."]="  elige la opción 2 — yo te doy el paso siguiente."
  ["  Atenção: isso instala o CRM NESTA máquina — {1}."]="  Atención: esto instala el CRM EN ESTA máquina — {1}."
  ["  Se você está no seu computador pessoal, e não no servidor, responda n."]="  Si estás en tu computadora personal, y no en el servidor, responde n."
  ["  Continuar? (s/N) "]="  ¿Continuar? (s/N) "
  ["  ✓ achei o instalador aqui do lado. Começando."]="  ✓ encontré el instalador aquí al lado. Empezando."
  ["  Ok, não instalei nada. Escolha 1 ou 2 se precisar do outro caminho."]="  Ok, no instalé nada. Elige 1 o 2 si necesitas el otro camino."
  ["  Você está no servidor, mas o projeto ainda não foi baixado aqui."]="  Estás en el servidor, pero el proyecto todavía no se descargó aquí."
  ["  Não entendi '{1}'. Digite 1, 2 ou 3."]="  No entendí '{1}'. Escribe 1, 2 o 3."
  ["O que está rodando"]="Qué está corriendo"
  ["{1}✓ Esta instalação NÃO está afetada.{2}"]="{1}✓ Esta instalación NO está afectada.{2}"
  ["{1}✗ Esta instalação ESTÁ afetada.{2}"]="{1}✗ Esta instalación SÍ está afectada.{2}"
  ["Containers"]="Contenedores"
  ["⛔ O Docker não respondeu em 45s. Ou o daemon está travado, ou o resolver"]="⛔ Docker no respondió en 45 s. O el daemon está trabado, o el resolver"
  ["   está saturado (journalctl -u docker -n 100 | tail). Enquanto isso, os"]="   está saturado (journalctl -u docker -n 100 | tail). Mientras tanto, los"
  ["   comandos de docker continuam travando: reinicie o Docker com"]="   comandos de docker siguen trabándose: reinicia Docker con"
  ["Saúde interna do app (/api/v1/health)"]="Salud interna del app (/api/v1/health)"
  ["⚠ app não respondeu ao /api/v1/health. Logs: docker compose {1} logs --tail=50 app"]="⚠ el app no respondió a /api/v1/health. Logs: docker compose {1} logs --tail=50 app"
  ["Atualização pela tela (agente do host)"]="Actualización desde la pantalla (agente del host)"
  ["✓ agente instalado no cron (a cada 5 minutos)"]="✓ agente instalado en cron (cada 5 minutos)"
  ["⚠ o agente falhou recentemente ao falar com o app:"]="⚠ el agente falló recientemente al hablar con el app:"
  ["  Se o botão de atualizar não aparece na tela, é por isto."]="  Si el botón de actualizar no aparece en la pantalla, es por esto."
  ["  Quase sempre resolve rodando: bash hostgator-setup-kit/update.sh"]="  Casi siempre se resuelve ejecutando: bash hostgator-setup-kit/update.sh"
  ["✓ sem falhas recentes do agente"]="✓ sin fallos recientes del agente"
  ["⚠ o agente NÃO está no cron — o botão de atualizar não vai aparecer na tela."]="⚠ el agente NO está en cron — el botón de actualizar no va a aparecer en la pantalla."
  ["  Ative rodando: bash hostgator-setup-kit/update.sh"]="  Actívalo ejecutando: bash hostgator-setup-kit/update.sh"
  ["E-mails de acesso (confirmar conta e redefinir senha)"]="Correos de acceso (confirmar cuenta y restablecer contraseña)"
  ["✓ Supabase na nuvem — os e-mails são configurados pela Management API."]="✓ Supabase en la nube — los correos se configuran por la Management API."
  ["  Quem cuida disso é: bash hostgator-setup-kit/marca-emails.sh"]="  Quien se encarga de eso es: bash hostgator-setup-kit/marca-emails.sh"
  ["⚠ NEXT_PUBLIC_SUPABASE_URL vazia no .env — não dá para saber a topologia."]="⚠ NEXT_PUBLIC_SUPABASE_URL vacía en el .env — no se puede saber la topología."
  ["  Supabase próprio: aqui não existe Management API, a ligação é por env do GoTrue."]="  Supabase propio: aquí no existe Management API, la conexión es por env de GoTrue."
  ["✓ o app serve o molde em /email-templates/confirmation"]="✓ el app sirve la plantilla en /email-templates/confirmation"
  ["⚠ /email-templates/confirmation respondeu, mas sem o token_hash esperado."]="⚠ /email-templates/confirmation respondió, pero sin el token_hash esperado."
  ["  Esta versão do app é anterior à correção. Rode: bash hostgator-setup-kit/update.sh"]="  Esta versión del app es anterior a la corrección. Ejecuta: bash hostgator-setup-kit/update.sh"
  ["⚠ o app não serviu /email-templates/confirmation."]="⚠ el app no sirvió /email-templates/confirmation."
  ["  Ou está fora do ar, ou é uma versão anterior à correção."]="  O está caído, o es una versión anterior a la corrección."
  ["⚠ nenhum GoTrue desta máquina aponta para o molde do app."]="⚠ ningún GoTrue de esta máquina apunta a la plantilla del app."
  ["  Os e-mails de acesso vão sair no modelo padrão, e o link dele NÃO fecha"]="  Los correos de acceso van a salir con la plantilla por defecto, y su enlace NO cierra"
  ["  a sessão quando o clique vem do webmail."]="  la sesión cuando el clic viene del webmail."
  ["  Rode: bash hostgator-setup-kit/update.sh  (ele grava os moldes no auth deste Supabase:"]="  Ejecuta: bash hostgator-setup-kit/update.sh  (graba las plantillas en el auth de este Supabase:"
  ["  Acrescente ao serviço 'auth' do SEU Supabase (não a este compose):"]="  Agrégalo al servicio 'auth' de TU Supabase (no a este compose):"
  ["  (se o seu Supabase roda em outra máquina, confira lá — daqui não dá para ver)"]="  (si tu Supabase corre en otra máquina, verifica allá — desde aquí no se puede ver)"
  ["⚠ o GoTrue ({1}) busca o molde pelo domínio público, não pela rede privada."]="⚠ GoTrue ({1}) busca la plantilla por el dominio público, no por la red privada."
  ["  Atrás de um proxy externo essa busca pode dar timeout. Rode: bash hostgator-setup-kit/update.sh"]="  Detrás de un proxy externo esa búsqueda puede dar timeout. Ejecuta: bash hostgator-setup-kit/update.sh"
  ["✓ o GoTrue ({1}) busca o molde do app"]="✓ GoTrue ({1}) busca la plantilla del app"
  ["⚠ o GoTrue ({1}) busca um molde que não é o do app:"]="⚠ GoTrue ({1}) busca una plantilla que no es la del app:"
  ["✗ o GoTrue ({1}) está com CAMINHO DE ARQUIVO, não URL:"]="✗ GoTrue ({1}) está con RUTA DE ARCHIVO, no URL:"
  ["  O GoTrue cola isso no fim do SITE_URL e busca por HTTP — o cliente"]="  GoTrue pega eso al final del SITE_URL y busca por HTTP — el cliente"
  ["  recebe a tela de login dentro do e-mail. Troque por uma URL http(s)."]="  recibe la pantalla de inicio de sesión dentro del correo. Cámbiala por una URL http(s)."
  ["TLS do banco (Supabase)"]="TLS de la base de datos (Supabase)"
  ["  não se aplica: no single-server o banco é o Postgres desta máquina, não o pooler da nuvem."]="  no aplica: en single-server la base de datos es el Postgres de esta máquina, no el pooler de la nube."
  ["  (opcional) SUPABASE_SSL_ROOT_CERT não declarada no .env — nada a verificar."]="  (opcional) SUPABASE_SSL_ROOT_CERT no declarada en el .env — nada que verificar."
  ["  Só faz falta se a sua conexão exige verificação de certificado (veja o README do kit)."]="  Solo hace falta si tu conexión exige verificación de certificado (ver el README del kit)."
  ["✓ TLS do banco verificado (sslmode=verify-full com a CA de SUPABASE_SSL_ROOT_CERT)"]="✓ TLS de la base de datos verificado (sslmode=verify-full con la CA de SUPABASE_SSL_ROOT_CERT)"
  ["  (a verificação de certificado continua ligada — nada foi desligado para este teste.)"]="  (la verificación de certificado sigue activa — nada se desactivó para esta prueba.)"
  ["--domain exige um dominio."]="--domain exige un dominio."
  ["Dominio invalido. Informe somente o host, sem https:// nem caminho."]="Dominio inválido. Indica solo el host, sin https:// ni ruta."
  ["API_GW_HTTP_PORT inválida ('{1}'): use um número entre 1024 e 65535, por exemplo 8001."]="API_GW_HTTP_PORT inválida ('{1}'): usa un número entre 1024 y 65535, por ejemplo 8001."
  ["Docker nao esta instalado. Rode primeiro ubuntu-production-installer.sh."]="Docker no está instalado. Ejecuta primero ubuntu-production-installer.sh."
  ["Nao foi possivel acessar o daemon Docker."]="No se pudo acceder al daemon de Docker."
  ["curl nao encontrado."]="curl no encontrado."
  ["jq nao encontrado."]="jq no encontrado."
  ["openssl nao encontrado."]="openssl no encontrado."
  ["O modo single-server exige pelo menos 4 GB de RAM e recomenda 8 GB. Esta VPS tem aproximadamente {1} MB."]="El modo single-server exige al menos 4 GB de RAM y recomienda 8 GB. Esta VPS tiene aproximadamente {1} MB."
  ["O modo single-server não suporta REVERSE_PROXY=cloudflared: as APIs do Supabase dependem do Caddy. Use o proxy padrão (Caddy), ou o Cloudflare Tunnel apenas com o Supabase na nuvem."]="El modo single-server no soporta REVERSE_PROXY=cloudflared: las APIs de Supabase dependen de Caddy. Usa el proxy por defecto (Caddy), o Cloudflare Tunnel solo con Supabase en la nube."
  ["Instalação interrompida para não derrubar o Supabase de outra instalação nesta VPS."]="Instalación interrumpida para no tumbar el Supabase de otra instalación en esta VPS."
  ["Conferindo imagens publicadas do CRM, WAHA e Supabase para {1}"]="Verificando imágenes publicadas del CRM, WAHA y Supabase para {1}"
  ["Não encontrei release numérica publicada; nenhuma parte do Supabase foi criada."]="No encontré release numérica publicada; no se creó ninguna parte de Supabase."
  ["Imagens do CRM ou WAHA incompletas para {1}; nenhuma parte do Supabase foi criada."]="Imágenes del CRM o WAHA incompletas para {1}; no se creó ninguna parte de Supabase."
  ["Imagens do Supabase incompletas para {1}; nenhuma parte foi criada."]="Imágenes de Supabase incompletas para {1}; no se creó ninguna parte."
  ["Preparando o Supabase self-hosted {1}"]="Preparando Supabase self-hosted {1}"
  ["O instalador oficial do Supabase nao passou na verificacao SHA-256."]="El instalador oficial de Supabase no pasó la verificación SHA-256."
  ["O instalador oficial do Supabase falhou. A saída completa está em {1} (contém as chaves geradas; não compartilhe)."]="El instalador oficial de Supabase falló. La salida completa está en {1} (contiene las claves generadas; no la compartas)."
  ["A rede Docker '{1}' (TRAEFIK_NETWORK) não existe. Confira o nome da rede do seu proxy com: docker network ls"]="La red Docker '{1}' (TRAEFIK_NETWORK) no existe. Verifica el nombre de la red de tu proxy con: docker network ls"
  ["Subindo o Supabase local"]="Levantando Supabase local"
  ["O Supabase nao gerou ANON_KEY, SERVICE_ROLE_KEY ou POSTGRES_PASSWORD."]="Supabase no generó ANON_KEY, SERVICE_ROLE_KEY ni POSTGRES_PASSWORD."
  ["Configurando o CRM sem perguntas adicionais"]="Configurando el CRM sin preguntas adicionales"
  ["opção desconhecida: {1}"]="opción desconocida: {1}"
  ["  Este Supabase é o do kit (na VPS) — o caminho é o do kit, não um painel:"]="  Este Supabase es el del kit (en la VPS) — el camino es el del kit, no un panel:"
  ["    bash hostgator-setup-kit/update.sh   # grava os moldes no GoTrue e reinicia o auth"]="    bash hostgator-setup-kit/update.sh   # graba las plantillas en GoTrue y reinicia el auth"
  ["    Site URL / Redirect URLs, no .env do Supabase desta VPS ({1}/.env):"]="    Site URL / Redirect URLs, en el .env de Supabase de esta VPS ({1}/.env):"
  ["    (ao mudar o .env, recrie o auth; um restart não relê o .env: cd {1} && docker compose up -d --no-deps auth)"]="    (al cambiar el .env, recrea el auth; un restart no relee el .env: cd {1} && docker compose up -d --no-deps auth)"
  ["  Seu Supabase é próprio (não é da nuvem) — o caminho é o .env DELE:"]="  Tu Supabase es propio (no es de la nube) — el camino es SU .env:"
  ["    ao mudar, recrie o auth dele: docker compose up -d auth (na pasta do Supabase)"]="    al cambiar, recrea su auth: docker compose up -d auth (en la carpeta de Supabase)"
  ["    Modelos: aponte GOTRUE_MAILER_TEMPLATES_* para a rota do app, que resolve a marca pelo banco."]="    Plantillas: apunta GOTRUE_MAILER_TEMPLATES_* a la ruta del app, que resuelve la marca desde la base de datos."
  ["  Para fazer à mão, no painel do Supabase:"]="  Para hacerlo a mano, en el panel de Supabase:"
  ["         ⚠ o separador é & — um ? aqui quebra o link (vira ?type=x?token_hash=y)"]="         ⚠ el separador es & — un ? aquí rompe el enlace (queda ?type=x?token_hash=y)"
  ["✓ modelos renderizados em {1} (marca: {2}, accent: {3})"]="✓ plantillas renderizadas en {1} (marca: {2}, accent: {3})"
  ["  Isto e so o HTML renderizado -- NAO aponte GOTRUE_MAILER_TEMPLATES_* para estes arquivos."]="  Esto es solo el HTML renderizado -- NO apuntes GOTRUE_MAILER_TEMPLATES_* a estos archivos."
  ["  Num Supabase proprio, aponte para a rota do app, que resolve a marca pelo BANCO:"]="  En un Supabase propio, apunta a la ruta del app, que resuelve la marca desde la BASE DE DATOS:"
  ["✓ Supabase desta VPS: os e-mails de acesso já usam os moldes do app (gravados no GoTrue)."]="✓ Supabase de esta VPS: los correos de acceso ya usan las plantillas del app (grabadas en GoTrue)."
  ["⚠ o GoTrue do Supabase desta VPS ainda não aponta para os moldes do app."]="⚠ GoTrue del Supabase de esta VPS todavía no apunta a las plantillas del app."
  ["  Rode: bash hostgator-setup-kit/update.sh  (ele grava os moldes e reinicia o auth)"]="  Ejecuta: bash hostgator-setup-kit/update.sh  (graba las plantillas y reinicia el auth)"
  ["Configurando os e-mails de acesso (marca: {1})"]="Configurando los correos de acceso (marca: {1})"
  ["  • Site URL já está em {1} (deixei como está; o app usa {2})"]="  • Site URL ya está en {1} (lo dejé como está; el app usa {2})"
  ["✓ e-mails de acesso configurados e CONFERIDOS (reli o que gravei)"]="✓ correos de acceso configurados y VERIFICADOS (releí lo que grabé)"
  ["    assunto:  Confirme seu e-mail — {1}"]="    asunto:  Confirma tu correo — {1}"
  ["    botão:    {1} sobre texto {2}"]="    botón:    {1} sobre texto {2}"
  ["  ⚠ o Site URL do projeto está em '{1}', não em {2}"]="  ⚠ el Site URL del proyecto está en '{1}', no en {2}"
  ["    — os modelos subiram, mas o LINK dos e-mails ainda não leva a este app."]="    — las plantillas subieron, pero el ENLACE de los correos todavía no lleva a este app."
  ["Isto remove TODOS os fatores MFA de {1}."]="Esto elimina TODOS los factores MFA de {1}."
  ["Removendo fatores MFA"]="Eliminando factores MFA"
  ["✓ MFA removido. {1} entra só com a senha; cadastra um autenticador novo em Configurações › Segurança se quiser."]="✓ MFA eliminado. {1} entra solo con la contraseña; registra un autenticador nuevo en Configuración › Seguridad si quieres."
  ["Usuário '{1}' não encontrado."]="Usuario '{1}' no encontrado."
  ["Senha vazia."]="Contraseña vacía."
  ["Redefinindo senha"]="Restableciendo contraseña"
  ["✓ senha redefinida para {1}"]="✓ contraseña restablecida para {1}"
  ["Falha ao redefinir. Confira a service_role key."]="Fallo al restablecer. Verifica la service_role key."
  ["Uso: restore.sh <arquivo-db-*.sql.gz>"]="Uso: restore.sh <archivo-db-*.sql.gz>"
  ["O snapshot {1} está corrompido, incompleto ou não é um tar.gz válido: nada foi restaurado nem apagado. Recupere uma cópia íntegra do backup antes de tentar de novo."]="El snapshot {1} está corrupto, incompleto o no es un tar.gz válido: no se restauró ni se borró nada. Recupera una copia íntegra del backup antes de intentar de nuevo."
  ["O dump {1} está corrompido ou incompleto: nada foi restaurado nem apagado. Recupere uma cópia íntegra do backup antes de tentar de novo."]="El dump {1} está corrupto o incompleto: no se restauró ni se borró nada. Recupera una copia íntegra del backup antes de intentar de nuevo."
  ["⚠ Isto vai restaurar o backup no banco em {1} (só se ele estiver vazio)."]="⚠ Esto va a restaurar el backup en la base de datos de {1} (solo si está vacía)."
  ["⚠ O dump do backup.sh sai SEM --clean: ele não restaura por cima de um banco que já tem o schema."]="⚠ El dump de backup.sh sale SIN --clean: no restaura encima de una base de datos que ya tiene el esquema."
  ["   Ele também traz auth, storage e extensões — os erros de \"already exists\" aparecem até em banco novo."]="   También trae auth, storage y extensiones — los errores de \"already exists\" aparecen hasta en una base de datos nueva."
  ["Não consegui conferir se o banco em {1} está vazio (a contagem voltou [{2}]): nada foi alterado."]="No pude verificar si la base de datos en {1} está vacía (el conteo volvió [{2}]): no se cambió nada."
  ["O banco em {1} já tem as tabelas do sistema ({2} em public): nada foi alterado. Este backup só volta num banco vazio — por exemplo, um projeto Supabase novo em que o instalador ainda não rodou. Veja \"Restaurar um backup\" em hostgator-setup-kit/README.md, ou peça ajuda."]="La base de datos en {1} ya tiene las tablas del sistema ({2} en public): no se cambió nada. Este backup solo vuelve en una base de datos vacía — por ejemplo, un proyecto Supabase nuevo en el que el instalador todavía no corrió. Ver \"Restaurar un backup\" en hostgator-setup-kit/README.md, o pide ayuda."
  ["Não consegui conferir se o banco em {1} está vazio: nada foi alterado."]="No pude verificar si la base de datos en {1} está vacía: no se cambió nada."
  ["Não consegui criar o arquivo temporário do log em {1} (disco cheio?): nada foi restaurado."]="No pude crear el archivo temporal del log en {1} (¿disco lleno?): no se restauró nada."
  ["Falha na restauração (psql saiu com {1}) — o dump NÃO restaurou. Confira o log acima e o estado do banco antes de repetir."]="Fallo en la restauración (psql salió con {1}) — el dump NO se restauró. Verifica el log de arriba y el estado de la base de datos antes de repetir."
  ["Não consegui criar o diretório temporário da conferência em {1} (disco cheio?): o dump pode ter entrado, mas NADA foi conferido."]="No pude crear el directorio temporal de la verificación en {1} (¿disco lleno?): el dump puede haber entrado, pero NO se verificó nada."
  ["Não consegui ler o dump ({1}) para conferir o resultado: arquivo cortado ou corrompido. NADA foi considerado restaurado."]="No pude leer el dump ({1}) para verificar el resultado: archivo cortado o corrupto. NO se consideró restaurado nada."
  ["O dump ({1}) não declara nenhum COPY de public nem de auth.users: não há o que conferir, e um backup sem as tabelas do produto não é um backup. NADA foi considerado restaurado."]="El dump ({1}) no declara ningún COPY de public ni de auth.users: no hay qué verificar, y un backup sin las tablas del producto no es un backup. NO se consideró restaurado nada."
  ["Não consegui conferir o resultado: a consulta das tabelas do banco falhou. NADA foi considerado restaurado."]="No pude verificar el resultado: la consulta de las tablas de la base de datos falló. NO se consideró restaurado nada."
  ["Não consegui conferir o resultado: a contagem de linhas por tabela falhou. NADA foi considerado restaurado."]="No pude verificar el resultado: el conteo de filas por tabla falló. NO se consideró restaurado nada."
  ["    ⚠ O banco recusou escrita: no Supabase quem é dono de auth, storage e realtime é a role supabase_admin. Neste Supabase PRÓPRIO você tem essa credencial — declare SUPABASE_DB_ADMIN_URL no .env com a connection string do dono e rode de novo."]="    ⚠ La base de datos rechazó la escritura: en Supabase, quien es dueño de auth, storage y realtime es el rol supabase_admin. En este Supabase PROPIO tienes esa credencial — declara SUPABASE_DB_ADMIN_URL en el .env con la connection string del dueño y ejecuta de nuevo."
  ["    ⚠ O banco recusou parte da escrita. Num Supabase GERENCIADO não existe — e não é preciso — uma conexão de supabase_admin: quem escreve é a role dona do projeto, a da senha de banco do painel, que é a mesma que já está em SUPABASE_DB_URL. Confira a senha do projeto e rode de novo; se o que faltou foi só o schema interno (auth/storage), o produto não depende dele para subir."]="    ⚠ La base de datos rechazó parte de la escritura. En un Supabase GESTIONADO no existe — ni hace falta — una conexión de supabase_admin: quien escribe es el rol dueño del proyecto, el de la contraseña de base de datos del panel, que es la misma que ya está en SUPABASE_DB_URL. Verifica la contraseña del proyecto y ejecuta de nuevo; si lo que faltó fue solo el esquema interno (auth/storage), el producto no depende de él para levantar."
  ["O dump NÃO restaurou: a conferência do resultado acusou {1} tabela(s) fora do que os COPY do dump declaram (acima). NADA foi considerado restaurado: o banco está incompleto, e repetir não conserta sozinho."]="El dump NO se restauró: la verificación del resultado detectó {1} tabla(s) fuera de lo que declaran los COPY del dump (arriba). NO se consideró restaurado nada: la base de datos está incompleta, y repetir no lo arregla solo."
  ["  (o psql imprimiu {1} erro(s) acima — nenhum deles custou uma linha: quem decide o veredito é a conferência do resultado)"]="  (psql imprimió {1} error(es) arriba — ninguno costó una fila: quien decide el veredicto es la verificación del resultado)"
  ["✓ banco restaurado — {1} tabela(s) de public/auth.users conferidas contra os COPY do dump ({2} linha(s))"]="✓ base de datos restaurada — {1} tabla(s) de public/auth.users verificadas contra los COPY del dump ({2} fila(s))"
  ["Restaurando sessões do WhatsApp de {1}"]="Restaurando sesiones de WhatsApp de {1}"
  ["✓ sessões do WhatsApp restauradas"]="✓ sesiones de WhatsApp restauradas"
  ["Falha ao restaurar sessões do WhatsApp. O banco JÁ foi restaurado; as sessões podem estar incompletas. Confira o volume antes de reiniciar o app — repetir este script não restaura por cima do banco."]="Fallo al restaurar las sesiones de WhatsApp. La base de datos YA se restauró; las sesiones pueden estar incompletas. Verifica el volumen antes de reiniciar el app — repetir este script no restaura encima de la base de datos."
  ["Restaurando os arquivos anexados de {1}"]="Restaurando los archivos adjuntos de {1}"
  ["✓ anexos restaurados"]="✓ adjuntos restaurados"
  ["Falha ao restaurar os anexos. O banco JÁ foi restaurado; os anexos podem estar incompletos. Confira o Storage antes de reiniciar o app — repetir este script não restaura por cima do banco."]="Fallo al restaurar los adjuntos. La base de datos YA se restauró; los adjuntos pueden estar incompletos. Verifica el Storage antes de reiniciar el app — repetir este script no restaura encima de la base de datos."
  ["⚠ Não achei {1} ao lado do dump: o banco voltou, os ANEXOS não."]="⚠ No encontré {1} ao lado do dump: o banco voltou, os ANEXOS não."
  ["Reinicie o app: docker compose {1} restart app"]="Reinicia el app: docker compose {1} restart app"
  ["  a senha do banco está guardada em {1} (chmod 600)"]="  la contraseña de la base de datos está guardada en {1} (chmod 600)"
  ["✖ Falta o token de acesso do Supabase."]="✖ Falta el token de acceso de Supabase."
  ["  1. Abra https://supabase.com/dashboard/account/tokens"]="  1. Abre https://supabase.com/dashboard/account/tokens"
  ["  2. Generate new token, dê um nome (ex.: deskcommcrm) e copie"]="  2. Generate new token, dale un nombre (ej.: HYPECORE) y copia"
  ["  3. Rode:  export SUPABASE_ACCESS_TOKEN=sbp_...  e tente de novo"]="  3. Ejecuta:  export SUPABASE_ACCESS_TOKEN=sbp_...  y prueba de nuevo"
  ["Descobrindo a organização"]="Descubriendo la organización"
  ["Não achei nenhuma organização. Confira o token."]="No encontré ninguna organización. Verifica el token."
  ["✓ organização: {1} ({2})"]="✓ organización: {1} ({2})"
  ["SUPABASE_DB_PASS tem caractere fora de [A-Za-z0-9_.~-]: ele entraria cru na connection string e partiria o host no meio. Escolha outra ou deixe o script gerar."]="SUPABASE_DB_PASS tiene un carácter fuera de [A-Za-z0-9_.~-]: entraría crudo en la connection string y partiría el host por la mitad. Elige otra o deja que el script la genere."
  ["      senha do banco: a de SUPABASE_DB_PASS (definida por você)"]="      contraseña de la base de datos: la de SUPABASE_DB_PASS (definida por ti)"
  ["      senha do banco: a que já estava guardada para este projeto (não gerei outra)"]="      contraseña de la base de datos: la que ya estaba guardada para este proyecto (no generé otra)"
  ["não consegui gerar a senha do banco (só {1} caracteres). Rode de novo."]="no pude generar la contraseña de la base de datos (solo {1} caracteres). Ejecuta de nuevo."
  ["      senha do banco: nova"]="      contraseña de la base de datos: nueva"
  ["      guardada em {1} (chmod 600): se um passo falhar, ela não se perde"]="      guardada en {1} (chmod 600): si un paso falla, no se pierde"
  ["      ⚠ não consegui guardar a senha em {1} — anote-a antes de seguir"]="      ⚠ no pude guardar la contraseña en {1} — anótala antes de seguir"
  ["Criando o projeto '{1}' em {2}"]="Creando el proyecto '{1}' en {2}"
  ["Resposta da API:"]="Respuesta de la API:"
  ["Não consegui criar o projeto."]="No pude crear el proyecto."
  ["✓ projeto criado: {1}"]="✓ proyecto creado: {1}"
  ["Aguardando o banco subir"]="Esperando que la base de datos levante"
  ["      Projeto novo leva de 2 a 5 minutos para ficar de pé. Pode deixar rodando."]="      Un proyecto nuevo tarda de 2 a 5 minutos en quedar en pie. Puedes dejarlo corriendo."
  ["Projeto entrou em '{1}' — verifique em supabase.com/dashboard/project/{2}"]="El proyecto entró en '{1}' — verifica en supabase.com/dashboard/project/{2}"
  ["Não ficou pronto em 10 minutos. Veja em supabase.com/dashboard/project/{1}"]="No quedó listo en 10 minutos. Mira en supabase.com/dashboard/project/{1}"
  ["✓ banco no ar (levou {1}m{2}s)"]="✓ base de datos en pie (tardó {1}m{2}s)"
  ["Buscando as chaves de API"]="Buscando las claves de API"
  ["Não consegui ler anon/service_role."]="No pude leer anon/service_role."
  ["✓ anon e service_role obtidas"]="✓ anon y service_role obtenidas"
  ["Descobrindo o host do pooler (testando conexão real)"]="Descubriendo el host del pooler (probando una conexión real)"
  ["Nenhum host de pooler respondeu. Pegue a Session pooler em Settings > Database."]="Ningún host de pooler respondió. Toma la Session pooler en Settings > Database."
  ["  ⚠ A senha do banco NÃO é recuperável pela API depois. Guarde agora."]="  ⚠ La contraseña de la base de datos NO se puede recuperar por la API después. Guárdala ahora."
  ["     Cópia local em {1} (chmod 600) — apague depois de colar no .env."]="     Copia local en {1} (chmod 600) — bórrala después de pegarla en el .env."
  ["     Painel: https://supabase.com/dashboard/project/{1}"]="     Panel: https://supabase.com/dashboard/project/{1}"
  ["  Cole as 4 linhas abaixo no seu .env (ou redirecione: >> .env)"]="  Pega las 4 líneas de abajo en tu .env (o redirige: >> .env)"
  ["⚠ Já há uma atualização em andamento pelo painel (ou por outro terminal) — esta execução saiu sem fazer nada."]="⚠ Ya hay una actualización en curso desde el panel (o desde otra terminal) — esta ejecución salió sin hacer nada."
  ["  O cadeado é o '{1}/.update.lock'. Duas atualizações ao mesmo tempo aplicariam o"]="  El bloqueo es '{1}/.update.lock'. Dos actualizaciones al mismo tiempo aplicarían el"
  ["  mesmo supabase/baseline.sql no MESMO banco em paralelo — foi o que produziu o par de erros"]="  mismo supabase/baseline.sql en la MISMA base de datos en paralelo — fue lo que produjo el par de errores"
  ["  'cannot change name of input parameter' do incidente 1.118 → 1.119."]="  'cannot change name of input parameter' del incidente 1.118 → 1.119."
  ["  Não parei serviço, não baixei código, não toquei no backup nem no banco."]="  No detuve servicios, no descargué código, no toqué el backup ni la base de datos."
  ["  Espere a atualização em andamento terminar e rode este comando de novo."]="  Espera a que la actualización en curso termine y ejecuta este comando de nuevo."
  ["  Para acompanhar a que está rodando:  tail -f {1}/.update.log"]="  Para seguir la que está corriendo:  tail -f {1}/.update.log"
  ["⚠ O comando 'flock' não existe neste servidor: sigo SEM o cadeado que impede duas atualizações ao mesmo tempo. Não clique em \"Atualizar agora\" no painel enquanto esta estiver rodando."]="⚠ El comando 'flock' no existe en este servidor: sigo SIN el bloqueo que impide dos actualizaciones al mismo tiempo. No hagas clic en \"Actualizar ahora\" en el panel mientras esta esté corriendo."
  ["Atualização interrompida para não quebrar a instalação que está no ar."]="Actualización interrumpida para no romper la instalación que está en pie."
  ["Atualização interrompida para não mexer no Supabase de outra instalação."]="Actualización interrumpida para no tocar el Supabase de otra instalación."
  ["⚠ Sem SMTP no CRM: 'esqueci a senha' e a confirmação de cadastro não enviam e-mail. Configure em /admin/email e rode bash hostgator-setup-kit/update.sh de novo (ele roda mesmo sem versão nova) — é ele que leva o SMTP ao serviço de login."]="⚠ Sin SMTP en el CRM: 'olvidé la contraseña' y la confirmación de registro no envían correo. Configúralo en /admin/email y ejecuta bash hostgator-setup-kit/update.sh de nuevo (corre aunque no haya versión nueva) — es el que lleva el SMTP al servicio de inicio de sesión."
  ["Procurando atualizações"]="Buscando actualizaciones"
  ["⚠ não consegui falar com o GitHub — sigo com o código que já está aqui."]="⚠ no pude hablar con GitHub — sigo con el código que ya está aquí."
  ["Não encontrei nenhuma versão publicada para instalar. (Tag existir não basta: o alvo é a última release estável publicada no GitHub. Se o servidor não conseguiu falar com a API, tente de novo mais tarde; para instalar uma versão específica, passe --to vX.Y.Z.)"]="No encontré ninguna versión publicada para instalar. (Que exista un tag no basta: el objetivo es la última release estable publicada en GitHub. Si el servidor no pudo hablar con la API, prueba de nuevo más tarde; para instalar una versión específica, pasa --to vX.Y.Z.)"
  ["Não conheço a versão {1} aqui. Confira o nome (ex.: v1.1.0) ou tente de novo quando o servidor conseguir falar com o GitHub."]="No conozco la versión {1} aquí. Verifica el nombre (ej.: v1.1.0) o prueba de nuevo cuando el servidor pueda hablar con GitHub."
  ["⚠ Havia um aviso de manutenção preso de uma atualização anterior — removido."]="⚠ Había un aviso de mantenimiento atascado de una actualización anterior — eliminado."
  ["  Enquanto ele estava de pé, o CRM respondia 503 para todo mundo."]="  Mientras estuvo en pie, el CRM respondía 503 a todo el mundo."
  ["  A atualização anterior não terminou. Para concluí-la:"]="  La actualización anterior no terminó. Para concluirla:"
  ["✓ Você já está na versão mais recente ({1}). Nada a atualizar."]="✓ Ya estás en la versión más reciente ({1}). Nada que actualizar."
  ["Refazendo a versão {1}, como pedido (--force): banco de novo, e confere o app."]="Rehaciendo la versión {1}, como se pidió (--force): base de datos de nuevo, y verifica el app."
  ["Refazendo a versão {1}, como pedido (--force): backup e banco de novo, e confere o app."]="Rehaciendo la versión {1}, como se pidió (--force): backup y base de datos de nuevo, y verifica el app."
  ["O código já está na {1}, mas o app está rodando uma imagem antiga. Vou atualizar a imagem."]="El código ya está en {1}, pero el app está corriendo una imagen antigua. Voy a actualizar la imagen."
  ["Vou atualizar para a versão {1} com segurança."]="Voy a actualizar a la versión {1} de forma segura."
  ["Conferindo o espaço em disco"]="Verificando el espacio en disco"
  ["✓ espaço em disco: {1} livres; esta atualização pede {2}"]="✓ espacio en disco: {1} livres; esta atualização pede {2}"
  ["Conferindo se dá para atualizar (preflight)"]="Verificando si se puede actualizar (preflight)"
  ["✓ preflight — o Docker respondeu; construção local pedida (DESKCOMM_BUILD_LOCAL), sem depender do registro."]="✓ preflight — Docker respondió; construcción local pedida (DESKCOMM_BUILD_LOCAL), sin depender del registro."
  ["✓ preflight — as quatro imagens da {1} estão prontas no registro."]="✓ preflight — las cuatro imágenes de {1} están listas en el registro."
  ["Volta para a {1} — a vigência pós-atualização não re-arma: quem está voltando não vigia."]="Regresa a {1} — la vigencia posterior a la actualización no se rearma: quien está volviendo no vigila."
  ["Backup de segurança (antes de mexer no banco)"]="Backup de seguridad (antes de tocar la base de datos)"
  ["✓ backup feito. Ele só volta num banco VAZIO, não por cima deste (restore.sh; ver hostgator-setup-kit/README.md)."]="✓ backup hecho. Solo vuelve en una base de datos VACÍA, no encima de esta (restore.sh; ver hostgator-setup-kit/README.md)."
  ["O backup preventivo falhou. Atualização automática interrompida para proteger os dados."]="El backup preventivo falló. Actualización automática interrumpida para proteger los datos."
  ["⚠ o backup falhou. A atualização NÃO apaga dados (só reorganiza os contatos),"]="⚠ el backup falló. La actualización NO borra datos (solo reorganiza los contactos),"
  ["  mas o ideal é ter backup."]="  pero lo ideal es tener backup."
  ["Atualização cancelada pelo operador para investigar a falha do backup."]="Actualización cancelada por el operador para investigar el fallo del backup."
  ["Baixando o código novo"]="Descargando el código nuevo"
  ["O Supabase desta VPS não subiu (erro acima). NÃO mexi no banco do CRM."]="El Supabase de esta VPS no levantó (error de arriba). NO toqué la base de datos del CRM."
  ["Atualizando o banco de dados"]="Actualizando la base de datos"
  ["  Parte não aplicou porque o banco seguiu ocupado ou fora de alcance nas {1} passadas."]="  Una parte no se aplicó porque la base de datos siguió ocupada o fuera de alcance en las {1} pasadas."
  ["  Confira se o banco está no ar e repita a atualização, de preferência num horário de pouco"]="  Verifica si la base de datos está en pie y repite la actualización, de preferencia en un horario de poco"
  ["  movimento (reaplica o banco; o site pode piscar por alguns segundos):"]="  movimiento (reaplica la base de datos; el sitio puede parpadear por unos segundos):"
  ["  Há erros de PERMISSÃO, e esses repetir não cura: a conexão do .env não é o dono do banco."]="  Hay errores de PERMISO, y repetirlos no los cura: la conexión del .env no es el dueño de la base de datos."
  ["  Num Supabase próprio, declare SUPABASE_DB_ADMIN_URL no .env — é ela que roda o schema — e"]="  En un Supabase propio, declara SUPABASE_DB_ADMIN_URL en el .env — es la que corre el esquema — y"
  ["  repita a atualização:"]="  repite la actualización:"
  ["  O resto dos erros acima repetir não cura: guarde a mensagem e peça ajuda."]="  El resto de los errores de arriba, repetirlos no los cura: guarda el mensaje y pide ayuda."
  ["  O backup feito antes desta atualização NÃO volta por cima deste banco (o restore.sh só"]="  El backup hecho antes de esta actualización NO vuelve encima de esta base de datos (restore.sh solo"
  ["  restaura num banco vazio). Se precisar voltar o banco ao estado anterior, peça ajuda."]="  restaura en una base de datos vacía). Si necesitas volver la base de datos al estado anterior, pide ayuda."
  ["✓ banco atualizado na passada {1} — as anteriores não aplicaram tudo (banco ocupado ou conexão instável; o que faltou está listado acima)."]="✓ base de datos actualizada en la pasada {1} — las anteriores no aplicaron todo (base de datos ocupada o conexión inestable; lo que faltó está listado arriba)."
  ["✓ banco atualizado (e conversas reorganizadas, se havia bagunça)."]="✓ base de datos actualizada (y conversaciones reorganizadas, si había desorden)."
  ["⚠ Apareceram avisos no banco que NÃO são os esperados:"]="⚠ Aparecieron avisos en la base de datos que NO son los esperados:"
  ["  O app pode ainda funcionar."]="  El app puede seguir funcionando."
  ["⚠ Faltaram regras de isolamento. Recriando exatamente as que faltam…"]="⚠ Faltaron reglas de aislamiento. Recreando exactamente las que faltan…"
  ["⛔ REGRAS DE ISOLAMENTO AUSENTES — NÃO use o sistema até resolver."]="⛔ REGLAS DE AISLAMIENTO AUSENTES — NO uses el sistema hasta resolverlo."
  ["   Sem elas o banco NEGA a leitura em silêncio: telas aparecem VAZIAS,"]="   Sin ellas la base de datos NIEGA la lectura en silencio: las pantallas aparecen VACÍAS,"
  ["   sem erro nenhum, e isso é indistinguível de 'não há dados'."]="   sin ningún error, y eso es indistinguible de 'no hay datos'."
  ["   O log do banco está em .deskcomm-banco.log — mande-o para o suporte."]="   El log de la base de datos está en .deskcomm-banco.log — mándalo al soporte."
  ["   O backup NÃO volta por cima deste banco (restore.sh só em banco vazio): peça ajuda."]="   El backup NO vuelve encima de esta base de datos (restore.sh solo en base de datos vacía): pide ayuda."
  ["✓ regras de isolamento conferidas ({1} declaradas, todas no lugar)."]="✓ reglas de aislamiento verificadas ({1} declaradas, todas no lugar)."
  ["⚠ supabase/baseline.sql não encontrado — pulei a parte do banco."]="⚠ supabase/baseline.sql no encontrado — me salté la parte de la base de datos."
  ["O banco NÃO terminou limpo e os erros acima repetir não cura: a migration NÃO chegou. A atualização PARA aqui."]="La base de datos NO terminó limpia y los errores de arriba, repetirlos no los cura: la migración NO llegó. La actualización SE DETIENE aquí."
  ["Baixando a versão nova do app e reiniciando"]="Descargando la versión nueva del app y reiniciando"
  ["  (preparei as credenciais da chamada de voz no .env — ela segue DESLIGADA)"]="  (preparé las credenciales de la llamada de voz en el .env — sigue DESACTIVADA)"
  ["⚠ O pull das imagens da versão {1} falhou na primeira tentativa."]="⚠ El pull de las imágenes de la versión {1} falló en el primer intento."
  ["  Queda transitória de rede/CDN é comum: vou tentar o pull UMA vez mais."]="  Una caída transitoria de red/CDN es común: voy a intentar el pull UNA vez más."
  ["✓ O pull passou na segunda tentativa — nada será construído aqui por causa dele."]="✓ El pull pasó en el segundo intento — no se construirá nada aquí por eso."
  ["⚠ Não consegui puxar todas as imagens da versão {1} (nem na retentativa)."]="⚠ No pude descargar todas las imágenes de la versión {1} (ni en el reintento)."
  ["  A do app veio; o que faltar é construído aqui (mais lento, mesmo resultado)."]="  La del app vino; lo que falte se construye aquí (más lento, mismo resultado)."
  ["  A construção leva a versão e a revisão junto (#5196): não é imagem anônima."]="  La construcción lleva la versión y la revisión junto (#5196): no es una imagen anónima."
  ["⚠ Não consegui puxar a imagem do APP na versão {1} (nem na retentativa)."]="⚠ No pude descargar la imagen del APP en la versión {1} (ni en el reintento)."
  ["  Causas comuns: a versão ainda está publicando, ou o pacote está privado no GHCR."]="  Causas comunes: la versión todavía se está publicando, o el paquete está privado en GHCR."
  ["  Vou tentar subir mesmo assim — se o up -d falhar, quem decide o passo"]="  Voy a intentar levantar de todos modos — si el up -d falla, quien decide el paso"
  ["  seguinte é a recuperação: com o registro respondendo ela constrói as"]="  siguiente es la recuperación: con el registro respondiendo, construye las"
  ["  imagens desta versão aqui (15 a 25 min); sem resposta do registro ela"]="  imágenes de esta versión aquí (15 a 25 min); sin respuesta del registro"
  ["  recusa, de propósito, para não gastar a memória desta VPS."]="  se niega, a propósito, para no gastar la memoria de esta VPS."
  ["  Se não subir, rode de novo em alguns minutos."]="  Si no levanta, ejecuta de nuevo en unos minutos."
  ["✖ A atualização não terminou: o registro de imagens não responde, e a construção local está DESLIGADA por padrão."]="✖ La actualización no terminó: el registro de imágenes no responde, y la construcción local está DESACTIVADA por defecto."
  ["  Sem resposta do registro (DNS/rede) a construção local gastaria a memória"]="  Sin respuesta del registro (DNS/red), la construcción local gastaría la memoria"
  ["  desta VPS e deixaria os serviços parados — é exatamente o defeito da #1955."]="  de esta VPS y dejaría los servicios detenidos — es exactamente el defecto de la #1955."
  ["  A versão anterior volta sozinha no fim desta saída; o diagnóstico fica em:"]="  La versión anterior vuelve sola al final de esta salida; el diagnóstico queda en:"
  ["  Para construir as imagens aqui DE PROPÓSITO (mais lento, exige memória):"]="  Para construir las imágenes aquí A PROPÓSITO (más lento, exige memoria):"
  ["✖ A atualização não terminou: nem as imagens prontas desta versão nem a construção aqui funcionaram."]="✖ La actualización no terminó: ni las imágenes listas de esta versión ni la construcción aquí funcionaron."
  ["  A versão anterior volta sozinha no fim desta saída. O erro está logo acima;"]="  La versión anterior vuelve sola al final de esta salida. El error está justo arriba;"
  ["  para reproduzir só a construção: docker compose {1} -f {2} build"]="  para reproducir solo la construcción: docker compose {1} -f {2} build"
  ["✓ proxy externo ({1}): o Caddy não é usado aqui — nada a recarregar"]="✓ proxy externo ({1}): Caddy no se usa aquí — nada que recargar"
  ["Conferindo se o app voltou no ar"]="Verificando si el app volvió a estar en pie"
  ["✖ O app respondeu, mas estes serviços NÃO subiram: {1}"]="✖ El app respondió, pero estos servicios NO levantaron: {1}"
  ["  Voltando para a versão anterior automaticamente — o desfecho está no fim desta saída."]="  Volviendo a la versión anterior automáticamente — el desenlace está al final de esta salida."
  ["⚠ App no ar e saudável, mas o banco NÃO terminou limpo — o que fazer está no fim desta saída."]="⚠ App en pie y saludable, pero la base de datos NO terminó limpia — qué hacer está al final de esta salida."
  ["✓ Atualização concluída — app no ar e saudável."]="✓ Actualización terminada — app en pie y saludable."
  ["  (as três imagens desta versão foram construídas aqui nesta VPS: as"]="  (las tres imágenes de esta versión se construyeron aquí en esta VPS: las"
  ["   prontas não servem para a arquitetura dela. Toda atualização aqui"]="   listas no sirven para su arquitectura. Toda actualización aquí"
  ["   segue o mesmo caminho — é mais lento e não precisa de nada manual.)"]="   sigue el mismo camino — es más lento y no necesita nada manual.)"
  ["  (de quebra: a versão de {1} estava solta e foi fixada agora)"]="  (de paso: la versión de {1} estaba suelta y se fijó ahora)"
  ["⚠ Atualizei, mas o app não respondeu 'ok'. Veja os logs:"]="⚠ Actualicé, pero el app no respondió 'ok'. Mira los logs:"
  ["Conferindo as automações"]="Verificando las automatizaciones"
  ["Liberando espaço das imagens antigas"]="Liberando espacio de las imágenes antiguas"
  ["Atenção: o banco NÃO terminou limpo nesta atualização"]="Atención: la base de datos NO terminó limpia en esta actualización"
  ["  Os avisos completos estão no passo \"Atualizando o banco de dados\", acima."]="  Los avisos completos están en el paso \"Actualizando la base de datos\", arriba."
  ["Não consegui identificar o sistema operacional. Este instalador requer Ubuntu."]="No pude identificar el sistema operativo. Este instalador requiere Ubuntu."
  ["Distribuição não suportada ({1}). Em outro Linux, use diretamente hostgator-setup-kit/install.sh."]="Distribución no soportada ({1}). En otro Linux, usa directamente hostgator-setup-kit/install.sh."
  ["Arquitetura {1} não suportada pelas imagens de produção publicadas (linux/amd64 e linux/arm64)."]="Arquitectura {1} no soportada por las imágenes de producción publicadas (linux/amd64 y linux/arm64)."
  ["Instalador canônico não encontrado em {1}. Execute este arquivo dentro do repositório completo."]="Instalador canónico no encontrado en {1}. Ejecuta este archivo dentro del repositorio completo."
  ["docker-compose.prod.yml não encontrado na raiz do projeto."]="docker-compose.prod.yml no encontrado en la raíz del proyecto."
  ["Execute como root ou instale sudo para preparar o Ubuntu."]="Ejecuta como root o instala sudo para preparar Ubuntu."
  ["Não consegui obter permissão administrativa com sudo."]="No pude obtener permiso administrativo con sudo."
  ["Preparando dependências básicas do Ubuntu"]="Preparando dependencias básicas de Ubuntu"
  ["Um repositório APT externo falhou; tentarei usar os índices válidos já disponíveis."]="Un repositorio APT externo falló; intentaré usar los índices válidos ya disponibles."
  ["Docker ainda não está instalado."]="Docker todavía no está instalado."
  ["Instalando Docker Engine e Docker Compose"]="Instalando Docker Engine y Docker Compose"
  ["Docker foi instalado, mas não apareceu no PATH."]="Docker se instaló, pero no apareció en el PATH."
  ["Docker Compose v2 não está disponível."]="Docker Compose v2 no está disponible."
  ["Docker Compose v2 não está disponível para root."]="Docker Compose v2 no está disponible para root."
  ["O grupo docker só vale após novo login; esta primeira instalação continuará com sudo."]="El grupo docker solo vale después de un nuevo inicio de sesión; esta primera instalación seguirá con sudo."
  ["Seu usuário não acessa o daemon Docker; a instalação continuará com sudo."]="Tu usuario no accede al daemon de Docker; la instalación seguirá con sudo."
  ["O daemon Docker não está rodando ou não pode ser acessado."]="El daemon de Docker no está corriendo o no se puede acceder a él."
  ["Iniciando a instalação inteligente de produção"]="Iniciando la instalación inteligente de producción"
)
fi

# t <texto-modelo-em-pt-BR> [valor-de-{1}] [valor-de-{2}]…
# Devolve o texto pronto: em es quando IDIOMA_CLI=es E existe tradução na
# tabela; em pt-BR em qualquer outro caso — padrão do kit, e também a rede de
# segurança de uma mensagem nova ainda sem entrada na tabela (nunca uma tela
# em branco por falta de tradução).
#
# Os {N} são trocados em DUAS passadas: primeiro viram um marcador que texto
# nenhum contém, depois recebem o argumento. Numa passada só, um argumento que
# trouxesse "{2}" dentro (um caminho, uma URL, uma saída de comando) seria
# trocado de novo pelo segundo argumento.
# As atribuições abaixo NÃO levam aspas externas de propósito: em bash 4.2 as aspas
# internas do padrão e da substituição viram literais quando a expansão inteira está
# entre aspas (saía `("1")` em vez de `(x)`); numa atribuição não há separação de
# palavras, então as aspas externas nada protegiam. Chave vazia devolve vazio — em es,
# `_ES[""]` aborta o script com "bad array subscript".
t() {
  local chave="${1-}"; shift || true
  local texto="$chave" idioma="${IDIOMA_CLI:-${DESKCOMM_IDIOMA_CLI:-es}}"
  case "$idioma" in pt-BR | es) ;; *) idioma=es ;; esac
  if [ -n "$chave" ] && [ "$idioma" = "es" ] && [ "$_I18N_TABELA" = "1" ] && [ "${_ES[$chave]+isset}" = "isset" ]; then
    texto="${_ES[$chave]}"
  fi
  local i arg n=$#
  for ((i = 1; i <= n; i++)); do
    texto=${texto//"{$i}"/$'\x01'"$i"$'\x02'}
  done
  i=1
  for arg in "$@"; do
    texto=${texto//$'\x01'"$i"$'\x02'/"$arg"}
    i=$((i + 1))
  done
  printf '%s' "$texto"
}

# Lê DESKCOMM_IDIOMA_CLI de um .env SEM executá-lo (nunca `source`): só a linha
# exata da chave e só os dois valores válidos. Devolve 1 se não achar.
_i18n_idioma_do_env() {
  local arq="$1" linha val
  [ -f "$arq" ] || return 1
  # A ÚLTIMA ocorrência vence (é o que `load_env` faz) e um fim de linha CRLF não
  # invalida o valor.
  linha="$(grep -E '^DESKCOMM_IDIOMA_CLI=' "$arq" 2>/dev/null | tail -n 1)" || return 1
  [ -n "$linha" ] || return 1
  val="${linha#DESKCOMM_IDIOMA_CLI=}"; val="${val%$'\r'}"
  val="${val#\"}"; val="${val%\"}"; val="${val#\'}"; val="${val%\'}"
  case "$val" in
    pt-BR | es) printf '%s' "$val" ;;
    *) return 1 ;;
  esac
}

# Em bash sem a tabela (< 4.4) o espanhol não existe. Avisa, em português e em
# espanhol e no stderr, só a quem o pediu (variável ou .env) ou a quem seria
# perguntado; quem não pediu nada segue em português sem ruído novo.
_i18n_avisar_bash_antigo() {
  local pediu=0
  [ "${DESKCOMM_IDIOMA_CLI:-}" = "es" ] && pediu=1
  [ "$(_i18n_idioma_do_env ./.env || _i18n_idioma_do_env "${REPO_DIR:-deskcommcrm}/.env" || true)" = "es" ] && pediu=1
  if [ "${NONINTERACTIVE:-0}" != "1" ] && [ -t 0 ]; then pediu=1; fi
  [ "$pediu" = "1" ] || return 0
  printf '%s\n' "Aviso: bash ${BASH_VERSION%%[( ]*} — o espanhol exige bash 4.4 ou superior; a instalação segue em português." >&2
  printf '%s\n' "Aviso: el español requiere bash 4.4 o superior; la instalación seguirá en portugués." >&2
}

# Decide o idioma da CLI — o primeiro passo do install.sh, antes de qualquer
# outra saída, para o resto da instalação já nascer no idioma escolhido.
# Ordem, e a primeira que responder vence:
#   1. DESKCOMM_IDIOMA_CLI (pt-BR ou es) no ambiente — escolha explícita, também
#      para quem roda com --yes ou fora de terminal;
#   2. a linha guardada no .env de uma execução anterior (o da pasta atual ou o
#      de $REPO_DIR): a instalação NÃO pergunta de novo, e uma reexecução com
#      --yes mantém o idioma escolhido em vez de sobrescrevê-lo com pt-BR;
#   3. a pergunta, só se interativo (com --yes ou sem terminal, fica em pt-BR).
perguntar_idioma_cli() {
  local salvo=""
  if [ "$_I18N_TABELA" != "1" ]; then
    _i18n_avisar_bash_antigo
    IDIOMA_CLI=pt-BR
    return 0
  fi
  case "${DESKCOMM_IDIOMA_CLI:-}" in
    pt-BR | es) IDIOMA_CLI="$DESKCOMM_IDIOMA_CLI"; return 0 ;;
  esac
  salvo="$(_i18n_idioma_do_env ./.env || _i18n_idioma_do_env "${REPO_DIR:-deskcommcrm}/.env" || true)"
  if [ -n "$salvo" ]; then
    IDIOMA_CLI="$salvo"; export DESKCOMM_IDIOMA_CLI="$salvo"; return 0
  fi
  # Sem escolha explícita e sem como perguntar (--yes ou fora de terminal): o
  # padrão do HYPECORE, espanhol. Fica gravado em IDIOMA_CLI para o install.sh
  # persistir no .env (DESKCOMM_IDIOMA_CLI) e as reexecuções não mudarem de idioma.
  if [ "${NONINTERACTIVE:-0}" = "1" ] || [ ! -t 0 ]; then
    IDIOMA_CLI=es
    return 0
  fi
  local resp
  printf '%s\n' "Idioma da instalação / Idioma de la instalación:"
  printf '%s\n' "  1) Português"
  printf '%s\n' "  2) Español"
  printf '%s' "Escolha 1 ou 2 (Enter = 2) / Elige 1 o 2 (Enter = 2): "
  read -r resp || resp=""
  case "$resp" in
    1 | pt | pt-BR | Pt | PT | português | Português | portugues | Portugues) IDIOMA_CLI=pt-BR ;;
    *) IDIOMA_CLI=es ;;
  esac
  export DESKCOMM_IDIOMA_CLI="$IDIOMA_CLI"
}
