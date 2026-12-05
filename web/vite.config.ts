import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function normalizeBase(value: string | undefined): string {
  const raw = value?.trim();
  if (!raw || raw === "/") {
    return "/";
  }
  const withLeading = raw.startsWith("/") ? raw : `/${raw}`;
  return withLeading.endsWith("/") ? withLeading : `${withLeading}/`;
}

function pagesBase(): string {
  const fromEnv = process.env.BASE_PATH?.trim();
  if (fromEnv) {
    return normalizeBase(fromEnv);
  }
  if (process.env.GITHUB_ACTIONS === "true") {
    const repo = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "";
    if (repo && !repo.endsWith(".github.io")) {
      return `/${repo}/`;
    }
  }
  return "/";
}

function webhookOrigin(): string | null {
  const raw = process.env.VITE_WEBHOOK_URL?.trim();
  if (!raw) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("VITE_WEBHOOK_URL no es una URL absoluta");
  }
  if (url.username || url.password) {
    throw new Error("VITE_WEBHOOK_URL no debe incluir usuario ni contraseña");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("VITE_WEBHOOK_URL debe usar http o https");
  }
  if (/[\s;'"]/.test(url.origin)) {
    throw new Error("VITE_WEBHOOK_URL tiene un origen que no se puede poner en la CSP");
  }
  return url.origin;
}

function contentSecurityPolicy(origin: string | null): string {
  const connect = ["'self'", "https://challenges.cloudflare.com"];
  if (origin) {
    connect.push(origin);
  }
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'none'",
    "script-src 'self' https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connect.join(" ")}`,
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
  ].join("; ");
}

function cspPlugin(): Plugin {
  return {
    name: "laplatajobs-csp",
    transformIndexHtml(html, ctx) {
      if (ctx.server) {
        return html.replace("<!--csp-->", "");
      }
      const policy = contentSecurityPolicy(webhookOrigin());
      const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
      return html.replace("<!--csp-->", meta);
    },
  };
}

export default defineConfig({
  base: pagesBase(),
  plugins: [react(), tailwindcss(), cspPlugin()],
});
