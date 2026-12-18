import "../style.css";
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
