import "../style.css";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  return (
    <html lang={(await params).lang}>
      <body>{children}</body>
    </html>
  );
}
