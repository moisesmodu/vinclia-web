# Plan de 30 días: del 24 de diciembre de 2026 al 23 de enero de 2027

> Escrito el 23/12/2026 después de que Moisés dijera «no está funcionando nada, ningún cliente». Tenía razón. Este plan
> sustituye al calendario de las semanas 2 a 6 de `marketing/CALENDARIO.md`.

## 1. Qué ha pasado, con datos

- **Ventas:** 0 € de clientes nuevos en la cartera. El único pago de 19,90 € fue una prueba y se devolvió.
- **Visitas:** en todo noviembre, desde España: CCSE Fácil 79, Oposita 52, Tus Papeles 23, Lunilla 2, NetoClaro 58, ImpuestoClaro 64.
- **Con esas visitas nadie habría vendido.** Al 2 % de conversión, 79 visitas son una venta o dos.
- **El producto se construyó y no se distribuyó.** No consta publicada ninguna de las 53 piezas de marketing preparadas.
- **Fallos que tapaban el problema:**
  - CCSE Fácil cobra en modo prueba en el servidor nuevo: un cliente real no habría podido pagar.
  - Desde el 1/12 no se cuenta ninguna visita, porque la medición dependía de Vercel.
  - La ronda diaria de Harvey repitió los mismos correos a ocho entidades, ocho veces como mínimo. Está en pausa.
  - Tres rutinas programadas no podían guardar su trabajo. Lo de Oposita está recuperado: 703 preguntas.

## 2. Qué hace falta para 1.000 € al mes

Ingreso neto por venta, ya sin IVA y sin la comisión de Stripe. Las conversiones son **hipótesis** hasta que se midan.

| Proyecto | Neto por venta | Ventas al mes | Aporta | Conversión supuesta | Visitas útiles al mes | Noviembre |
|---|---|---|---|---|---|---|
| B Oposita, suscripción | 7,9 € al mes | 62 activas (12 altas) | 490 € | 2 % | 600 | 52 |
| A CCSE Fácil, pago único | 7,9 € | 30 | 235 € | 2 % | 1.500 | 79 |
| N Tus Papeles, pack | 16 € | 10 | 160 € | 1,5 % | 670 | 23 |
| P NetoClaro e ImpuestoClaro, anuncios | 4 € por 1.000 páginas | 29.000 páginas | 115 € | | 15.000 | 122 |
| **Total** | | | **1.000 €** | | **unas 18.000** | **276** |

Son **unas 2.800 visitas con intención de compra al mes en A, B y N, dieciocho veces las de noviembre**, y mucho tráfico de
buscador en P. No se llega en 30 días. Lo que sí se puede saber en 30 días es qué proyecto vende.

**El atajo está fuera de esta cartera:** un solo contrato de empresa, como Túrnia, puede valer lo que aquí suman
decenas de suscriptores. Si hay que elegir una hora de Moisés, vale más una reunión de ese tipo que diez publicaciones.

## 3. En qué se trabaja y en qué no

| Se trabaja | Por qué ahora |
|---|---|
| A CCSE Fácil | La inscripción de enero cierra el **7/1** y el examen es el **28/1** |
| B Oposita | Año nuevo, y es el único ingreso que se repite cada mes |
| P NetoClaro e ImpuestoClaro | Enero es su pico: salario mínimo, nómina y cuotas de 2027 |
| G Lunilla | Solo hasta el 5/1: libro hasta el 28/12 y PDF hasta la víspera de Reyes |

| No se toca hasta el 23/1 |
|---|
| M Aprova, J cursos, juegos, libros, QuinaGana y cualquier proyecto nuevo. N recibe las visitas que le manda A |

## 4. Calendario

| Fechas | Qué | Quién |
|---|---|---|
| 23/12 | Webs actualizadas para enero, medición propia, Oposita recuperado, Stripe apuntando al dominio, rutina en pausa | Claude, hecho |
| Al abrir el Mac | CCSE en cobro real, procesos periódicos, Umami y redespliegue (`DESPLIEGUE-VPS.md`) | Sesión del Mac |
| 26/12 a 6/1 | Mensajes de CCSE en grupos con la fecha del 7/1 (`marketing/piezas/a-ccse/enero-2027.md`) | Moisés, 10 minutos al día |
| 26/12 a 5/1 | Mensaje de Reyes de Lunilla en sus grupos | Moisés |
| 2/1 a 15/1 | Mensajes de Oposita en los grupos de Bombers, TCAI, Mossos y Generalitat | Moisés |
| Desde el visto bueno | Google Ads de Oposita, con presupuesto nuevo para enero | Moisés activa, Claude mide |
| 8/1 | CCSE cambia solo a la convocatoria del 25/2 (cierra el 4/2) | Automático |
| 23/1 | Revisión con las reglas de abajo. No salta sola: Moisés escribe «haz la revisión» en la sesión | Claude |

## 5. Reglas para decidir el 23/1

Cuentan desde el día en que la web cobra y mide.

| Resultado | Decisión |
|---|---|
| Menos de 300 visitas desde España | No hay veredicto sobre el producto: falla la distribución. Se elige un solo canal y se insiste |
| 300 visitas o más y 0 pagos | Se cambia la oferta o el precio una vez. Si con otras 300 sigue en 0, se cierra |
| 3 pagos o más | Se dobla el esfuerzo en el canal que los trajo |
| Lunilla sin ventas el 6/1 | Se aparca hasta octubre |

**Google Ads:** el CPA máximo de CCSE era 9 €, pero el margen real sin IVA es 7,9 €. Con ese límite se perdería dinero en
cada venta. CCSE solo se anuncia si el CPA baja de 7 €. Oposita mantiene los 25 €, porque a seis meses deja unos 47 €.

## 6. Qué cambia en la forma de trabajar

1. Un solo sitio de verdad: git. Las rutinas que no podían guardar su trabajo están en pausa. Siguen encendidas la vigilancia diaria y el informe de los lunes, que solo leen.
2. Publicar no depende del Mac: despliegue automático desde la rama (`DESPLIEGUE-VPS.md`, punto 5).
3. Nada se da por vendible sin abrir un pago real de principio a fin en el dominio.
4. Cada semana se miran tres cifras por web: visitas desde España, pagos abiertos y pagos cobrados.
