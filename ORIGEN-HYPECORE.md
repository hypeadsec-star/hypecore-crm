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
| Tema "HYPECORE" en Apariencia: negro, morado eléctrico, lima y brillo azul. | `lib/aparencia/catalogo.ts` |
| Tema oscuro por defecto para quien no eligió uno. | `lib/theme.tsx`, `app/layout.tsx` |
