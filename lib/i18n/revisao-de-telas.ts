/**
 * Textos que a revisão página por página da instalação em espanhol achou em
 * português: o logo herdado da tela Marca, os nomes dos provedores de IA, as
 * frases da Evolução da IA (lacunas e boa notícia) e o rótulo do número da
 * empresa. Nenhum dado ou nome empresarial.
 *
 * Os nomes de provedor são marca e saem iguais nos dois idiomas, mas entram aqui
 * porque a tela passa por `t(p.rotulo)` e o guarda de chave dinâmica exige uma
 * linha para cada valor da tabela.
 */
export const TEXTOS_REVISAO_DE_TELAS = {
  "de quem instalou o sistema": { es: "de quien instaló el sistema" },
  // Radar (0.4.6): "Assumir" deixava a dúvida "já me atribuíram?". O botão diz o que faz.
  "Atender eu": { es: "Atender yo" },
  "contato@suaempresa.com": { es: "contacto@tuempresa.com" },
  "interno\nequipe\nfamilia": { es: "interno\nequipo\nfamilia" },
  "socio\nequipe": { es: "socio\nequipo" },
  "Meta, Google, TikTok e LinkedIn Ads: quanto custou cada resultado das campanhas que trazem gente para cá.": {
    es: "Meta, Google, TikTok y LinkedIn Ads: cuánto costó cada resultado de las campañas que te traen gente.",
  },
  "Tira a conversa do assistente e passa para você responder.": {
    es: "Saca la conversación del asistente y te la pasa para que respondas tú.",
  },
  "curtidas e comentários de cada publicação do Facebook.": {
    es: "me gusta y comentarios de cada publicación de Facebook.",
  },

  // Tela de atualização: como o banco terminou (lib/system/update-run.ts).
  "O banco atualizou de uma vez, na primeira passada, sem disputa com o sistema no ar.": {
    es: "La base de datos se actualizó de una vez, en la primera pasada, sin competir con el sistema en línea.",
  },
  "Houve disputa com o sistema usando o banco, mas a primeira passada fechou.": {
    es: "El sistema estaba usando la base de datos al mismo tiempo, pero la primera pasada terminó bien.",
  },
  "O banco estava em disputa com o sistema no ar: foram duas passadas e uma retentativa até a atualização do banco fechar.": {
    es: "La base de datos competía con el sistema en línea: hicieron falta dos pasadas y un reintento para terminar la actualización.",
  },
  "O banco estava em disputa com o sistema no ar: foram 3 passadas e 2 retentativas até a atualização do banco fechar.": {
    es: "La base de datos competía con el sistema en línea: hicieron falta 3 pasadas y 2 reintentos para terminar la actualización.",
  },
  "O banco estava em disputa com o sistema no ar: foram 4 passadas e 3 retentativas até a atualização do banco fechar.": {
    es: "La base de datos competía con el sistema en línea: hicieron falta 4 pasadas y 3 reintentos para terminar la actualización.",
  },
  "O banco estava em disputa com o sistema no ar: foram 5 passadas e 4 retentativas até a atualização do banco fechar.": {
    es: "La base de datos competía con el sistema en línea: hicieron falta 5 pasadas y 4 reintentos para terminar la actualización.",
  },

  "Tipo desativado.": { es: "Tipo desactivado." },
  "Tipo reativado.": { es: "Tipo reactivado." },

  // ─── Provedores de IA (lib/ai/pontos/provedores*.ts) ───
  "Anthropic (Claude)": { es: "Anthropic (Claude)" },
  "OpenAI (GPT)": { es: "OpenAI (GPT)" },
  "OpenAI pela assinatura (ChatGPT)": { es: "OpenAI por suscripción (ChatGPT)" },
  "Google (Gemini)": { es: "Google (Gemini)" },
  OpenRouter: { es: "OpenRouter" },
  DeepSeek: { es: "DeepSeek" },
  Requesty: { es: "Requesty" },
  "AI/ML API": { es: "AI/ML API" },
  "Provedor personalizado (compatível com OpenAI)": {
    es: "Proveedor personalizado (compatible con OpenAI)",
  },
  "Jev (TypeSafe AI)": { es: "Jev (TypeSafe AI)" },
  "ElevenLabs (voz)": { es: "ElevenLabs (voz)" },

  // ─── Evolução da IA: lacunas (components/ai/EvolutionGaps.tsx) ───
  'No funil "{funil}", {n} passo do atendimento não tem etapa correspondente: {passos}.': {
    es: 'En el embudo "{funil}", {n} paso de la atención no tiene etapa correspondiente: {passos}.',
  },
  'No funil "{funil}", {n} passos do atendimento não têm etapa correspondente: {passos}.': {
    es: 'En el embudo "{funil}", {n} pasos de la atención no tienen etapa correspondiente: {passos}.',
  },
  "Quando o agente chega em um desses passos, o card do cliente não se move — ele fica onde está. Às vezes isso é proposital: nem todo funil precisa de uma etapa para cada passo. Mas se você esperava ver esses clientes andarem sozinhos no quadro, é aqui que falta o vínculo — e você mesmo escolhe, passo a passo, para qual etapa o card vai.":
    {
      es: "Cuando el agente llega a uno de esos pasos, la tarjeta del cliente no se mueve: se queda donde está. A veces es a propósito: no todo embudo necesita una etapa para cada paso. Pero si esperabas ver a esos clientes avanzar solos en el tablero, aquí es donde falta el vínculo, y tú mismo eliges, paso a paso, a qué etapa va la tarjeta.",
    },
  "{nomes} é exceção: ele só pode apontar para a etapa de fechamento ou de perda do funil.": {
    es: "{nomes} es una excepción: solo puede apuntar a la etapa de cierre o de pérdida del embudo.",
  },
  "{nomes} são exceção: eles só podem apontar para a etapa de fechamento ou de perda do funil.": {
    es: "{nomes} son una excepción: solo pueden apuntar a la etapa de cierre o de pérdida del embudo.",
  },
  "Se o seu funil não tem essas etapas, isso é com quem instalou o sistema.": {
    es: "Si tu embudo no tiene esas etapas, eso lo resuelve quien instaló el sistema.",
  },
  "Escolher a etapa de cada passo": { es: "Elegir la etapa de cada paso" },
  "{n} pergunta de cliente não encontrou resposta nos seus materiais.": {
    es: "{n} pregunta de un cliente no encontró respuesta en tus materiales.",
  },
  "{n} perguntas de clientes não encontraram resposta nos seus materiais.": {
    es: "{n} preguntas de clientes no encontraron respuesta en tus materiales.",
  },
  "São os assuntos que ainda faltam escrever — cada um deles é uma conversa em que o agente teve que improvisar ou passar adiante.":
    {
      es: "Son los temas que aún faltan por escribir: cada uno es una conversación en la que el agente tuvo que improvisar o derivar.",
    },
  "Abrir a base de conhecimento": { es: "Abrir la base de conocimiento" },
  "Destas, {n} chegou perto:": { es: "De estas, {n} estuvo cerca:" },
  "Destas, {n} chegaram perto:": { es: "De estas, {n} estuvieron cerca:" },
  "havia material parecido, mas não parecido o bastante para o agente arriscar usar. Aqui o conteúdo provavelmente já existe — só está escrito com palavras diferentes das que o cliente usa. Vale reescrever esses materiais com as perguntas do jeito que chegam.":
    {
      es: "había material parecido, pero no lo bastante parecido para que el agente se arriesgara a usarlo. Aquí el contenido probablemente ya existe, solo está escrito con palabras distintas a las que usa el cliente. Vale la pena reescribir esos materiales con las preguntas tal como llegan.",
    },
  "Em {n} conversa o agente não soube para qual atendimento encaminhar e usou o atendimento padrão.":
    {
      es: "En {n} conversación el agente no supo a qué atención derivar y usó la atención predeterminada.",
    },
  "Em {n} conversas o agente não soube para qual atendimento encaminhar e usou o atendimento padrão.":
    {
      es: "En {n} conversaciones el agente no supo a qué atención derivar y usó la atención predeterminada.",
    },
  "Se isso se repete, falta cadastrar esse assunto no roteador do seu número.": {
    es: "Si esto se repite, falta registrar ese tema en el enrutador de tu número.",
  },
  "Em {n} conversa a leitura falhou por problema técnico, e ela caiu no atendimento padrão.": {
    es: "En {n} conversación la lectura falló por un problema técnico y cayó en la atención predeterminada.",
  },
  "Em {n} conversas a leitura falhou por problema técnico, e ela caiu no atendimento padrão.": {
    es: "En {n} conversaciones la lectura falló por un problema técnico y cayeron en la atención predeterminada.",
  },
  "Isso não é configuração: é a IA que não respondeu na hora. Se o número for alto, vale conferir a conexão com o provedor de IA.":
    {
      es: "Esto no es de configuración: es la IA que no respondió a tiempo. Si el número es alto, conviene revisar la conexión con el proveedor de IA.",
    },
  "Conferir a conexão de IA": { es: "Revisar la conexión de IA" },

  // ─── Evolução da IA: a boa notícia ───
  "toda pergunta encontrou resposta nos seus materiais": {
    es: "toda pregunta encontró respuesta en tus materiales",
  },
  "toda conversa achou para onde ir": { es: "toda conversación encontró adónde ir" },
  "todo passo do atendimento tem uma etapa do funil que o recebe": {
    es: "todo paso de la atención tiene una etapa del embudo que lo recibe",
  },
  "ninguém consultou sua base de conhecimento": { es: "nadie consultó tu base de conocimiento" },
  "nenhuma conversa foi encaminhada": { es: "ninguna conversación fue derivada" },
  "você ainda não tem nenhum funil montado": { es: "todavía no tienes ningún embudo armado" },
  "Ainda não dá para dizer se algo está travando: {faltando}. Volte aqui depois que seu agente tiver atendido.":
    {
      es: "Todavía no se puede decir si algo está trabado: {faltando}. Vuelve aquí cuando tu agente haya atendido.",
    },
  "Nada travando neste período: {partes}.": { es: "Nada trabado en este período: {partes}." },
  "Uma ressalva: {faltando} — sobre isso não dá para dizer nem que está bem nem que está mal.": {
    es: "Una salvedad: {faltando}; sobre eso no se puede decir ni que está bien ni que está mal.",
  },
  // ─── Revisão 0.3.1: /admin/sistema, /admin/configuracao e /admin/google ───
  "Não cria porta no menu do CRM: o lugar é cadastrado na configuração do serviço, na Agenda, e escolhido ao reservar.":
    {
      es: "No crea una entrada en el menú del CRM: el lugar se registra en la configuración del servicio, en la Agenda, y se elige al reservar.",
    },
  "Não cria porta no menu do CRM: por enquanto o recebimento é registrado pela API, em /api/v1/conversations/[id]/pagamentos.":
    {
      es: "No crea una entrada en el menú del CRM: por ahora el cobro se registra por la API, en /api/v1/conversations/[id]/pagamentos.",
    },
  "Ligado, a atendente registra numa conversa o valor a cobrar e recebe um endereço de aviso, que ela cola como URL do Webhook ao criar o link de pagamento na InfinitePay. Quando o cliente paga, o aviso marca o recebimento como pago e leva o negócio para a etapa de ganho, se o valor bater com o registrado. Desligado, ninguém registra recebimento e os avisos são recusados; os recebimentos já registrados ficam guardados.":
    {
      es: "Activado, quien atiende registra en una conversación el monto a cobrar y recibe una dirección de aviso, que pega como URL del Webhook al crear el enlace de pago en InfinitePay. Cuando el cliente paga, el aviso marca el cobro como pagado y lleva el negocio a la etapa de ganado, si el monto coincide con el registrado. Desactivado, nadie registra cobros y los avisos se rechazan; los cobros ya registrados quedan guardados.",
    },
  "Chave do serviço de e-mail": { es: "Clave del servicio de correo" },
  "Sem ela o sistema não consegue enviar e-mail nenhum — nem convite para a equipe, nem recuperação de senha.":
    {
      es: "Sin ella el sistema no puede enviar ningún correo: ni invitaciones al equipo ni recuperación de contraseña.",
    },
  "Endereço que aparece como remetente": { es: "Dirección que aparece como remitente" },
  "O e-mail que seus clientes veem como remetente. Precisa ser de um domínio verificado no serviço de e-mail.":
    {
      es: "El correo que tus clientes ven como remitente. Debe ser de un dominio verificado en el servicio de correo.",
    },
  "Cole exatamente isto em “URIs de redirecionamento autorizados”, na tela de credenciais do Google Cloud.":
    {
      es: "Pega exactamente esto en “URIs de redireccionamiento autorizados”, en la pantalla de credenciales de Google Cloud.",
    },
  // ─── 0.3.1: Análise › Redes (orgânico) — /app/ads/organico ───
  "Redes (orgânico)": { es: "Redes (orgánico)" },
  "O que o Facebook e o Instagram entregaram sem anúncio: alcance, interações e melhores publicações.":
    {
      es: "Lo que Facebook e Instagram lograron sin anuncios: alcance, interacciones y mejores publicaciones.",
    },
  "O que as suas Páginas do Facebook e contas de Instagram entregaram sem anúncio. Os números vêm da plataforma na hora — nada fica guardado aqui.":
    {
      es: "Lo que tus Páginas de Facebook y cuentas de Instagram lograron sin anuncios. Los números vienen de la plataforma al momento: aquí no se guarda nada.",
    },
  "Nenhuma conta da Meta conectada.": { es: "Ninguna cuenta de Meta conectada." },
  "Conecte o token de acesso da Meta para ver o desempenho das suas Páginas e do Instagram aqui.":
    {
      es: "Conecta el token de acceso de Meta para ver aquí el rendimiento de tus Páginas y de Instagram.",
    },
  "Peça a quem administra a organização para conectar a conta da Meta em Configurações.": {
    es: "Pídele a quien administra la organización que conecte la cuenta de Meta en Configuración.",
  },
  "Conectar conta da Meta": { es: "Conectar cuenta de Meta" },
  "O token não tem a permissão necessária para ler esta Página. Refaça o token marcando as permissões listadas em Configurações › Meta Ads.":
    {
      es: "El token no tiene el permiso necesario para leer esta Página. Rehaz el token marcando los permisos listados en Configuración › Meta Ads.",
    },
  "Seu papel não permite ver os dados desta tela.": {
    es: "Tu rol no permite ver los datos de esta pantalla.",
  },
  "Falta a permissão pages_show_list no token: sem ela não dá para listar as suas Páginas.": {
    es: "Falta el permiso pages_show_list en el token: sin él no se pueden listar tus Páginas.",
  },
  "Falta a permissão pages_read_engagement no token: sem ela não dá para ler os seguidores e as publicações da Página.":
    {
      es: "Falta el permiso pages_read_engagement en el token: sin él no se pueden leer los seguidores ni las publicaciones de la Página.",
    },
  "Falta a permissão read_insights no token: sem ela não dá para ler alcance, visualizações e interações da Página.":
    {
      es: "Falta el permiso read_insights en el token: sin él no se pueden leer el alcance, las visualizaciones ni las interacciones de la Página.",
    },
  "Falta a permissão instagram_basic no token: sem ela não dá para ler a conta de Instagram e as publicações dela.":
    {
      es: "Falta el permiso instagram_basic en el token: sin él no se pueden leer la cuenta de Instagram ni sus publicaciones.",
    },
  "Falta a permissão pages_read_user_content no token: sem ela não dá para contar as curtidas e os comentários das publicações do Facebook.":
    {
      es: "Falta el permiso pages_read_user_content en el token: sin él no se pueden contar los me gusta ni los comentarios de las publicaciones de Facebook.",
    },
  "Falta a permissão instagram_manage_insights no token: sem ela não dá para ler alcance, visualizações e interações do Instagram.":
    {
      es: "Falta el permiso instagram_manage_insights en el token: sin él no se pueden leer el alcance, las visualizaciones ni las interacciones de Instagram.",
    },
  "Lista de Páginas": { es: "Lista de Páginas" },
  "Facebook: números do período": { es: "Facebook: números del período" },
  "Facebook: publicações": { es: "Facebook: publicaciones" },
  "Instagram: números do período": { es: "Instagram: números del período" },
  "Instagram: publicações": { es: "Instagram: publicaciones" },
  "A plataforma recusou o token de acesso nesta leitura.": {
    es: "La plataforma rechazó el token de acceso en esta lectura.",
  },
  "A plataforma limitou as chamadas nesta leitura. Espere alguns minutos e atualize.": {
    es: "La plataforma limitó las llamadas en esta lectura. Espera unos minutos y actualiza.",
  },
  "A plataforma não respondeu a esta leitura. Tente atualizar em instantes.": {
    es: "La plataforma no respondió a esta lectura. Intenta actualizar en unos instantes.",
  },
  "Em períodos acima de 30 dias o Instagram entrega os números em blocos de 30 dias: o alcance soma os blocos, então quem apareceu em dois deles conta duas vezes.":
    {
      es: "En períodos de más de 30 días Instagram entrega los números en bloques de 30 días: el alcance suma los bloques, así que quien apareció en dos de ellos cuenta dos veces.",
    },
  "Sem texto": { es: "Sin texto" },
  "Interações": { es: "Interacciones" },
  "Comentários": { es: "Comentarios" },
  "Visualizações": { es: "Visualizaciones" },
  "Melhores publicações do período": { es: "Mejores publicaciones del período" },
  "Nenhuma publicação encontrada neste período.": {
    es: "No se encontró ninguna publicación en este período.",
  },
  "Nenhuma Página": { es: "Ninguna Página" },
  "Últimos 28 dias": { es: "Últimos 28 días" },
  "Nenhuma Página encontrada para este token.": {
    es: "No se encontró ninguna Página para este token.",
  },
  "Use um token de usuário do sistema com as Páginas atribuídas a ele no Gerenciador de Negócios, e as permissões listadas em Configurações › Meta Ads.":
    {
      es: "Usa un token de usuario del sistema con las Páginas asignadas en el Administrador de Negocios y los permisos listados en Configuración › Meta Ads.",
    },
  "Esta Página não tem uma conta de Instagram Business ligada.": {
    es: "Esta Página no tiene una cuenta de Instagram Business vinculada.",
  },
  // ─── 0.3.1: Configurações › Meta Ads — permissões da pauta e do orgânico ───
  "Gere o token no Meta for Developers e cole abaixo — ele fica guardado criptografado e nunca é mostrado de volta. O mesmo token lê a pauta paga e o desempenho orgânico (Análise › Redes (orgânico)).":
    {
      es: "Genera el token en Meta for Developers y pégalo abajo: se guarda cifrado y nunca se vuelve a mostrar. El mismo token lee la pauta paga y el rendimiento orgánico (Análisis › Redes (orgánico)).",
    },
  "Permissões necessárias": { es: "Permisos necesarios" },
  "pauta paga: campanhas, custo e resultado.": {
    es: "pauta paga: campañas, costo y resultado.",
  },
  "Páginas do Facebook: seguidores, alcance e publicações.": {
    es: "Páginas de Facebook: seguidores, alcance y publicaciones.",
  },
  "Instagram Business: seguidores, alcance e publicações.": {
    es: "Instagram Business: seguidores, alcance y publicaciones.",
  },
  "Recomendado: um token de “usuário do sistema” do Gerenciador de Negócios, com as contas de anúncios e as Páginas atribuídas a ele, e a validade em “Nunca”. Token de usuário comum expira em cerca de 60 dias e a leitura para sem aviso.":
    {
      es: "Recomendado: un token de «usuario del sistema» del Administrador de Negocios, con las cuentas publicitarias y las Páginas asignadas, y la caducidad en «Nunca». Un token de usuario común vence en unos 60 días y la lectura se detiene sin aviso.",
    },
  "Precisa das permissões listadas acima.": { es: "Necesita los permisos listados arriba." },
  Seguidores: { es: "Seguidores" },
  Curtidas: { es: "Me gusta" },
  Salvos: { es: "Guardados" },
  Compartilhamentos: { es: "Compartidos" },
  Carrossel: { es: "Carrusel" },
  Reel: { es: "Reel" },
} as const satisfies Record<string, { es: string }>;

/**
 * Frases que começam igual e terminam em dado (o nome de uma regra, um código).
 * A tradução casa pelo COMEÇO e leva o resto como veio — o dado nunca se traduz.
 * Só o espanhol, que é o idioma `completo`; os demais caem no português.
 */
export const PREFIXOS_DE_REVISAO_DE_TELAS = [
  { pt: "Não enviei: bloqueado pela regra ", es: "No envié: bloqueado por la regla " },
] as const satisfies ReadonlyArray<{ pt: string; es: string }>;
