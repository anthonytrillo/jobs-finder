export function redactSensitiveUrl(url: string): string {
  return url.replace(/([?&]token=)[^&#]*/gi, "$1[Redacted]");
}
