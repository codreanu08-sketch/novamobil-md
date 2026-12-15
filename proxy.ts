import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const isAdminArea =
    request.nextUrl.pathname === "/admin" ||
    request.nextUrl.pathname.startsWith("/api/manage");
  if (process.env.PUBLIC_SITE === "true" && !isAdminArea)
    return NextResponse.next();
  const expectedPassword = process.env.PREVIEW_PASSWORD;
  if (!expectedPassword) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return new NextResponse("Preview password is not configured.", {
      status: 503,
    });
  }

  const authorization = request.headers.get("authorization") || "";
  if (authorization.startsWith("Basic ")) {
    try {
      const credentials = atob(authorization.slice(6));
      const separator = credentials.indexOf(":");
      if (
        separator >= 0 &&
        credentials.slice(0, separator) === "preview" &&
        credentials.slice(separator + 1) === expectedPassword
      ) {
        return NextResponse.next();
      }
    } catch {
      // Reject malformed Basic authentication headers.
    }
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="NovaMobil preview", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/health|api/cron/recover-carts|api/webhooks/twilio).*)"],
};
