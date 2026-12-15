import Store from "../../Store";
import { catalog } from "../../db";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
const canIndex =
  process.env.PUBLIC_SITE === "true" && process.env.SITE_INDEXING === "true";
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
    robots: { index: canIndex, follow: canIndex },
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
  const product = slug ? data.products.find((item) => item.id === +slug[1]) : null;
  const productDiscount = product
    ? data.discounts.find((item) => item.product === product.id)?.percent || 0
    : 0;
  const productPrice = product
    ? Math.round((product.price * (100 - productDiscount)) / 100)
    : 0;
  const productJsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title.split("|")[+(lang === "ru")] || product.title.split("|")[0],
        image: [product.image, product.detail],
        sku: String(product.id),
        brand: { "@type": "Brand", name: "NovaMobil" },
        offers: {
          "@type": "Offer",
          priceCurrency: "MDL",
          price: String(productPrice),
          url: `${process.env.SITE_URL || "https://novamobil-md.onrender.com"}/${lang}/p/${product.id}`,
          ...(product.stockCount >= 0
            ? {
                availability:
                  product.stockCount === 0
                    ? "https://schema.org/OutOfStock"
                    : "https://schema.org/InStock",
              }
            : {}),
        },
      }
    : null;
  return (
    <>
      {canIndex && productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <Store data={data} initial={lang} product={slug ? +slug[1] : null} />
    </>
  );
}
