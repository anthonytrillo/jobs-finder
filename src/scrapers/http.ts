const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 LaPlataJobs/0.1",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 LaPlataJobs/0.1",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 LaPlataJobs/0.1",
];

export function pickUserAgent(random: () => number = Math.random): string {
  const index = Math.min(USER_AGENTS.length - 1, Math.floor(random() * USER_AGENTS.length));
  return USER_AGENTS[index] ?? "LaPlataJobs/0.1";
}

export function jitterMs(random: () => number = Math.random): number {
  return 2000 + Math.floor(random() * 3001);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export class PermanentHttpError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermanentHttpError";
  }
}

export async function fetchText(url: string, timeoutMs = 20_000): Promise<string> {
  const maxAttempts = 3;
  let lastError: unknown;
  await sleep(jitterMs());

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "user-agent": pickUserAgent(),
          accept: "text/html,application/xhtml+xml",
          "accept-language": "es-AR,es;q=0.9",
        },
      });
      if (response.status === 400 || response.status === 401 || response.status === 403 || response.status === 404) {
        throw new PermanentHttpError(`HTTP ${response.status} for ${new URL(url).hostname}`);
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${new URL(url).hostname}`);
      }
      return await response.text();
    } catch (error) {
      lastError = error;
      if (error instanceof PermanentHttpError || attempt === maxAttempts) {
        break;
      }
      const backoff = 500 * 2 ** (attempt - 1) + Math.floor(Math.random() * 250);
      await sleep(backoff);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
}
