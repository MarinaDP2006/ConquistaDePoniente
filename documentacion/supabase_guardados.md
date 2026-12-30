# Supabase: guardado persistente

Proyecto: `conquista-guardados`  
Región: Frankfurt (UE)  
API URL: `https://byvpjdhqprveipjfjzvy.supabase.co`

## Variables del único servicio de Render

En el servicio existente `conquista-de-poniente`, configurar estas variables:

- `SUPABASE_URL=https://byvpjdhqprveipjfjzvy.supabase.co`
- `SUPABASE_SECRET_KEY=<clave secreta del proyecto Supabase>`

La clave debe ser una clave **secret** de servidor (o la antigua `service_role` si el proyecto solo ofrece claves legacy). No usar la clave `anon` ni una `sb_publishable_...`: RLS y los privilegios de las tablas están diseñados para que solo el backend tenga acceso.

Obtener la clave desde Supabase Dashboard → Project Settings → API Keys. Copiarla directamente al campo de valor de `SUPABASE_SECRET_KEY` en Render. No incluirla en Git, código cliente, incidencias, capturas públicas ni conversaciones. No sustituir otras variables de Render.

Después de guardar las variables, Render debe desplegar una revisión que incluya esta integración. Hasta entonces, el servidor conserva el comportamiento anterior de guardado local temporal.

## Esquema y seguridad

- `public.player_profiles`: almacena el hash SHA-256 del token opaco del navegador y marcas temporales.
- `public.player_saves`: una fila por token, con versión y payload JSONB.
- RLS está habilitado en ambas tablas.
- Los roles `anon` y `authenticated` no reciben permisos de tabla.
- El backend usa la clave secreta exclusivamente en peticiones servidor a servidor.
- La base de datos no almacena el token bearer original.

El token identifica un perfil de navegador. Este mecanismo no equivale todavía a cuentas de usuario, recuperación de cuenta ni sincronización entre dispositivos.

## Migración y límites

Las partidas locales existentes se sincronizan cuando el cliente vuelve a conectar con el servidor configurado. No se puede recuperar un archivo que solo existiera en el filesystem efímero de un contenedor Render ya reiniciado o eliminado.

La API mantiene el límite de tamaño existente de 512 KiB por petición. Conviene añadir control de concurrencia/versionado antes de permitir que varios dispositivos escriban simultáneamente sobre el mismo perfil.

## Comprobaciones antes de activar

1. Confirmar que las dos variables están configuradas en el servicio Render, sin revelar sus valores.
2. Desplegar la rama aprobada en el único servicio europeo.
3. Probar `POST /api/session`, `PUT /api/save` y `GET /api/save` con dos tokens diferentes.
4. Comprobar que una partida sobrevive a un redeploy del servicio.
5. Confirmar que la clave secreta nunca aparece en los bundles del navegador ni en los logs.
6. No fusionar a `main` sin aprobación expresa de la directora.
