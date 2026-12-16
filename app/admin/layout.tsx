import "../style.css";
export const metadata = { robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" data-demo={process.env.PUBLIC_DEMO==="true"?"true":"false"}>
      <body>{children}</body>
    </html>
  );
}
