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
} as const satisfies Record<string, { es: string }>;
