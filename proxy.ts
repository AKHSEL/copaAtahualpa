import { NextRequest, NextResponse } from "next/server";
import { clearFailures, clientAddress, isBlocked, recordFailure } from "./lib/loginLimit";
import { isSameOrigin } from "./lib/origin";

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index++) difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return difference === 0;
}

export function proxy(request: NextRequest) {
  const isAdminPage = request.nextUrl.pathname.startsWith("/admin");
  const isMutation = request.method !== "GET" && request.method !== "HEAD" && request.method !== "OPTIONS";
  if (!isAdminPage && !isMutation) return NextResponse.next();

  const password = process.env.ADMIN_PASSWORD;
  if (!password) return new NextResponse("Configura ADMIN_PASSWORD para usar el panel.", { status: 503 });

  if (isMutation && !isSameOrigin(request.headers)) {
    return NextResponse.json({ error: "Origen no permitido. Abre el panel desde la dirección oficial del sitio." }, { status: 403 });
  }

  const client = clientAddress(request.headers);
  if (isBlocked(client)) {
    return NextResponse.json({ error: "Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo." }, { status: 429, headers: { "Retry-After": "900" } });
  }

  const authorization = request.headers.get("authorization");
  let credentials = "";
  try {
    if (authorization?.startsWith("Basic ")) credentials = new TextDecoder().decode(Uint8Array.from(atob(authorization.slice(6)), (char) => char.charCodeAt(0)));
  } catch {
    // A malformed authorization header is treated as unauthenticated.
  }
  if (sameText(credentials, `admin:${password}`)) {
    clearFailures(client);
    return NextResponse.next();
  }
  // Browsers ask once without credentials before showing the login box.
  if (authorization) recordFailure(client);

  return new NextResponse("Autenticación requerida", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Copa Atahualpa Admin", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/admin/:path*", "/api/teams/:path*", "/api/rounds/:path*", "/api/matches/:path*", "/api/playoffs/:path*", "/api/seasons/:path*"],
};
