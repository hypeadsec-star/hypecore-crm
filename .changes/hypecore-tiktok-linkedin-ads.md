---
impacto: capacidade_nova
secao: adicionado
titulo: Nuevas pantallas TikTok Ads y LinkedIn Ads en Análisis, junto a Meta Ads
---

En Análisis › TikTok Ads y Análisis › LinkedIn Ads, quien administra ve cuánto
gastó y cuánto rindió cada campaña (inversión, impresiones, alcance, clics, CTR,
CPC, CPM, resultados y costo por resultado) en los últimos 7, 28 o 90 días, con
un botón "Actualizar". Así la agencia ve todas las plataformas pagas en un solo
lugar. Es solo lectura: no se crea, pausa ni modifica nada en las cuentas
publicitarias, y aquí no se guarda nada más que el token, cifrado.

Cada plataforma se conecta en su propia pantalla de Configuración:

- Configuración › TikTok Ads: el token de acceso de la Marketing API y el ID de
  cada anunciante (advertiser_id), separados por coma. TikTok no permite listar
  las cuentas sin las credenciales de la app, por eso se indican acá.
- Configuración › LinkedIn Ads: el token OAuth con los permisos `r_ads` y
  `r_ads_reporting`, y opcionalmente el número de la cuenta (con o sin
  `urn:li:sponsoredAccount:`). El token de LinkedIn vence a los 60 días: cuando
  la pantalla avise que fue rechazado, hay que generar otro.

Las fallas se explican con la acción que las resuelve: token inválido o vencido,
permiso insuficiente, cuenta no encontrada o límite de llamadas. Las pantallas
nuevas piden rol de gerente para leer y de administrador para conectar, igual
que Meta Ads. Quien ya tenía todo configurado no necesita hacer nada: la
actualización agrega una migración que amplía las plataformas aceptadas por la
conexión de lectura.
