# LaPlataJobs — documento funcional

LaPlataJobs junta ofertas laborales públicas de La Plata y alrededores, las ordena por perfil y se las manda por correo solo a quien se anotó en ese perfil. No es un portal para postularse: el mail lleva a la persona al aviso original, al correo del empleador o a WhatsApp.

Cubre La Plata, Berisso, Ensenada, City Bell y Gonnet. Los perfiles son tres: oficios, estudiantes y administrativo. Una oferta puede caer en más de uno.

## Quién usa el sistema

- **Persona que busca trabajo.** Entra al formulario, elige uno o más perfiles y deja su mail. Después recibe un resumen cuando hay avisos nuevos de esos perfiles. Puede darse de baja desde el pie del correo.
- **Operador.** Da de alta suscriptores a mano, dispara la corrida diaria y mira el resultado. Lo hace con n8n, con cron o con los comandos del proyecto. No hay una pantalla de administración.
- **n8n.** Recibe el formulario público, chequea que no sea un bot y recién ahí guarda al suscriptor. También puede disparar la corrida diaria.

## Qué recibe cada persona

Un correo por día, como máximo, y solo si en las últimas 24 horas apareció al menos un aviso que coincide con sus intereses y que todavía no se le envió.

Cada aviso del mail muestra el título, un resumen de una línea, la zona, la modalidad y la fuente. Los botones dependen de lo que el aviso traiga: verlo en el sitio, escribir por mail o abrir WhatsApp. Si no hay teléfono, no hay botón de WhatsApp. El pie tiene el enlace de baja.

Si ese día no hay nada nuevo para esa persona, no se le manda un correo vacío.

## Cómo circula una oferta

```mermaid
flowchart LR
  fuente[Clasificados públicos]
  scrape[Extracción]
  dedupe[Descartar repetidas]
  base[(Base)]
  modelo[Clasificación]
  mail[Resumen por mail]
  persona[Suscriptor]

  fuente --> scrape --> dedupe --> base --> modelo --> base
  base --> mail --> persona
```

La corrida diaria hace tres pasos seguidos. Si uno termina con un error parcial, el resultado lo dice y los demás igual se ejecutan.

1. **Extracción.** Se baja la página pública del día y se separan los avisos. El texto se guarda sin HTML. Si una fuente falla, las otras siguen.
2. **Deduplicación.** Cada aviso recibe una huella a partir del título y de la empresa, el correo o el WhatsApp. Si el aviso no tiene ninguno de esos datos, se usa un trozo de la descripción. La misma oferta al día siguiente no se vuelve a guardar.
3. **Clasificación.** Solo entran los avisos nuevos, de a 50 por corrida. El modelo devuelve el resumen, las categorías, la zona y la modalidad. El correo y el teléfono los saca el sistema del texto con reglas fijas: si el modelo propone otro, se ignora. Un aviso que el modelo no logra clasificar queda marcado y se reintenta en la próxima corrida.
4. **Envío.** Se buscan suscriptores activos. Para cada uno se cruzan sus intereses con las categorías de los avisos clasificados en las últimas 24 horas que todavía no recibió. Resend manda el correo. Cuando el envío se confirma, esa oferta queda registrada como entregada a esa persona.

## Cómo se anota alguien

Hay dos caminos.

**Formulario público** (`web/`). La persona completa nombre, mail, perfiles y una zona. La página manda eso a un webhook de n8n. n8n verifica Cloudflare Turnstile y, si el envío es válido, llama a la API para crear el suscriptor. La API key no está en la página.

La zona del formulario (todo, casco, norte, oeste, Berisso/Ensenada) hoy no se guarda. El mail se arma solo con los perfiles. Un correo que ya existe recibe un aviso de que ya está anotado.

**Alta directa.** El operador llama a `POST /api/subscribers` con la API key, o usa `npm run add-subscriber`. Hacen falta el mail, el nombre y al menos un perfil.

Darse de baja no pide clave. El enlace del mail abre `GET /api/unsubscribe?token=...` y desactiva la suscripción. La respuesta es la misma si el enlace es viejo o inválido.

