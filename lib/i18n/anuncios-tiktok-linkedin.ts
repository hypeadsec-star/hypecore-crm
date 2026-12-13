/**
 * Os textos das telas de TikTok Ads e LinkedIn Ads (Análise e Configurações),
 * em espanhol latinoamericano. A chave é o texto em português, como no resto do
 * dicionário; só entra aqui o que `dicionario.ts` ainda não tinha.
 */
export const TEXTOS_ANUNCIOS_TIKTOK_LINKEDIN = {
  // ─── Menu ───
  "Quanto custou cada resultado das campanhas do TikTok.": { es: "Cuánto costó cada resultado de las campañas de TikTok." },
  "Quanto custou cada resultado das campanhas do LinkedIn.": { es: "Cuánto costó cada resultado de las campañas de LinkedIn." },
  "Conectar a conta de anúncios do TikTok para ler o desempenho das campanhas.": { es: "Conectar la cuenta publicitaria de TikTok para leer el rendimiento de las campañas." },
  "Conectar a conta de anúncios do LinkedIn para ler o desempenho das campanhas.": { es: "Conectar la cuenta publicitaria de LinkedIn para leer el rendimiento de las campañas." },

  // ─── Análise: estado vazio e tabela ───
  "TikTok Ads": { es: "TikTok Ads" },
  "LinkedIn Ads": { es: "LinkedIn Ads" },
  "Conecte um token de acesso do TikTok e o id do anunciante para ver as campanhas aqui.": { es: "Conecta un token de acceso de TikTok y el ID del anunciante para ver las campañas aquí." },
  "Conecte um token de acesso do LinkedIn com permissão de leitura de anúncios para ver as campanhas aqui.": { es: "Conecta un token de acceso de LinkedIn con permiso de lectura de anuncios para ver las campañas aquí." },
  "Reproduções de vídeo": { es: "Reproducciones de video" },
  "Exclusão pendente": { es: "Eliminación pendiente" },
  "em análise": { es: "en revisión" },

  // ─── Análise: falhas com a ação que resolve ───
  "O TikTok recusou o token de acesso — ele expirou ou foi revogado. Gere um novo em Configurações › TikTok Ads.": { es: "TikTok rechazó el token de acceso: venció o fue revocado. Genera uno nuevo en Configuración › TikTok Ads." },
  "O LinkedIn recusou o token de acesso — ele expirou (dura 60 dias) ou foi revogado. Gere um novo em Configurações › LinkedIn Ads.": { es: "LinkedIn rechazó el token de acceso: venció (dura 60 días) o fue revocado. Genera uno nuevo en Configuración › LinkedIn Ads." },
  "O token não tem permissão para ler os relatórios desta conta do TikTok. Refaça a autorização do app incluindo a permissão de relatórios.": { es: "El token no tiene permiso para leer los informes de esta cuenta de TikTok. Rehaz la autorización de la app incluyendo el permiso de informes." },
  "O token não tem permissão de leitura de anúncios (r_ads e r_ads_reporting), ou o seu usuário não tem papel nesta conta. Refaça o token no LinkedIn Developers.": { es: "El token no tiene permiso de lectura de anuncios (r_ads y r_ads_reporting), o tu usuario no tiene un rol en esta cuenta. Rehaz el token en LinkedIn Developers." },
  "O TikTok não encontrou esta conta, ou o token não a alcança. Confira o id do anunciante em Configurações › TikTok Ads.": { es: "TikTok no encontró esta cuenta, o el token no la alcanza. Revisa el ID del anunciante en Configuración › TikTok Ads." },
  "O LinkedIn não encontrou esta conta, ou o token não a alcança. Confira o id em Configurações › LinkedIn Ads.": { es: "LinkedIn no encontró esta cuenta, o el token no la alcanza. Revisa el ID en Configuración › LinkedIn Ads." },
  "Informe o id do anunciante do TikTok Ads em Configurações › TikTok Ads.": { es: "Indica el ID del anunciante de TikTok Ads en Configuración › TikTok Ads." },

  // ─── Avisos da leitura (vêm do servidor, em português, e são traduzidos na tela) ───
  "A plataforma não devolveu frequência nem reproduções de vídeo para esta conta.": { es: "La plataforma no devolvió frecuencia ni reproducciones de video para esta cuenta." },
  "A plataforma não devolveu o alcance para este período.": { es: "La plataforma no devolvió el alcance para este período." },
  "Não foi possível ler os nomes das campanhas; elas aparecem pelo número.": { es: "No se pudieron leer los nombres de las campañas; aparecen por su número." },

  // ─── Configurações › TikTok Ads ───
  "Conecte um token de acesso para o sistema ler o desempenho das suas campanhas do TikTok e mostrá-lo em Análise › TikTok Ads. É uma conexão só de leitura: nada é criado, pausado ou alterado na sua conta de anúncios.": { es: "Conecta un token de acceso para que el sistema lea el rendimiento de tus campañas de TikTok y lo muestre en Análisis › TikTok Ads. Es una conexión de solo lectura: no se crea, pausa ni modifica nada en tu cuenta publicitaria." },
  "Crie um app no TikTok for Business (Marketing API), autorize a sua conta de anúncios com a permissão de relatórios e cole abaixo o token de acesso de longa duração. Ele fica guardado criptografado e nunca é mostrado de volta.": { es: "Crea una app en TikTok for Business (Marketing API), autoriza tu cuenta publicitaria con el permiso de informes y pega abajo el token de acceso de larga duración. Se guarda cifrado y nunca se vuelve a mostrar." },
  "O que você precisa": { es: "Qué necesitas" },
  "O token de acesso do anunciante (Access Token).": { es: "El token de acceso del anunciante (Access Token)." },
  "O id de cada conta de anúncios (advertiser_id), que aparece no TikTok Ads Manager. O sistema não consegue listar as contas sozinho: você informa quais ler.": { es: "El ID de cada cuenta publicitaria (advertiser_id), que aparece en TikTok Ads Manager. El sistema no puede listar las cuentas por sí solo: tú indicas cuáles leer." },
  "O Access Token do TikTok Marketing API, com permissão de relatórios.": { es: "El Access Token de la Marketing API de TikTok, con permiso de informes." },
  "ID(s) do anunciante": { es: "ID(s) del anunciante" },
  "Só números. Para mais de uma conta, separe com vírgula; a primeira abre por padrão na tela de TikTok Ads.": { es: "Solo números. Para más de una cuenta, sepáralas con coma; la primera se abre por defecto en la pantalla de TikTok Ads." },
  "Desconectar apaga o token guardado. A tela de TikTok Ads volta a pedir uma conexão, e nenhum dado histórico é perdido — nada é armazenado aqui.": { es: "Desconectar borra el token guardado. La pantalla de TikTok Ads vuelve a pedir una conexión y no se pierde ningún dato histórico: aquí no se almacena nada." },
  "Para trocar apenas os ids das contas, deixe o campo do token em branco — o token guardado é mantido.": { es: "Para cambiar solo los ID de las cuentas, deja el campo del token en blanco: se mantiene el token guardado." },

  // ─── Configurações › LinkedIn Ads ───
  "Conecte um token de acesso para o sistema ler o desempenho das suas campanhas do LinkedIn e mostrá-lo em Análise › LinkedIn Ads. É uma conexão só de leitura: nada é criado, pausado ou alterado na sua conta de anúncios.": { es: "Conecta un token de acceso para que el sistema lea el rendimiento de tus campañas de LinkedIn y lo muestre en Análisis › LinkedIn Ads. Es una conexión de solo lectura: no se crea, pausa ni modifica nada en tu cuenta publicitaria." },
  "Gere o token OAuth no LinkedIn Developers (produto Advertising API) e cole abaixo — ele fica guardado criptografado e nunca é mostrado de volta.": { es: "Genera el token OAuth en LinkedIn Developers (producto Advertising API) y pégalo abajo: se guarda cifrado y nunca se vuelve a mostrar." },
  "listar as contas de anúncios e as campanhas.": { es: "listar las cuentas publicitarias y las campañas." },
  "ler custo, impressões, cliques e resultados.": { es: "leer costo, impresiones, clics y resultados." },
  "Atenção: o token do LinkedIn expira em 60 dias. Quando a tela de LinkedIn Ads avisar que o token foi recusado, gere outro e cole aqui.": { es: "Atención: el token de LinkedIn vence a los 60 días. Cuando la pantalla de LinkedIn Ads avise que el token fue rechazado, genera otro y pégalo aquí." },
  "O número da conta no Campaign Manager (com ou sem urn:li:sponsoredAccount:). Em branco, a tela abre a primeira conta ativa que o token alcançar.": { es: "El número de la cuenta en Campaign Manager (con o sin urn:li:sponsoredAccount:). En blanco, la pantalla abre la primera cuenta activa que alcance el token." },
  "Desconectar apaga o token guardado. A tela de LinkedIn Ads volta a pedir uma conexão, e nenhum dado histórico é perdido — nada é armazenado aqui.": { es: "Desconectar borra el token guardado. La pantalla de LinkedIn Ads vuelve a pedir una conexión y no se pierde ningún dato histórico: aquí no se almacena nada." },

  // ─── Formulário ───
  "Informe o id da conta para poder salvar.": { es: "Indica el ID de la cuenta para poder guardar." },
} as const;
