import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isAdminPage = path === "/admin" || path.startsWith("/admin/");
  const isAdminApi = path.startsWith("/api/manage");

  // These endpoints have their own ADMIN_TOKEN check. A custom Authorization
  // header here would replace the browser's Basic Auth header and loop prompts.
  if (isAdminApi) return NextResponse.next();
  if (process.env.PUBLIC_DEMO === "true" && !isAdminPage) {
    const browsing = request.method === "GET" || request.method === "HEAD";
    const storefront = /^(?:[/]|[/](?:ro|ru)(?:[/].*)?|[/](?:robots[.]txt|sitemap[.]xml))$/.test(path);
    const catalogAsset = path.startsWith("/brand/") || /^[/](?:interior|d?\d+)[.]webp$/.test(path);
    if (browsing && (storefront || catalogAsset)) return NextResponse.next();
    if (!browsing && path.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Previzualizare publică: comenzile și mesajele sunt dezactivate. / Публичный просмотр: заказы и сообщения отключены." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
  }
  if (process.env.PUBLIC_DEMO !== "true" && process.env.PUBLIC_SITE === "true" && !isAdminPage)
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
