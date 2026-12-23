# Despliegue en el VPS: encargo del 23/12/2026 y forma de trabajar desde ahora

> Decisión de Moisés del 19/12: «lo quiero todo en mi VPS». Las webs de marca ya están ahí desde el 1/12. Vercel solo
> guarda los DNS y lo que falte por mover. **Nada se borra en Vercel ni en Neon sin que Moisés lo confirme.**
> Las claves viven en Coolify o en `~/.config/cartera/secretos.env`: nunca se imprimen ni se escriben en el chat.

## 1. Orden de trabajo

| # | Qué | Rama | Commit mínimo | Comprobación |
|---|---|---|---|---|
| 1 | **CCSE Fácil cobra en modo prueba.** Poner `STRIPE_MODO=live`, `STRIPE_SECRET_KEY` con la clave real de Numi Mates y `STRIPE_WEBHOOK_SECRET` con el secreto real del webhook `https://ccsefacil.com/api/stripe/webhook`. Quitar `STRIPE_TEST_SECRET_KEY` de producción | `claude/a-ccse` | `21adc94` | Con una cuenta de prueba, el botón de pagar abre una sesión `cs_live_`. No hace falta pagar |
| 2 | **Los procesos periódicos.** En Vercel los lanzaba `vercel.json`; en el VPS hay que crearlos. Sin el primero, un cuento pagado no se entrega | `claude/g-cuentos`, `claude/n-nuevo-en-espana`, `claude/m-catala` | | Ver §2 |
| 3 | **Umami** en Coolify con su propio Postgres, en `stats.vinclia.tech` o el subdominio que ya funcione | | | Ver §3 |
| 4 | Redesplegar las webs con las variables de Umami | A `claude/a-ccse`, N `claude/n-nuevo-en-espana`, B `claude/proyecto-b-oposiciones`, G `claude/g-cuentos`, P `claude/p-webs-adsense-fabrica` | A `21adc94` · N `cd9ba48` · B `7f7f080` · G `06bba97` · P `b7f69b1` | Ver §4 |
| 5 | **Despliegue automático:** aplicaciones de Coolify conectadas al repositorio con una clave de despliegue de solo lectura y webhook por rama | todas | | Un push a la rama publica solo. Así el Mac deja de hacer falta |
| 6 | Mover lo que queda en Vercel: panel `cartera`, `aprova-catala` y `juegos-casuales`. QuinaGana al final: antes hay que cachear sus páginas públicas y sustituir Vercel Blob | | | 200 en el dominio nuevo antes de tocar el viejo |
| 7 | Copia de seguridad diaria de los Postgres del VPS, fuera del VPS | | | Restaurar una vez en una base de datos vacía |

## 2. Procesos periódicos

| Web | Ruta | Frecuencia |
|---|---|---|
| Lunilla | `/api/cron/procesar` | cada 5 minutos |
| Tus Papeles | `/api/cron/recordatorios` | cada día a las 8:00 UTC |
| Aprova | `/api/cron/prova` | cada día a las 8:00 UTC |

Cada ruta pide la cabecera de autorización que lee su propio código (`CRON_SECRET`). Confirmar una ejecución correcta en
los registros de cada una. Si Lunilla no la tenía desde el 1/12, decirlo: significa que ningún pedido se habría entregado.

## 3. Umami

1. Servicio con base de datos propia, contraseña cambiada y registro cerrado.
2. Variables recomendadas: `TRACKER_SCRIPT_NAME=v.js` y `COLLECT_API_ENDPOINT=/api/v`, para que los bloqueadores no lo corten.
3. Un sitio por web: ccsefacil.com, tuspapeles.app, oposita.digital, lunilla.cat, netoclaro.app, impuestoclaro.es.
4. En cada sitio, activar la **URL compartida** (solo lectura). Con ella la revisión semanal lee las visitas sin claves.
5. Anotar en `~/vps-coolify/README.md` y responder con el dominio y las seis URL compartidas.

## 4. Variables de construcción

| Webs | Variables |
|---|---|
| A, N, B, G (Next.js) | `NEXT_PUBLIC_UMAMI_SRC=https://<dominio>/v.js` y `NEXT_PUBLIC_UMAMI_ID=<id del sitio>` |
| P (Astro) | `UMAMI_SRC` y `UMAMI_ID`, uno por sitio (`SITIO=nomina`, `SITIO=impuestos`) |

Son variables **de construcción**: cambiarlas exige reconstruir. Sin ellas la web funciona igual, solo que no mide.

Comprobación después de desplegar:

- El HTML lleva `data-website-id` y ya no pide `/_vercel/insights/script.js`.
- `https://ccsefacil.com/es/guia/examen-ccse-noviembre-2026` redirige a la guía de enero.
- `https://ccsefacil.com/es/examen` muestra «Examen: 28 ene · inscripción hasta el 7 ene».
- `https://oposita.digital` sigue mostrando los precios y abre el pago real.
- `https://netoclaro.app/calculadora-salario-minimo/` muestra el SMI de 2027 (1.286 €).
- Una visita propia aparece en Umami.

P: no lanzar `npx vitest run` a la vez que `astro build` con `SITIO=nomina`. Una de las pruebas construye en la misma carpeta y la construcción falla. Primero pruebas, después construcción.
