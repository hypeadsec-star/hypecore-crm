/**
 * Los modelos de seguimiento de clínica (`lib/followup/modelos/clinica.ts`) en español.
 *
 * Antes de la 0.4.3 estos textos no tenían traducción: quien instalaba un modelo
 * recibía el flujo con los mensajes en portugués, y el paciente los leía así.
 * `instalar-modelo.ts` pasa cada texto del grafo por `t()` al instalar; esta tabla
 * es lo que `t()` encuentra. Los patrones de respuesta ("quero", "remarcar") también
 * se traducen: un paciente que escribe "quiero" no contiene "quero".
 *
 * Mismas reglas del archivo de origen: ningún texto nombra enfermedad, examen,
 * especialidad, procedimiento ni la clínica.
 */
export const TEXTOS_FOLLOWUP_MODELOS = {
  // Motor de IA: recordatorio que acompaña cada corrección del envío (0.4.3)
  "Ao reescrever, a mensagem ao lead sai no idioma da conversa — o mesmo em que ele escreve —, mesmo que esta correção esteja em português.": {
    es: "Al reescribir, el mensaje al cliente va en el idioma de la conversación (el mismo en que te escribe, normalmente español), aunque esta corrección esté en portugués.",
  },
  // Fachada de entrada (0.4.3)
  "Entrar no CRM": { es: "Entrar al CRM" },

  // Nombres de los modelos
  "Consulta · retomar quem sumiu na marcação": { es: "Consulta · retomar a quien dejó la cita a medias" },
  "Exame · marcar o exame que foi pedido": { es: "Examen · agendar el examen que le pidieron" },
  "Cirurgia · acompanhar a decisão": { es: "Cirugía · acompañar la decisión" },
  "Falta · remarcar quem não veio": { es: "Inasistencia · reagendar a quien no vino" },

  // Etiquetas del lienzo
  "Retoma a marcação": { es: "Retoma la cita" },
  "Espera a resposta": { es: "Espera la respuesta" },
  "Quer marcar": { es: "Quiere agendar" },
  "Quer retomar": { es: "Quiere retomar" },
  "Quer remarcar": { es: "Quiere reagendar" },
  "Pergunta o período": { es: "Pregunta el horario" },
  "Último toque": { es: "Último mensaje" },
  "Oferece marcar": { es: "Ofrece agendar" },
  "Encerra e libera": { es: "Cierra y libera" },
  "Abre para dúvidas": { es: "Abre a dudas" },
  "Oferece rever condições": { es: "Ofrece revisar condiciones" },
  "Convida a retomar": { es: "Invita a retomar" },
  "Deixa a porta aberta": { es: "Deja la puerta abierta" },
  "Oferece outra data": { es: "Ofrece otra fecha" },
  "Pede dia e período": { es: "Pide día y horario" },
  "Encerra o assunto": { es: "Cierra el tema" },
  "Fim: quis marcar": { es: "Fin: quiso agendar" },
  "Fim: respondeu": { es: "Fin: respondió" },
  "Fim: sem resposta": { es: "Fin: sin respuesta" },
  "O paciente respondeu — quem segue a conversa é o atendimento.": {
    es: "El paciente respondió: la conversación la sigue el equipo de atención.",
  },
  "Espera 2 horas": { es: "Espera 2 horas" },
  "Espera 1 dia": { es: "Espera 1 día" },
  "Espera 2 dias": { es: "Espera 2 días" },
  "Espera 3 dias": { es: "Espera 3 días" },
  "Espera 4 dias": { es: "Espera 4 días" },
  "Espera 5 dias": { es: "Espera 5 días" },
  "Espera 10 dias": { es: "Espera 10 días" },
  "Espera 21 dias": { es: "Espera 21 días" },
  "Espera 30 dias": { es: "Espera 30 días" },

  // Lo que se busca en la respuesta del paciente (contiene, sin mayúsculas)
  // Con prefijo para no chocar con ninguna etiqueta suelta de otra pantalla.
  "padrão de resposta: quero": { es: "quiero" },
  "padrão de resposta: remarcar": { es: "reagend" },

  // Mensajes que lee el paciente
  "Oi! Ficamos de acertar o horário da sua consulta e a conversa parou por aqui. Quer que eu veja o que ainda está livre?": {
    es: "¡Hola! Quedamos en cuadrar el horario de tu cita y la conversación se quedó aquí. ¿Quieres que te revise qué horarios siguen libres?",
  },
  "Passando de novo por aqui 🙂 Se ainda quiser marcar, me diz só o melhor período para você — manhã ou tarde — que eu procuro um horário.": {
    es: "Paso de nuevo por aquí 🙂 Si todavía quieres agendar, dime nomás qué te queda mejor, mañana o tarde, y te busco un horario.",
  },
  "Esta é a última vez que eu apareço sobre isso. Se quiser retomar a marcação, é só me responder a qualquer momento. Se preferir deixar para mais para a frente, tudo bem também.": {
    es: "Es la última vez que te escribo sobre esto. Si quieres retomar la cita, respóndeme cuando quieras. Y si prefieres dejarlo para más adelante, también está bien.",
  },
  "Oi! Sobre o exame que foi pedido: quer que eu veja os horários para você? Me responde aqui que eu organizo.": {
    es: "¡Hola! Sobre el examen que te pidieron: ¿quieres que te revise los horarios? Respóndeme por aquí y lo organizo.",
  },
  "Ainda dá para marcar o seu exame. Me diz o período que funciona melhor — manhã ou tarde — e eu procuro uma data.": {
    es: "Todavía puedes agendar tu examen. Dime qué te funciona mejor, mañana o tarde, y te busco una fecha.",
  },
  "Último lembrete sobre o exame 🙂 Se quiser marcar, me responde que eu vejo uma data. E se você já tiver feito em outro lugar, me avisa que eu encerro por aqui.": {
    es: "Último recordatorio sobre el examen 🙂 Si quieres agendarlo, respóndeme y te busco una fecha. Y si ya te lo hiciste en otro lado, avísame y lo dejo aquí.",
  },
  "Oi! Sei que essa decisão não é simples e não tem pressa nenhuma da nossa parte. Ficou alguma dúvida do que foi conversado na consulta? Pode perguntar por aqui.": {
    es: "¡Hola! Sé que esta decisión no es sencilla y no hay ningún apuro de nuestra parte. ¿Te quedó alguna duda de lo que conversamos en la consulta? Puedes preguntarme por aquí.",
  },
  "Passando para saber como você está pensando. Se quiser rever as condições, o preparo ou as datas possíveis, me chama que eu explico tudo de novo com calma.": {
    es: "Paso a saber qué has pensado. Si quieres revisar las condiciones, la preparación o las fechas posibles, escríbeme y te explico todo de nuevo con calma.",
  },
  "Faz um tempo que a gente não conversa sobre o seu caso. Se quiser retomar, me responde aqui que eu vejo uma data com a equipe.": {
    es: "Hace un tiempo que no conversamos sobre tu caso. Si quieres retomarlo, respóndeme por aquí y veo una fecha con el equipo.",
  },
  "Esta é a minha última mensagem sobre isso — não quero incomodar. Se em algum momento você quiser retomar, é só me escrever: o seu histórico continua com a gente.": {
    es: "Este es mi último mensaje sobre esto, no quiero incomodarte. Si en algún momento quieres retomarlo, escríbeme: tu historial sigue con nosotros.",
  },
  "Oi! Vi que a gente não conseguiu se encontrar no horário de hoje. Acontece 🙂 Quer que eu veja outra data para você?": {
    es: "¡Hola! Vi que no pudimos vernos en el horario de hoy. Pasa 🙂 ¿Quieres que te busque otra fecha?",
  },
  "Consigo encaixar você em outro horário. Me diz o dia da semana e o período que funcionam melhor para você.": {
    es: "Te puedo acomodar en otro horario. Dime qué día de la semana y qué horario te quedan mejor.",
  },
  "Se ainda quiser remarcar, é só me responder. Depois desta eu paro de lembrar, para não encher a sua caixa de mensagem 🙂": {
    es: "Si todavía quieres reagendar, respóndeme nomás. Después de este ya no te recuerdo más, para no llenarte los mensajes 🙂",
  },
} as const;
