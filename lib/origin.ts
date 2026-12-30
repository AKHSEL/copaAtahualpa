/** True when a browser request comes from a page on the same host it is sent to. */
export function isSameOrigin(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return true;
  // Behind a proxy the original host arrives in X-Forwarded-Host. A page on
  // another site cannot set that header without a CORS preflight, which fails.
  const host = headers.get("x-forwarded-host")?.split(",")[0].trim() || headers.get("host");
  try {
    return new URL(origin).host === new URL(`http://${host}`).host || new URL(origin).host === new URL(`https://${host}`).host;
  } catch {
    return false;
  }
}