El formulario le dice a la persona que va a llegar un mail de confirmación. La API, al guardar el suscriptor, no envía ese correo: si se quiere, lo manda n8n después del alta.

Cada alta nueva avisa a `SUBSCRIBER_NOTIFY_EMAIL` con el nombre, el correo, los perfiles y el total de suscriptores activos. Si ese aviso no sale, la suscripción igual queda guardada. Un correo repetido no dispara otro aviso.

## Reglas de clasificación

| Perfil | Qué entra |
| --- | --- |
| Oficios | Gastronomía, choferes, construcción, mantenimiento, limpieza y oficios |
| Estudiantes | Pasantías, primer empleo y avisos dirigidos a estudiantes |
| Administrativo | Administración, caja, secretaría, ventas de oficina y mostrador |

La zona sale de una lista cerrada: Casco Urbano, City Bell, Los Hornos, Gonnet, Berisso, Ensenada, Tolosa, Ringuelet, Villa Elisa, Alrededores o No especifica. Si el barrio no está en la lista pero el aviso es del Gran La Plata, queda como Alrededores.

La modalidad es Full-time, Part-time o A convenir. Si el aviso no lo dice, queda A convenir.

El modelo por defecto es Ollama en la misma máquina, con `llama3:latest`. También se puede usar OpenAI o Anthropic cambiando `LLM_PROVIDER`.

## De dónde salen los avisos

| Fuente | Estado | Qué toma |
| --- | --- | --- |
| Clasificados de El Día | Activa | Gastronómicos y Empleos pedidos de la página del día. Una sola visita por corrida, con espera de 2 a 5 segundos y reintentos si el sitio no responde. |
| Computrabajo, filtro La Plata | Apagada | El lector está escrito, pero no se consulta hasta confirmar el HTML real. |
| Bolsas de la UNLP | Apagada | Igual que Computrabajo. El HTML cambia según la facultad. |

El Día no publica una ficha por aviso. El botón “Postular en el sitio” abre la página de clasificados. Quedan afuera los avisos de “Profesionales ofrecidos”: son servicios, no búsquedas.

## Qué se guarda

**Oferta.** Título, texto plano, resumen, perfiles, zona, modalidad, empresa si aparece, correo, WhatsApp, enlace, fuente y fechas de extracción y de clasificación. La huella es única.

**Suscriptor.** Mail, nombre, perfiles, si está activo y un token de baja. El mail no se puede repetir.

**Entrega.** Qué oferta se le mandó a qué persona y cuándo. Sirve para no repetir el mismo aviso si la corrida se ejecuta dos veces el mismo día.

**Corrida de extracción.** Por fuente: si salió bien, cuántos avisos encontró, cuántos eran nuevos y el error si falló.

## Cómo se dispara

No hay pantalla para operar el pipeline. La corrida entra por uno de estos lados:

- `POST /api/run-pipeline` con el header `x-api-key`. Es el pedido que usa n8n.
- `npm run pipeline`, o el mismo comando compilado en el cron de las 8, hora de Argentina.
- Los pasos separados: extraer, clasificar y enviar. Sirven para repetir uno solo.

`GET /api/health` no pide clave y solo dice si el proceso está vivo. El resto de los pedidos de ejecución piden la API key. Hay un límite de 30 pedidos por minuto. La baja admite 5.

Postgres escucha solo en la máquina local. Los logs tapan mails, teléfonos, la API key y el token de baja.

## Límites de esta versión

- La zona que elige la persona en el formulario no filtra el correo.
- El alta por API no manda el mail de confirmación.
- Computrabajo y la UNLP no aportan avisos hasta que se activen.
- Cada corrida clasifica como máximo 50 avisos nuevos. Si un día hay más, el resto espera a la siguiente.
- El calendario de ediciones viejas de El Día no se recorre: entra la página que está publicada en ese momento.
- `RESEND_API_KEY` tiene que ser real para que los correos salgan. Un valor de relleno deja arrancar el servidor, pero el envío falla.
