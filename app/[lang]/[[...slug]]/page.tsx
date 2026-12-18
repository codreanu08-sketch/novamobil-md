import { stories, blogPath, cityPath, served } from "../../lib/journal";
import { productSeo } from "../../lib/seo";
import SpeedReadout from "../../SpeedReadout";
import { keys, sections, companyPath } from "../../company";
import { frames } from "../../lib/gallery";
import {
  pack,
  readListing,
  listing,
  priceLookup,
  pageSize,
  type Query,
} from "../../lib/listing";
import Store from "../../Store";
import { storefront } from "../../db";
import { previewCatalog } from "../../lib/demoSpecs";
import { notFound, permanentRedirect } from "next/navigation";
import { catalogPath, shopPath, siteOrigin, titleOf } from "../../paths";
export const dynamic = "force-dynamic";
const previewOnly = process.env.PUBLIC_DEMO === "true";
const canIndex =
  !previewOnly &&
  process.env.PUBLIC_SITE === "true" &&
  process.env.SITE_INDEXING === "true";
type Args = {
  searchParams: Promise<Query>;
  params: Promise<{ lang: string; slug?: string[] }>;
};
async function resolve({ params: routeParams, searchParams }: Args) {
  const { lang, slug } = await routeParams;
  if (!["ro", "ru"].includes(lang)) notFound();

  const kind = slug?.[0];
  const catalog = kind === "catalog" && slug?.length === 1;
  const company =
    slug?.length === 1
      ? keys.find((k) => sections[k].slug.includes(slug[0]))
      : undefined;
  const key = slug?.[1]?.split("-")[0];
  const params = kind === "c" ? await searchParams : {};
  const criteria = readListing(params, Number.MAX_SAFE_INTEGER);
  const { number } = criteria;
  const categoryId =
    kind === "c" && key && /^\d{1,9}$/.test(key) ? Number(key) : null;
  const { value: data, page: initialPage } = previewOnly
    ? { value: previewCatalog, page: undefined }
    : await storefront(categoryId, JSON.stringify(criteria));
  const story =
    kind === "blog" && slug?.length === 2
      ? stories.findIndex((a) => a.slugs.includes(slug[1]))
      : -1;
  const blog = kind === "blog" && (slug?.length === 1 || story >= 0);
  const zone =
    (kind === "livrare" || kind === "dostavka") && slug?.length === 2
      ? served((data as import("../../data").Catalog).deliveryZones).find(
          (z) =>
            decodeURIComponent(cityPath(lang, z)).split("/").pop() === slug[1],
        )
      : undefined;
  const journal = blog || !!zone;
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

  if (category && number > 1) {
    const price = priceLookup(data.discounts);
    const ceiling = data.products.reduce((v, a) => Math.max(v, price(a)), 1);
    const { limits } = readListing(params, ceiling);
    const count =
      initialPage?.count ??
      listing(
        data.products.filter((x) => x.category === category.id),
        limits,
        "",
        price,
      ).length;
    if ((number - 1) * pageSize >= count) notFound();
  }
  const path = (l: string) =>
    zone
      ? cityPath(l, zone)
      : blog
        ? blogPath(l, story < 0 ? undefined : story)
        : company
          ? companyPath(company, l)
          : catalog
            ? catalogPath(l)
            : product
            ? shopPath(l, "p", product)
            : category
              ? shopPath(l, "c", category)
              : "/" + l;
  if (slug) {
    if (!journal && !company && !catalog && (slug.length !== 2 || (!product && !category)))
      notFound();
    const requested = "/" + lang + "/" + slug.join("/");
    if (requested !== path(lang) && requested !== decodeURI(path(lang)))
      permanentRedirect(path(lang));
  }
  return {
    lang,
    company,
    product,
    category,
    catalog,
    path,
    data,
    params,
    number,
    initialPage,
    journal,
    story,
    zone,
  };
}
export async function generateMetadata(args: Args) {
  const {
    lang,
    company,
    product,
    category,
    catalog,
    path,
    number,
    params,
    journal,
    story,
    zone,
    data,
  } = await resolve(args);
  const suffix = number > 1 ? "?page=" + number : "";
  const index = canIndex && !Object.keys(params).some((k) => k !== "page");
  const ru = lang === "ru",
    item = product || category;
  const article = stories[story];
  const name = zone
    ? ru
      ? "Доставка мебели — " + zone.ru
      : "Livrare mobilă în " + zone.ro
    : journal
      ? article
        ? titleOf(article, lang)
        : ru
          ? "Блог · Как выбрать мебель"
          : "Blog · Cum alegi mobila"
      : company
        ? sections[company].title[+ru]
        : catalog
          ? ru ? "Каталог мебели" : "Catalog de mobilă"
          : item
          ? titleOf(item, lang)
          : ru
            ? "Мебель в Молдове"
            : "Mobilă în Moldova";
  const seo = product ? productSeo(product, lang) : undefined;
  const title =
    seo?.title ??
    name +
      (number > 1 ? (ru ? " · Страница " : " · Pagina ") + number : "") +
      " · NovaMobil.md";
  const examples = category
    ? data.products
        .filter((x) => x.category === category.id)
        .slice(0, 3)
        .map((p) => titleOf(p, lang))
        .join(", ")
    : "";
  const description =
    seo?.description ??
    (company
      ? sections[company].description[+ru]
      : zone
        ? ru
          ? name +
            ". Стоимость доставки " +
            zone.delivery +
            " MDL. Уточните условия подъёма и сборки."
          : name +
            ". Transport " +
            zone.delivery +
            " MDL. Vezi costurile pentru urcare și montaj."
        : journal
          ? article
            ? article.lead.split("|")[+ru]
            : ru
              ? "Как измерить комнату и выбрать кровать, диван или обеденный стол."
              : "Cum măsori camera și alegi patul, canapeaua sau masa cu scaune."
          : category
            ? ru
              ? name + " в Молдове. Сравните размеры и материалы. " + examples
              : name +
                " în Moldova. Compară dimensiunile și materialele. " +
                examples
            : ru
              ? "Мебель для спальни, гостиной и столовой в Молдове. Сравните модели и подберите комплект по бюджету."
              : "Mobilă pentru dormitor, living și sufragerie în Moldova. Compară modelele și alege un set în bugetul tău.");
  const image =
    product?.image ||
    data.products.find((a) => a.category === category?.id)?.image;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: path(lang) + suffix,
      siteName: "NovaMobil.md",
      locale: ru ? "ru_MD" : "ro_MD",
      type: article ? "article" : "website",
      ...(image ? { images: [{ url: image, alt: seo?.alt || name }] } : {}),
    },
    robots: { index, follow: canIndex },
    alternates: {
      canonical: path(lang) + suffix,
      languages: { ro: path("ro") + suffix, ru: path("ru") + suffix },
    },
    metadataBase: siteOrigin(),
  };
}
export default async function Page(args: Args) {
  const {
    lang,
    company,
    product,
    category,
    catalog,
    path,
    data,
    params,
    initialPage,
    journal,
    story,
    zone,
  } = await resolve(args);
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
        image: frames(product)
          .filter((m) => m.kind !== "video")
          .map((m) => m.src)
          .map((src) => new URL(src, siteOrigin()).href),
        description: productSeo(product, lang).description,
        material:
          product.material.split("|")[+(lang === "ru")] ||
          product.material.split("|")[0],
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
  const origin = siteOrigin();
  const parent = product
    ? data.categories.find((c) => c.id === product.category)
    : category;
  const trail = [
    {
      name: lang === "ru" ? "Главная" : "Acasă",
      item: new URL("/" + lang, origin).href,
    },
  ];
  if (parent)
    trail.push({
      name: titleOf(parent, lang),
      item: new URL(shopPath(lang, "c", parent), origin).href,
    });
  if (product)
    trail.push({
      name: titleOf(product, lang),
      item: new URL(path(lang), origin).href,
    });
  const extra = parent
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: trail.map((x, i) => ({
          "@type": "ListItem",
          position: i + 1,
          ...x,
        })),
      }
    : journal && stories[story]
      ? {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: titleOf(stories[story], lang),
          inLanguage: lang,
          mainEntityOfPage: new URL(path(lang), origin).href,
        }
      : !company && !journal && !product
        ? {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "NovaMobil.md",
            url: origin.href,
            logo: new URL("/brand/nm-joinery.svg", origin).href,
          }
        : null;
  return (
    <>
      {canIndex && extra && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(extra).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {canIndex && productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <SpeedReadout ru={lang === "ru"} />
      <Store
        data={{ ...data, products: [] }}
        packed={pack(data.products, product?.id)}
        listingParams={params}
        initialPage={initialPage}
        optimizeImages={previewOnly || process.env.PUBLIC_SITE === "true"}
        previewOnly={previewOnly}
        initialCompany={company}
        editorial={journal ? { story, zone } : undefined}
        initial={lang}
        product={product?.id ?? null}
        category={category?.id}
        catalog={catalog}
      />
    </>
  );
}
