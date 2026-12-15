import Store from "../../Store";
import { catalog } from "../../db";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
type Args = { params: Promise<{ lang: string; slug?: string[] }> };
export async function generateMetadata({ params }: Args) {
  const { lang, slug } = await params;
  const path = slug ? "/" + slug.join("/") : "";
  const name = slug
    ? (await catalog()).products
        .find((p) => String(p.id) === slug[1])
        ?.title.split("|")[+(lang === "ru")]
    : null;
  const title =
    (name || (lang === "ru" ? "Мебель в Молдове" : "Mobilă în Moldova")) +
    " · NovaMobil.md";
  return {
    title,
    description: title,
    robots: { index: false, follow: false },
    alternates: {
      canonical: "/" + lang + path,
      languages: { ro: "/ro" + path, ru: "/ru" + path },
    },
    metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  };
}
export default async function Page({ params }: Args) {
  const { lang, slug } = await params,
    data = await catalog();
  if (
    !["ro", "ru"].includes(lang) ||
    (slug &&
      (slug.length !== 2 ||
        slug[0] !== "p" ||
        !data.products.some((p) => String(p.id) === slug[1])))
  )
    notFound();
  return <Store data={data} initial={lang} product={slug ? +slug[1] : null} />;
}
