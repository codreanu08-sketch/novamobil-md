import SpeedReadout from "../../SpeedReadout";
import {keys,sections,companyPath} from "../../company";
import {frames} from "../../lib/gallery";
import {pack,readListing,listing,priceLookup,pageSize,type Query} from "../../lib/listing";
import Store from "../../Store";
import { storefront } from "../../db";
import { seed } from "../../data";
import { notFound, permanentRedirect } from "next/navigation";
import { shopPath, siteOrigin, titleOf } from "../../paths";
export const dynamic = "force-dynamic";
const previewOnly = process.env.PUBLIC_DEMO === "true";
const canIndex =
  !previewOnly && process.env.PUBLIC_SITE === "true" && process.env.SITE_INDEXING === "true";
type Args = { searchParams:Promise<Query>;params: Promise<{ lang: string; slug?: string[] }> };
async function resolve({ params:routeParams,searchParams }: Args) {
  const { lang, slug } = await routeParams;
  if (!["ro", "ru"].includes(lang)) notFound();

  const kind = slug?.[0];
  const company=slug?.length===1?keys.find(k=>sections[k].slug.includes(slug[0])):undefined;
  const key = slug?.[1]?.split("-")[0];
  const params=kind==="c"?await searchParams:{};
  const criteria=readListing(params,Number.MAX_SAFE_INTEGER);
  const {number}=criteria;
  const categoryId=kind==="c"&&key&&/^\d{1,9}$/.test(key)?Number(key):null;
  const {value:data,page:initialPage}=previewOnly
    ? {value:seed,page:undefined}
    : await storefront(categoryId,JSON.stringify(criteria));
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

  if(category && number>1){
    const price=priceLookup(data.discounts);
    const ceiling=data.products.reduce((v,a)=>Math.max(v,price(a)),1);
    const {limits}=readListing(params,ceiling);
    const count=initialPage?.count??listing(data.products.filter(x=>x.category===category.id),limits,"",price).length;
    if((number-1)*pageSize>=count)notFound();
  }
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
  return { lang, company, product, category, path, data,params,number,initialPage };
}
export async function generateMetadata(args: Args) {
  const { lang, company, product, category, path,number,params } = await resolve(args);
  const suffix=number>1?"?page="+number:"";
  const index=canIndex&&!Object.keys(params).some(k=>k!=="page");
  const ru = lang === "ru",
    item = product || category;
  const name = company?sections[company].title[+ru]:item
    ? titleOf(item, lang)
    : ru
      ? "Мебель в Молдове"
      : "Mobilă în Moldova";
  return {
    title: name + (number>1?(ru?" · Страница ":" · Pagina ")+number:"") + " · NovaMobil.md",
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
    robots: { index, follow: canIndex },
    alternates: {
      canonical: path(lang)+suffix,
      languages: { ro: path("ro")+suffix, ru: path("ru")+suffix },
    },
    metadataBase: siteOrigin(),
  };
}
export default async function Page(args: Args) {
  const { lang, company, product, category, path, data,params,initialPage } = await resolve(args);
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
      <SpeedReadout ru={lang==="ru"}/>
      <Store
        data={{...data,products:[]}}
        packed={pack(data.products,product?.id)}
        listingParams={params}
        initialPage={initialPage}
        optimizeImages={previewOnly||process.env.PUBLIC_SITE==="true"}
        previewOnly={previewOnly}
        initialCompany={company}
        initial={lang}
        product={product?.id ?? null}
        category={category?.id}
      />
    </>
  );
}
