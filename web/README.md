# LaPlataJobs — sitio público

Formulario estático para que vecinos de La Plata, Berisso y Ensenada se anoten a las ofertas por mail. Se compila con Vite y se publica en GitHub Pages. El navegador hace `POST` a un webhook de n8n. n8n valida Cloudflare Turnstile y recién ahí llama a `POST /api/subscribers` con la API key.

La site key de Turnstile y la URL del webhook quedan en el JavaScript público. El secret de Turnstile y `API_KEY` no salen del servidor.

## Desarrollo

```bash
cd web
cp .env.example .env.local
npm install
npm test
npm run dev
```

Para probar en local, Cloudflare publica una site key que siempre pasa: `1x00000000000000000000AA`. El secret que siempre pasa, y que solo va en n8n, es `1x0000000000000000000000000000000AA`. No uses esas claves en producción.

`npm run dev` sirve en `/`. En GitHub Actions el build toma `BASE_PATH` de Pages (`/nombre-del-repo/` en un project site, `/` en un sitio `*.github.io`). Para imitarlo:

```bash
BASE_PATH=/jobs-finder/ npm run build
npm run preview
```

## Payload del webhook

`POST` con `Content-Type: application/json`. El cuerpo es exactamente este:

```json
{
  "name": "Ana Pérez",
  "email": "ana@gmail.com",
  "interests": ["OFICIOS", "ESTUDIANTES"],
  "zone": "norte",
  "turnstileToken": "0.TOKEN",
  "website_url": "",
  "source": "laplatajobs-web"
}
```

| Campo | Reglas |
| --- | --- |
| `name` | Texto, sin HTML. Máximo 80 caracteres. |
| `email` | Minúsculas, sin espacios. Máximo 200, igual que la API. |
| `interests` | Uno o más, en este orden si hay varios: `OFICIOS`, `ESTUDIANTES`, `ADMINISTRATIVO`. Son los mismos valores que el check de Postgres. |
| `zone` | `all`, `casco`, `norte`, `oeste` o `berisso-ensenada`. La tabla `subscribers` todavía no guarda zona: n8n puede ignorarla. |
| `turnstileToken` | Token de Cloudflare. Un solo uso. |
| `website_url` | Siempre `""` en un envío real. Si viene con texto, es un bot: respondé 200 y no guardes nada. |
| `source` | Siempre `laplatajobs-web`. |

Zonas:

| `zone` | Etiqueta en el formulario |
| --- | --- |
| `all` | Todo La Plata y alrededores |
| `casco` | Casco Urbano |
| `norte` | Zona Norte (City Bell / Gonnet / Villa Elisa) |
| `oeste` | Zona Oeste (Los Hornos / San Carlos / Melchor Romero) |
| `berisso-ensenada` | Berisso / Ensenada |

Respuestas que entiende la página:

| HTTP | Qué ve la persona |
| --- | --- |
| 200–299 | Pantalla de éxito. Los datos del formulario se descartan. |
| 409 | “Ese correo ya está anotado.” El formulario queda lleno. |
| Otro, o sin red | Error para reintentar. El formulario queda lleno y Turnstile se reinicia. |

No hace falta un JSON de respuesta. Con 200 vacío alcanza. No devuelvas la API key, el secret ni el id interno.

## n8n en dos minutos

1. Webhook `POST`, respondiendo cuando termina el último nodo (si respondés al entrar, el navegador marca éxito antes de guardar).
2. CORS: origen de GitHub Pages, método `POST`, header `content-type`. Sin cookies.
3. Si `website_url` no está vacío, respondé 200 y cortá.
4. HTTP Request a `https://challenges.cloudflare.com/turnstile/v0/siteverify` con el secret en una credencial de n8n, no en el frontend:

```bash
curl -sS https://challenges.cloudflare.com/turnstile/v0/siteverify \
  -d "secret=$TURNSTILE_SECRET_KEY" \
  -d "response=$TOKEN"
```

Seguí solo si `success` es `true`. Si no, respondé 403.

5. HTTP Request a la API, con la API key solo en este nodo:

```bash
curl -sS -X POST "$APP_BASE_URL/api/subscribers" \
  -H 'content-type: application/json' \
  -H "x-api-key: $API_KEY" \
  -d '{"email":"ana@gmail.com","name":"Ana Pérez","interests":["OFICIOS","ESTUDIANTES"]}'
```

No reenvíes `turnstileToken`, `website_url`, `zone` ni `source`: el endpoint no los acepta. `interests` tiene que usar los tres valores de arriba.

6. Si la API responde 409, el webhook responde 409. Si responde 201, el webhook responde 200.
7. Enviá el mail de confirmación. La pantalla de éxito le dice a la persona que lo abra y que mire Spam y Promociones. `POST /api/subscribers` hoy solo guarda la fila y no manda ese correo.

## GitHub Pages

En el repositorio: Settings → Pages → Build and deployment → Source: GitHub Actions.

Secrets del repositorio (Settings → Secrets and variables → Actions):

- `VITE_WEBHOOK_URL`
- `VITE_TURNSTILE_SITE_KEY`

Cada push a `main` corre `.github/workflows/deploy.yml`, inyecta esos secrets en el build y publica `web/dist`. Si todavía no están, el sitio se publica igual y el formulario avisa que no puede anotar suscripciones. El primer deploy puede pedir habilitar el environment `github-pages`.

## Seguridad

- El build agrega una CSP en `index.html`. `connect-src` incluye el origen de `VITE_WEBHOOK_URL` y `https://challenges.cloudflare.com`. `script-src` solo permite el propio sitio y Turnstile. En `npm run dev` la CSP no se inyecta, para que Vite pueda recargar.
- El nombre se recorta, se le sacan etiquetas y caracteres de control, y el correo se pasa a minúsculas antes de armar el JSON.
- Hay un campo `website_url` fuera de la pantalla y fuera del tabulado. Si tiene texto, la página muestra éxito y no llama al webhook.
- El `POST` usa `referrerPolicy: "no-referrer"`.
- `style-src` incluye `'unsafe-inline'` porque el widget de Turnstile escribe estilos en la página. Los scripts propios no.
