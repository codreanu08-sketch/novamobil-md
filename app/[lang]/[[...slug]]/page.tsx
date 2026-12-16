import {keys,sections,companyPath} from "../../company";
import {frames} from "../../lib/gallery";
import Store from "../../Store";
import { catalog } from "../../db";
import { seed } from "../../data";
import { notFound, permanentRedirect } from "next/navigation";
import { shopPath, siteOrigin, titleOf } from "../../paths";
export const dynamic = "force-dynamic";
const previewOnly = process.env.PUBLIC_DEMO === "true";
const canIndex =
  !previewOnly && process.env.PUBLIC_SITE === "true" && process.env.SITE_INDEXING === "true";
type Args = { params: Promise<{ lang: string; slug?: string[] }> };
async function resolve({ params }: Args) {
  const { lang, slug } = await params;
  if (!["ro", "ru"].includes(lang)) notFound();
  const data = previewOnly ? seed : await catalog();
  const kind = slug?.[0];
  const company=slug?.length===1?keys.find(k=>sections[k].slug.includes(slug[0])):undefined;
  const key = slug?.[1]?.split("-")[0];
  const product =
    kind === "p" ? data.products.find((x) => String(x.id) === key) : undefined;
  const category =
    kind === "c"
      ? data.categories.find(
          (x) =>
            String(x.id) === key &&
            data.products.some((a) => a.category === x.id),
        )
      : undefined;
  const path = (l: string) =>
    company?companyPath(company,l):product
      ? shopPath(l, "p", product)
      : category
        ? shopPath(l, "c", category)
        : "/" + l;
  if (slug) {
    if (!company && (slug.length !== 2 || (!product && !category))) notFound();
    const requested="/"+lang+"/"+slug.join("/");
    if (requested !== path(lang) && requested !== decodeURI(path(lang)))
      permanentRedirect(path(lang));
  }
  return { lang, company, product, category, path, data };
}
export async function generateMetadata(args: Args) {
  const { lang, company, product, category, path } = await resolve(args);
  const ru = lang === "ru",
    item = product || category;
  const name = company?sections[company].title[+ru]:item
    ? titleOf(item, lang)
    : ru
      ? "Мебель в Молдове"
      : "Mobilă în Moldova";
  return {
    title: name + " · NovaMobil.md",
    description: company?sections[company].description[+ru]:product
      ? [
          name,
          product.sizes,
          titleOf({ ...product, title: product.material }, lang),
        ].join(" · ")
      : ru
        ? name +
          " — сравните цены, размеры и материалы в каталоге NovaMobil.md."
        : name +
          " — compară prețurile, dimensiunile și materialele în catalogul NovaMobil.md.",
    robots: { index: canIndex, follow: canIndex },
    alternates: {
      canonical: path(lang),
      languages: { ro: path("ro"), ru: path("ru") },
    },
    metadataBase: siteOrigin(),
  };
}
export default async function Page(args: Args) {
  const { lang, company, product, category, path, data } = await resolve(args);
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
        name:
          product.title.split("|")[+(lang === "ru")] ||
          product.title.split("|")[0],
        image: frames(product).filter(m=>m.kind!=="video").map(m=>m.src).map(
          (src) => new URL(src, siteOrigin()).href,
        ),
        sku: String(product.id),

        offers: {
          "@type": "Offer",
          priceCurrency: "MDL",
          price: String(productPrice),
          url: new URL(path(lang), siteOrigin()).href,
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
      <Store
        data={data}
        previewOnly={previewOnly}
        initialCompany={company}
        initial={lang}
        product={product?.id ?? null}
        category={category?.id}
      />
    </>
  );
}
