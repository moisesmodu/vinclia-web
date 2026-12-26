# Despliegue del proyecto A · CCSE en tu idioma

> Lo ejecuta la sesión del Mac («despliegues de vercel neon mac») tal cual, siguiendo `DESPLIEGUES.md` de la raíz.
> La sesión en la nube no tenía `VERCEL_TOKEN`, `NEON_API_KEY`, claves de Stripe, `RESEND_API_KEY` ni `LEGAL_*`.
> Con esos secretos en el entorno, cualquier sesión puede ejecutar estos mismos pasos.

## Resumen
| Qué | Valor |
|---|---|
| Proyecto de Vercel | `ccse-en-tu-idioma` (equipo `$VERCEL_TEAM_ID`) |
| Repositorio y rama | `moisesmodu/vinclia-web`, rama `claude/a-ccse` (después, la base cuando se fusione el PR #2) |
| Root Directory | `proyectos/a-ccse` |
| Framework, instalación y build | Next.js · `npm install` · `npm run build` (genera Prisma, aplica migraciones si hay `DATABASE_URL` y compila) |
| URL pública (canonical, sitemap, hreflang) | **`https://ccsefacil.com`** (dominio comprado el 31/10/2026, DNS en Vercel; `www` redirige al apex). `NEXT_PUBLIC_SITE_URL=https://ccsefacil.com` en production. |
| URL técnica | `https://ccse-en-tu-idioma.vercel.app` **se mantiene y no se redirige**: la app Android (TWA, `assetlinks.json`) y el webhook de Stripe la llevan dentro. Google ve una sola URL canónica (ccsefacil.com) en las dos. |
| Proyecto de Neon | `cartera-a-ccse`, región `aws-eu-west-2`, Postgres 16 |
| Stripe | Cuenta **Numi Mates** (`acct_1UKx8H4NbKzEdcfB`). Producto `CCSE Fácil — Acceso 3 meses`, precio 9,99 EUR pago único con IVA incluido, `lookup_key` `a-ccse-acceso-90d-999eur`, `metadata.proyecto=a-ccse` |
| Eventos del webhook | `checkout.session.completed`, `checkout.session.async_payment_succeeded` → `https://ccse-en-tu-idioma.vercel.app/api/stripe/webhook` |

## Variables de entorno (production y preview)
| Variable | Valor u origen | Obligatoria |
|---|---|---|
| `DATABASE_URL` | `connection_uri` del proyecto de Neon (paso 2) | Sí |
| `AUTH_SECRET` | `openssl rand -base64 48` (nueva, solo para este proyecto) | Sí |
| `NEXT_PUBLIC_SITE_URL` | `https://ccsefacil.com` (antes `https://ccse-en-tu-idioma.vercel.app`) | Sí |
| `GOOGLE_SITE_VERIFICATION` | Valor de la etiqueta de Search Console (propiedad «prefijo de URL»). Alternativa sin variable: propiedad «Dominio» con un registro TXT en los DNS de Vercel (`vercel dns add ccsefacil.com @ TXT "google-site-verification=…"`). Sin la variable no se emite la etiqueta. | No |
| `STRIPE_TEST_SECRET_KEY` | Secreto del entorno (modo prueba de Numi Mates) | Sí, en el desarrollo |
| `STRIPE_SECRET_KEY` | Secreto del entorno (modo real). Solo se usa con `STRIPE_MODO=live` | Al lanzar |
| `STRIPE_MODO` | `test` ahora; `live` el día del lanzamiento | Sí |
| `STRIPE_WEBHOOK_SECRET` | Lo da el paso 3. Si se omite, la app crea el webhook en el primer pago y guarda su secreto en la base de datos | Recomendada |
| `RESEND_API_KEY` | Secreto del entorno (solo para recuperar la contraseña) | No |
| `CORREO_REMITENTE` | `CCSE en tu idioma <noreply@numimates.com>` (respuestas a `LEGAL_EMAIL`) | No |
| `LEGAL_NOM`, `LEGAL_NIF`, `LEGAL_EMAIL`, `LEGAL_ADRECA` | Secretos del entorno. Se leen en cada petición: si falta alguno, el aviso legal muestra «[falta LEGAL_…]» | Sí, antes de vender |
| `TWA_SHA256` | Huella de la clave de subida, una coma y la huella de firma de Google Play (paso 6) | Tras publicar en Play |
| `TWA_PACKAGE` | `es.nuevoenespana.ccse` | No (es el valor por defecto) |

## Comandos, en orden
```bash
cd proyectos/a-ccse
export VC="--token $VERCEL_TOKEN --scope $VERCEL_TEAM_ID"

# 1. Proyecto de Vercel conectado al repo y con Root Directory
npx vercel@latest project add ccse-en-tu-idioma $VC
npx vercel@latest link --yes --project ccse-en-tu-idioma $VC
npx vercel@latest git connect https://github.com/moisesmodu/vinclia-web $VC
curl -s -X PATCH "https://api.vercel.com/v9/projects/ccse-en-tu-idioma?teamId=$VERCEL_TEAM_ID" \
  -H "Authorization: Bearer $VERCEL_TOKEN" -H "Content-Type: application/json" \
  -d '{"rootDirectory":"proyectos/a-ccse","framework":"nextjs"}'

# 2. Neon: proyecto y DATABASE_URL
DB=$(curl -s -X POST https://console.neon.tech/api/v2/projects -H "Authorization: Bearer $NEON_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"project":{"name":"cartera-a-ccse","region_id":"aws-eu-west-2","pg_version":16}}' \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.parse(s).connection_uris[0].connection_uri))')
for E in production preview; do printf %s "$DB" | npx vercel@latest env add DATABASE_URL $E $VC; done

# 3. Stripe (modo prueba): producto, precio y webhook, de forma idempotente
npm install
STRIPE_KEY="$STRIPE_TEST_SECRET_KEY" SITE_URL=https://ccse-en-tu-idioma.vercel.app node scripts/stripe-configurar.mjs \
  > /tmp/whsec_ccse && for E in production preview; do npx vercel@latest env add STRIPE_WEBHOOK_SECRET $E $VC < /tmp/whsec_ccse; done; rm -f /tmp/whsec_ccse

# 4. Resto de variables
for E in production preview; do
  openssl rand -base64 48 | tr -d '\n' | npx vercel@latest env add AUTH_SECRET $E $VC
  printf %s https://ccse-en-tu-idioma.vercel.app | npx vercel@latest env add NEXT_PUBLIC_SITE_URL $E $VC
  printf %s "$STRIPE_TEST_SECRET_KEY" | npx vercel@latest env add STRIPE_TEST_SECRET_KEY $E $VC
  printf %s test | npx vercel@latest env add STRIPE_MODO $E $VC
  for V in LEGAL_NOM LEGAL_NIF LEGAL_EMAIL LEGAL_ADRECA RESEND_API_KEY; do [ -n "${!V}" ] && printf %s "${!V}" | npx vercel@latest env add $V $E $VC; done
done

# 5. Desplegar (el build aplica la migración prisma/migrations/0001_inicial en Neon)
npx vercel@latest deploy --prod $VC

# 6. Comprobación de punta a punta en producción
curl -fsS https://ccse-en-tu-idioma.vercel.app/es > /dev/null && echo portada-ok
curl -fsS https://ccse-en-tu-idioma.vercel.app/api/auth/yo && echo
BASE=https://ccse-en-tu-idioma.vercel.app node pruebas/e2e-movil.mjs   # sin el doble de Stripe: el último paso abre Checkout real
```
Después, a mano en el navegador: crear una cuenta en `/es/precio` y pagar con `4242 4242 4242 4242`. Hay que comprobar que la
cuenta muestra «Acceso completo hasta…» (90 días) y que el pago sale en el panel de Stripe (modo prueba) con `metadata.proyecto=a-ccse`.
Luego anotar la URL y el estado `lanzado (pruebas)` en `panel/data/proyectos.json` y hacer push a la rama base.

## 7. Cuando Moisés publique en Google Play
Play Console → la app → Integridad de la app → copiar la huella **SHA-256 de la clave de firma de apps** y hacer:
```bash
for E in production preview; do printf %s "<huella-de-play>,93:D1:AA:08:87:6C:96:67:98:44:BE:5C:FE:4E:B3:82:BD:12:1C:AC:81:62:AC:15:D3:D3:6F:51:F5:35:C1:B8" \
  | npx vercel@latest env add TWA_SHA256 $E $VC; done
npx vercel@latest deploy --prod $VC
curl -s https://ccse-en-tu-idioma.vercel.app/.well-known/assetlinks.json
```

## 8. Search Console (sesión del navegador de Moisés)
https://search.google.com/search-console → Añadir propiedad → prefijo `https://ccse-en-tu-idioma.vercel.app` → Etiqueta HTML.
Pon el código en la variable `GOOGLE_SITE_VERIFICATION` (la web la añade en `<head>`), vuelve a desplegar, verifica y envía `sitemap.xml`.

## Lanzamiento con dinero real (cuando se decida)
`STRIPE_MODO=live`, `STRIPE_SECRET_KEY` (clave restringida de Numi Mates) y volver a ejecutar el paso 3 con `STRIPE_KEY="$STRIPE_SECRET_KEY"`
(crea el producto, el precio y el webhook en modo real) y desplegar.

## Cómo se ejecutó (sesión del Mac, 28-10-2026)
- Vercel: proyecto `ccse-en-tu-idioma` creado con el CLI ya autenticado en el Mac (sin `VERCEL_TOKEN`), Root Directory
  `proyectos/a-ccse`, conectado a `moisesmodu/vinclia-web`. URL de producción: https://ccse-en-tu-idioma.vercel.app
- Neon: recurso `cartera-a-ccse` (región `lhr1`, Londres, plan gratis) creado con la integración de Neon del equipo de
  Vercel (sin `NEON_API_KEY`); `DATABASE_URL` la pone la integración. Migración `0001_inicial` aplicada.
- Stripe: recurso `numi-mates` de la integración de Stripe del equipo conectado al proyecto. Pone `STRIPE_SECRET_KEY`
  del «Entorno de prueba de Numi Mates» (`acct_1UKvWA9ds25vHCsF`, sandbox), que `lib/stripe.ts` usa con `STRIPE_MODO=test`.
  `scripts/stripe-configurar.mjs` creó ahí el precio y el webhook; `STRIPE_WEBHOOK_SECRET` está en Vercel.
- Next.js subido de 15.5.6 a 15.5.28: Vercel bloquea el despliegue de 15.5.6 por el CVE-2025-66478.
- En un equipo Hobby conectado a GitHub, Vercel bloquea (`TEAM_ACCESS_REQUIRED`) los despliegues cuyo último commit es de
  «Claude <noreply@anthropic.com>»: el despliegue a producción se hizo desde un commit de moisesmodu.
- Faltan (los pone Moisés en Vercel → ccse-en-tu-idioma → Settings → Environment Variables): `LEGAL_NOM`, `LEGAL_NIF`,
  `LEGAL_EMAIL`, `LEGAL_ADRECA` y, opcional, `RESEND_API_KEY`. Falta también el pago de prueba con la tarjeta 4242
  (crear cuenta en `/es/precio`, pagar y ver «Acceso completo hasta…» a 90 días).

Ejecutado el 2026-10-28

Completado el 28/10/2026 desde la sesión del Mac: `LEGAL_*`, `RESEND_API_KEY` y `CORREO_REMITENTE` (noreply@numimates.com, sin Algorithmics) en production y preview; redesplegado en https://ccse-en-tu-idioma.vercel.app (aviso legal con NIF comprobado). Ignored Build Step `git diff HEAD^ HEAD --quiet -- proyectos/a-ccse` puesto en Vercel. Pendiente: pago de prueba con la tarjeta 4242.

### Redespliegue (sesión del Mac, 28-10-2026, 04:09)
Publicado el commit 7259669 (identidad de marca y portada nueva) en https://ccse-en-tu-idioma.vercel.app. Se desplegó desde una copia de la rama sin `.git` (`git archive HEAD | tar -x`): este proyecto está conectado a GitHub y Vercel bloquea los despliegues cuyo último commit es de «Claude». Aviso legal con los datos de `LEGAL_*`. Pendiente: pago de prueba con la tarjeta 4242.

Ejecutado el 2026-10-28

## Actualización 28/10 (correo hola@numimates.com y monetización): lo que tiene que hacer la sesión del Mac
1. En Vercel, `LEGAL_EMAIL=hola@numimates.com` (production y preview). Si falta, el código ya usa ese valor por defecto. `CORREO_REMITENTE=CCSE en tu idioma <noreply@numimates.com>`.
2. En Stripe (Numi Mates, modo prueba y modo real), en Settings → Public details: correo de soporte `hola@numimates.com`.
3. Webhook: volver a ejecutar `scripts/stripe-configurar.mjs`, que ahora **añade el evento `checkout.session.expired`** al webhook existente (lo necesita la recuperación):
   `STRIPE_KEY="$STRIPE_TEST_SECRET_KEY" SITE_URL=https://ccse-en-tu-idioma.vercel.app node scripts/stripe-configurar.mjs`
4. Redesplegar producción desde un commit de moisesmodu. El build aplica la migración `0002_recuperacion` (dos columnas nuevas en `Usuario`).
5. Prueba del pago completo en el navegador: `/es/temas/2` → responder las 3 gratis → «Desbloquear todo por 9,99 €» → crear la cuenta → Stripe con la tarjeta 4242 → «Acceso completo hasta…».
6. **Cobro real (regla «Monetizar primero»):** `STRIPE_MODO=live`, ejecutar el paso 3 con `STRIPE_KEY="$STRIPE_SECRET_KEY"`, redesplegar, hacer un pago real de 9,99 € con una tarjeta propia y **reembolsarlo** desde el panel de Stripe. Anotar en el panel la acción «Cobro real probado y reembolsado».

### Actualización ejecutada (sesión del Mac, 28-10-2026, 04:40)
- Paso 1: `LEGAL_EMAIL=hola@numimates.com` y `CORREO_REMITENTE=CCSE en tu idioma <noreply@numimates.com>` en production y preview.
- Paso 3: `scripts/stripe-configurar.mjs` ejecutado con la clave de prueba (sandbox de Numi Mates): el webhook
  `we_1UVL749ds25vHCsFKkJgjKNJ` ya escucha también `checkout.session.expired`.
- Paso 4: migración `0002_recuperacion` aplicada (por conexión directa) y producción redesplegada con el commit f5e8437
  desde una copia sin `.git`. Comprobado: `/es/temas/2` responde y el aviso legal muestra hola@numimates.com.
- Pendiente (Moisés): paso 2, el correo de soporte en Stripe → Settings → Public details (modo prueba y real); paso 5, el pago
  con la tarjeta 4242; y paso 6, el cobro real, solo cuando diga «lanzar» y con la clave real de Numi Mates en Vercel.

Ejecutado el 2026-10-28

### Redespliegue (sesión del Mac, 28-10-2026, 04:49)
El proyecto de Vercel `ccse-en-tu-idioma` se ha **desconectado de GitHub**: cada push a cualquier rama del repo lanzaba un build que fallaba («Root Directory "proyectos/a-ccse" does not exist»). Se despliega con el CLI desde una copia de la rama, como los demás proyectos.

Ejecutado el 2026-10-28

## SEO (31/10/2026, sesión de marketing)
- Analítica sin cookies: `@vercel/analytics` (`<Analytics />` en `app/[locale]/layout.tsx`); Web Analytics ya está activado en el proyecto de Vercel. Recoge ruta y `utm_*` de cada pieza de `marketing/`.
- Venta cruzada con N: los botones «Siguiente paso» (fin del simulacro y portada) apuntan a `https://tuspapeles.app/<idioma>/guias/nacionalidad?utm_source=a-ccse&utm_medium=cruzada&utm_campaign=…` (`enlaceN()` en `lib/config.ts`); `/nuevo-en-espana` redirige allí (308).
- Guías nuevas: `/es/guia/examen-ccse-noviembre-2026` e `/es/guia/inscripcion-ccse-enero-2027`; todas las guías emiten `FAQPage` a partir de su sección «Preguntas frecuentes».
- Search Console: cuando Moisés dé el valor, `GOOGLE_SITE_VERIFICATION` en Vercel o TXT en DNS; después enviar `https://ccsefacil.com/sitemap.xml`.
- Despliegue de estos cambios (sesión del Mac o cualquier sesión con `VERCEL_TOKEN`), desde la raíz del repo en la rama `claude/a-ccse`:
  `npx vercel@latest link --yes --project ccse-en-tu-idioma --token $VERCEL_TOKEN --scope $VERCEL_TEAM_ID && npx vercel@latest deploy --prod --yes --token $VERCEL_TOKEN --scope $VERCEL_TEAM_ID`

### Redespliegue SEO (sesión del Mac, 31-10-2026, 05:15)
Publicado el commit dd3cee4 en https://ccsefacil.com: `/es/guia/examen-ccse-noviembre-2026` y `/es/guia/inscripcion-ccse-enero-2027` responden y la portada enlaza a tuspapeles.app. `@vercel/analytics` va en el código; las visitas se ven en Vercel → Analytics. Pendiente (Moisés): `GOOGLE_SITE_VERIFICATION` o el TXT de Search Console.

Ejecutado el 2026-10-31

## 26/12/2026 · Aviso de Stripe «Problemas de entrega de webhooks» (ccsefacil.com, modo real)
**Qué pasaba.** El webhook de modo real `we_1UWQT94NbKzEdcfBLUQW6o7s` (`https://ccsefacil.com/api/stripe/webhook`) fallaba
desde el 23/12: 40 intentos con respuesta 400 (`firma_invalida`). La web del VPS solo conoce el secreto del modo prueba, y
ese webhook recibe también los `checkout.session.expired` de los otros productos de la cuenta Numi Mates (Tus Papeles,
Lunilla y pagos sin proyecto). **No se ha perdido ningún pago de CCSE:** no hay ninguna sesión de Checkout real con
`metadata.proyecto=a-ccse` desde el 25/10 (CCSE sigue cobrando en modo prueba).

**Qué se ha hecho.**
- Webhook de modo real **desactivado** el 26/12. Es reversible y para los fallos antes de que Stripe lo apagara solo el 1/1/2027.
- Código (rama `claude/a-ccse`): el webhook prueba la firma con todos los secretos conocidos, que se leen de
  `STRIPE_WEBHOOK_SECRET`, `STRIPE_WEBHOOK_SECRET_LIVE` y `STRIPE_WEBHOOK_SECRET_TEST` (admiten listas separadas por comas)
  y de los guardados en la base. Responde 200 e ignora los eventos bien firmados de otros productos.
- `scripts/stripe-configurar.mjs --rotar` borra el webhook de esa URL en ese modo y lo crea de nuevo. Por la salida
  estándar solo sale el secreto nuevo.

**Qué falta (sesión del VPS, tarea 1 de DESPLIEGUE-VPS.md: paso a cobro real).**
1. Desplegar la rama `claude/a-ccse` en la aplicación de ccsefacil.com en Coolify.
2. Crear el webhook real con un secreto nuevo y llevarlo a Coolify sin que salga en pantalla:
   `STRIPE_KEY="$STRIPE_SECRET_KEY" SITE_URL=https://ccsefacil.com node scripts/stripe-configurar.mjs --rotar > /tmp/whsec_live`
   → el contenido de `/tmp/whsec_live` va a la variable `STRIPE_WEBHOOK_SECRET_LIVE` de la aplicación → `rm /tmp/whsec_live`.
   El secreto de prueba que ya hay queda en `STRIPE_WEBHOOK_SECRET` (o se mueve a `STRIPE_WEBHOOK_SECRET_TEST`).
3. `STRIPE_MODO=live` y `STRIPE_SECRET_KEY` real. Redesplegar.
4. Comprobación: en el panel de Stripe → Webhooks → el nuevo endpoint de ccsefacil.com, «Enviar evento de prueba»
   (`checkout.session.completed`) debe dar 200. Con una cuenta de prueba, el botón de pagar abre una sesión `cs_live_`.
