import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { routes } from "@/config/routes";
import { astrologerService } from "@/lib/api/services/astrologer.service";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCompact } from "@/lib/utils/format";
import { JsonLd } from "@/components/seo/JsonLd";
import { Avatar } from "@/components/ui/Avatar";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RatingStars } from "@/components/ui/RatingStars";
import { ReviewCard } from "@/features/home/components/InfoSections";
import { MoreReviews } from "@/features/astrologers/components/MoreReviews";

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  const a = await astrologerService.getBySlug(slug);
  if (!a) return {};
  return buildMetadata({
    locale: lang,
    path: routes.astrologerReviews(slug),
    title: `${a.name} Reviews`,
    description:
      a.reviewCount > 0
        ? `Read ${a.reviewCount} ${a.reviewCount === 1 ? "review" : "reviews"} of ${a.name} from users who completed a session. Rated ${Number(a.rating).toFixed(1)}/5 on Astro Kaal Chakra.`
        : `Reviews of ${a.name} from users who completed a session on Astro Kaal Chakra.`,
  });
}

/** Every review of one astrologer: the first page server-rendered, "Show more reviews" loads the rest. */
export default async function AstrologerReviewsPage({ params }) {
  const { lang, slug } = await params;
  const a = await astrologerService.getBySlug(slug);
  if (!a) notFound();

  const reviews = await astrologerService.getReviews(a.id);
  const total = reviews.total ?? reviews.items.length;

  return (
    <div className="container-page max-w-4xl py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
        <ol className="flex flex-wrap gap-1">
          <li>
            <LocaleLink href="/" className="hover:text-accent">Home</LocaleLink> /
          </li>
          <li>
            <LocaleLink href={routes.astrologers} className="hover:text-accent">Talk to Astrologer</LocaleLink> /
          </li>
          <li>
            <LocaleLink href={routes.astrologer(a.slug)} className="hover:text-accent">{a.name}</LocaleLink> /
          </li>
          <li aria-current="page" className="text-fg">
            Reviews
          </li>
        </ol>
      </nav>

      <Card className="mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar src={a.avatarUrl} name={a.name} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl text-fg">{`Reviews of ${a.name}`}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <RatingStars value={a.rating} size={16} showValue />
            <span>{`· ${formatCompact(total, lang)} ${total === 1 ? "review" : "reviews"}`}</span>
          </div>
        </div>
        <ButtonLink href={routes.astrologer(a.slug)} variant="outline" size="sm">
          <ArrowLeft className="size-4" aria-hidden />
          Back to profile
        </ButtonLink>
      </Card>

      {reviews.items.length === 0 && <p className="text-sm text-muted">No reviews yet.</p>}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {reviews.items.map((r) => (
          <ReviewCard key={r.id} review={r} locale={lang} astrologerName={a.name} />
        ))}
        <MoreReviews astrologerId={a.id} astrologerName={a.name} hasMore={reviews.hasMore ?? reviews.items.length < total} locale={lang} />
      </ul>

      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Talk to Astrologer", path: routes.astrologers },
          { name: a.name, path: routes.astrologer(a.slug) },
          { name: "Reviews", path: routes.astrologerReviews(a.slug) },
        ])}
      />
    </div>
  );
}
