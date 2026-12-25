import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { remedyStoreService } from "@/lib/api/services/remedyStore.service";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { RemedyDetailView } from "@/features/remedy-store/components/RemedyDetailView";

/** Server read for the title, description and structured data; null while the store is off or on any error. */
const load = (slug) => remedyStoreService.detail(slug, { cache: "no-store" }).catch(() => null);

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  const r = await load(slug);
  if (!r) return buildMetadata({ locale: lang, path: routes.remedyDetail(slug), title: "Remedy", noIndex: true });
  return buildMetadata({
    locale: lang,
    path: routes.remedyDetail(r.slug),
    title: `${r.title}: Book Online with an Astrologer`,
    description: r.summary || `Book ${r.title} with a verified astrologer, live on Google Meet. ${r.durationMinutes} minutes.`,
    image: r.images?.[0] || undefined,
  });
}

export default async function RemedyPage({ params }) {
  const { slug } = await params;
  const r = await load(slug);
  const url = new URL(routes.remedyDetail(slug), siteConfig.url).toString();
  return (
    <>
      <RemedyDetailView slug={slug} />
      {r && (
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "Service",
              name: r.title,
              description: r.summary || r.description || r.title,
              url,
              ...(r.images?.[0] ? { image: r.images[0] } : {}),
              provider: { "@type": "Organization", name: siteConfig.name },
              ...(r.startingPrice != null ? { offers: { "@type": "Offer", price: r.startingPrice, priceCurrency: "INR", url } } : {}),
              ...(r.rating >= 1 && r.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: r.rating, reviewCount: r.ratingCount, bestRating: 5, worstRating: 1 } } : {}),
            },
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Remedies", path: routes.remedyStore },
              { name: r.title, path: routes.remedyDetail(slug) },
            ]),
          ]}
        />
      )}
    </>
  );
}
