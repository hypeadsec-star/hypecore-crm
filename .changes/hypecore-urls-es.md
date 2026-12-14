---
impacto: capacidade_nova
secao: adicionado
titulo: Las direcciones (URL) de la aplicación salen en español
---

Hasta ahora, aunque la interfaz estuviera en español, la barra de direcciones
mostraba palabras en portugués (`/app/settings/atualizacao`). Ahora el menú, el
centro de configuraciones y el inicio generan enlaces en español
(`/app/settings/actualizacion`, `/app/operacion/reportes`, `/app/ventas`…).

Los enlaces antiguos en portugués y los favoritos siguen funcionando: al abrirlos
la dirección se reescribe a la forma en español. Las rutas de la API, las
Server Actions y las solicitudes de datos no cambian.

En una instalación que use la interfaz en portugués, `URLS_EM_ESPANHOL=false`
desactiva la redirección (la ruta en español sigue aceptándose). No hay que
editar ningún archivo para actualizar: el valor por defecto ya está activo.
