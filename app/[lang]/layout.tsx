import "../style.css";
import type { Viewport } from "next";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
import StorefrontAnime from "../StorefrontAnime";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  return (
    <html lang={(await params).lang}>
      <body><StorefrontAnime />{children}</body>
    </html>
  );
}
