# LaPlataJobs

Pipeline para extraer ofertas laborales públicas de La Plata y alrededores (Berisso, Ensenada, City Bell, Gonnet), clasificarlas en **Oficios**, **Estudiantes** y **Administrativo**, descartar duplicados y enviar un digest diario con Resend.

El Día está activo. Computrabajo y la bolsa de la UNLP tienen parser y quedan apagados hasta confirmar el HTML real: no se consultan en el pipeline.

## Requisitos

- Node.js 20 o superior
- Docker, para Postgres
- Una API key de [Resend](https://resend.com) y un dominio verificado
- Una API key de OpenAI o de Anthropic

## Configuración

```bash
cp .env.example .env
```

Generá `API_KEY` con al menos 32 caracteres:

```bash
openssl rand -base64 32
```

`LLM_PROVIDER` acepta `openai`, `anthropic` u `ollama`. Con `openai` o `anthropic`, la key de ese proveedor es obligatoria. Con `ollama` no hace falta key: el clasificador usa `OLLAMA_BASE_URL` (por defecto `http://127.0.0.1:11434/v1`) y `OLLAMA_MODEL` (por defecto `llama3:latest`). El modelo tiene que estar bajado en esa instancia. Si falta cualquier variable requerida, el proceso termina al arrancar.

En la instalación local, evitá descargar los browsers de Playwright:

```bash
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
```

## Base de datos

Postgres queda publicado solo en localhost:

```bash
docker compose up -d
npm run db:migrate
```

`docker-compose.yml` mapea `127.0.0.1:5432:5432`. La contraseña del compose es de desarrollo. Si el puerto fuera alcanzable desde otra máquina, cambiala junto con `DATABASE_URL`.

## Desarrollo y pruebas

```bash
npm test
npm run dev
```

El API escucha en `HOST` y `PORT` (por defecto `127.0.0.1:3000`).

Comandos equivalentes a los cron:

```bash
npm run scrape
npm run classify
npm run send-digests
npm run pipeline
npm run add-subscriber -- ana@example.com "Ana Pérez" OFICIOS,ESTUDIANTES
```

## Producción

La imagen es multi-stage y el proceso corre como usuario `node`.

```bash
docker build -t laplatajobs .
docker run --rm -p 127.0.0.1:3000:3000 --env-file .env laplatajobs
```

Dentro del contenedor el servidor usa `HOST=0.0.0.0`. El flag `-p 127.0.0.1:3000:3000` evita publicarlo en internet. No pongas `HOST=127.0.0.1` en el env del contenedor: ese localhost es el del contenedor y el mapeo de puertos deja de llegar.

Para el cron, compilá en el host (`npm run build`) o ejecutá el script dentro de la imagen:

```bash
docker run --rm --env-file .env laplatajobs node dist/scripts/pipeline.js
```

Las migraciones se corren desde el host con `npm run db:migrate`, no dentro de la imagen de runtime.

### Cron

Horario de Argentina, todos los días a las 8:

```cron
CRON_TZ=America/Argentina/Buenos_Aires
0 8 * * * cd /opt/laplatajobs && /usr/bin/npm run pipeline >> /var/log/laplatajobs.log 2>&1
```

En el servidor, preferí el artefacto compilado para no depender de `tsx`:

```cron
CRON_TZ=America/Argentina/Buenos_Aires
0 8 * * * cd /opt/laplatajobs && /usr/bin/node dist/scripts/pipeline.js >> /var/log/laplatajobs.log 2>&1
```

El proceso carga `.env` con dotenv. Un scraper que falla queda registrado y el resto sigue.

### n8n

Un nodo **HTTP Request** alcanza para la corrida completa:

- Método: `POST`
- URL: `http://127.0.0.1:3000/api/run-pipeline`
- Header: `x-api-key` = valor de `API_KEY`
- Body JSON: `{}`
- Programación del workflow: `0 8 * * *` en `America/Argentina/Buenos_Aires`

También podés separar los pasos:

| Paso | Método y ruta |
| --- | --- |
| Extraer | `POST /api/run-scrape` con `{ "sources": ["eldia"] }` |
| Clasificar | `POST /api/classify` con `{ "limit": 50 }` |
| Enviar | `POST /api/send-digests` |
| Alta | `POST /api/subscribers` |
| Listado | `GET /api/subscribers` |

`GET /api/health` no pide API key. `GET /api/unsubscribe?token=...` tampoco: el token es la credencial y la respuesta es siempre `{ "ok": true }`.

## Sitio público

El formulario para vecinos está en [`web/`](web/README.md). Es una app estática (Vite, React y TypeScript) que se publica en GitHub Pages y hace `POST` a un webhook de n8n. No llama a `/api/subscribers`: la API key se queda en n8n.

n8n tiene que validar `turnstileToken` con Cloudflare y, si pasa, reenviar solo `email`, `name` e `interests`. El formato del JSON y los secrets están en `web/README.md`.

Ejemplo de alta:

```bash
curl -s -X POST http://127.0.0.1:3000/api/subscribers \
  -H "content-type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"email":"ana@example.com","name":"Ana Pérez","interests":["OFICIOS","ESTUDIANTES"]}'
```

Cada alta nueva avisa a `SUBSCRIBER_NOTIFY_EMAIL` con quién se anotó y el total de suscriptores activos. Si ese aviso falla, la suscripción igual queda guardada.

Si un suscriptor no tiene ofertas nuevas de las últimas 24 horas en sus intereses, no se le envía correo.

## Correo y DNS

En Resend, agregá el dominio de `EMAIL_FROM` y copiá al DNS los registros que muestra el panel. Los valores de SPF y DKIM los genera Resend para ese dominio; no uses registros de otro proveedor ni de la documentación genérica.

Como política inicial de DMARC, un TXT en `_dmarc.tu-dominio` puede ser:

```text
v=DMARC1; p=none; rua=mailto:dmarc@tu-dominio
```

Cuando el alineamiento esté estable, subí la política. El remitente tiene que coincidir con un dominio verificado. Cada tarjeta incluye solo los botones que corresponden (sitio, mail, WhatsApp) y el footer enlaza a la baja.

## Fuentes

El scraper de El Día pide una sola vez `https://clasificados.eldia.com/empleos-la-plata`, con User-Agent identificable, una espera aleatoria de 2 a 5 segundos y hasta 3 intentos con backoff. Toma **Gastronómicos** y **Empleos pedidos**. Deja afuera **Profesionales ofrecidos**, que son avisos de servicios. No recorre el calendario de ediciones anteriores.

El hash es SHA-256 de título normalizado más empresa, correo o WhatsApp. Si el aviso no tiene ninguno, entra un prefijo de la descripción para que dos textos distintos no colisionen.

Computrabajo (`enabled = false` en `src/scrapers/computrabajo.scraper.ts`) usaría Playwright cuando se active. La imagen por defecto no baja browsers. La UNLP (`src/scrapers/unlp.scraper.ts`) también está apagada: el HTML público de la bolsa cambia según la facultad y el parser espera `li.oferta`.

## Seguridad

- Los endpoints de ejecución comparan `x-api-key` con `crypto.timingSafeEqual` sobre el hash SHA-256 de ambas cadenas.
- Helmet y un límite de 30 pedidos por minuto. La baja admite 5 por minuto.
- El HTML scrapeado se guarda como texto plano. El mail no inserta HTML crudo.
- Pino enmascara API keys, correos, teléfonos y el token de baja en la URL.
- Postgres no se publica fuera de `127.0.0.1`. El contenedor de la app no corre como root.
