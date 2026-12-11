# HYPECORE CRM — Guía de instalación (host + dominio)

Para quien compra el host y el dominio. Orden: **1) comprar → 2) DNS → 3) instalar → 4) revisar → 5) WhatsApp oficial**.

## 1. Qué comprar
| Qué | Mínimo | Nota |
|---|---|---|
| VPS Linux (Ubuntu 22.04/24.04) | 2 vCPU / 4 GB RAM / 40 GB | Con base de datos en Supabase Cloud. Si la base va en el mismo servidor (single-server): 8 GB recomendado. |
| Dominio o subdominio | `crm.tudominio.com` | Si ya tienes un dominio, basta un subdominio. No hace falta comprar uno nuevo. |
| Supabase (base de datos) | Proyecto nuevo | Plan según uso; para demo sirve el gratuito. |

## 2. DNS
Crear un registro **A**: `crm` → IP del VPS. En Cloudflare, nube **gris** (solo DNS) hasta que el instalador termine.

## 3. Instalar (en el VPS, por SSH)
```bash
curl -fsSL https://raw.githubusercontent.com/hypeadsec-star/hypecore-crm/main/hostgator-setup-kit/comecar.sh | bash
```
Si el repositorio es privado, usar una *deploy key* de solo lectura (no dejar tokens en `.git/config`).

Valores para HYPECORE cuando el instalador pregunte:
- Nombre: `HYPECORE`
- Idioma: `2` (Español)
- Color de marca: `#0a74ff`
- Correo y contraseña del dueño: los eliges tú (se guardan solo en tu servidor).

### Imágenes
El instalador descarga `ghcr.io/hypeadsec-star/deskcommcrm`, `deskcomm-worker` y `deskcomm-scheduler`. Se publican desde GitHub Actions (etiqueta `v*` o ejecución manual de *publish-image*). Los paquetes nacen **privados**: en GitHub › Packages, cambiar cada uno a **público** (lo más simple), o hacer `docker login ghcr.io` en el VPS con un token de solo lectura de paquetes.

### Logo oficial
El archivo oficial está en `docs/hypecore/marca/hypecore-logo-oficial.png` (600x155, fondo transparente, se ve bien sobre el tema oscuro). Después de instalar: **Configuración › Marca** → subir ese archivo, y verificar que aparece en el login y en el menú. No se redibuja ni se regenera con IA: siempre este archivo.

## 4. Revisar
- `https://crm.tudominio.com/` responde **200**
- `https://crm.tudominio.com/app` responde **307** (lleva al login)
- Entrar con el dueño → pantalla **Inicio**.

## 5. WhatsApp oficial (API de Meta)
HYPECORE usa solo la API oficial. Lo hace el dueño de la cuenta (nada se automatiza por ti):
1. Meta Business Suite con verificación del negocio.
2. App en Meta for Developers con producto WhatsApp; crear la cuenta WABA y registrar el número.
3. Usuario del sistema con token permanente.
4. En el CRM: **Admin › API Oficial (Meta)** → pegar App ID, App Secret, WABA ID, Phone Number ID, token. Se guardan cifrados en la base.
5. Copiar la URL de webhook y el verify token que muestra la pantalla a Meta.

## Notas
- Esta guía no incluye precios: confirmarlos en cada proveedor.
- Actualizar: `update.sh` del mismo kit. No hay que editar archivos a mano.
