# Origen del código

Este repositorio es el CRM de HYPECORE. Parte de **DeskcommCRM** (licencia MIT, © 2026 Rafael Melgaço):
https://github.com/melgarafael/DeskcommCRM

- Importado el 29 de noviembre de 2026 desde el commit `581c71abbbe8f7287e76ed8b7838326a52e94e3e`.
- La licencia MIT original se conserva en `LICENSE` (obligatorio para poder modificar y revender).
- Los cambios propios de HYPECORE se hacen encima, en ramas y pull requests, para que cada cambio se vea en GitHub.

## Cambios propios de HYPECORE

| Cambio | Dónde |
|---|---|
| WhatsApp solo por la API oficial de Meta: la pantalla Conexiones ya no ofrece QR, proveedor parceiro ni llamada de voz, y la API rechaza conectarlos. Se puede reactivar con `HYPECORE_PERMITIR_CANAIS_NAO_OFICIAIS=true` (no recomendado). | `lib/channels/solo-oficial.ts` |
| Instalación nace en español, hora de Ecuador y dólares (`APP_LOCALE=es`, `APP_TIMEZONE`, `APP_CURRENCY`). | `.env.example`, `scripts/bootstrap-owner.ts` |
| Tema "HYPECORE" en Apariencia, al estilo de las apps de Apple: negro puro, tarjetas grafito, esquinas grandes, la letra del dispositivo (fuente nueva "Sistema del dispositivo") y el morado de la marca en las acciones. | `lib/aparencia/catalogo.ts`, `lib/aparencia/fontes.ts` |
| Tema oscuro por defecto para quien no eligió uno. | `lib/theme.tsx`, `app/layout.tsx` |
| Pantalla **Inicio** (`/app/inicio`), la primera al entrar: cifras de 7/30/90 días comparadas con el período anterior, gráfica por día, próximas citas, embudo por etapa, de qué anuncio vino cada lead y "Para qué sirve cada sección". También abre la barra de abajo en el celular. | `app/app/inicio`, `lib/inicio/painel.ts`, `lib/navigation/catalogo.ts` |
