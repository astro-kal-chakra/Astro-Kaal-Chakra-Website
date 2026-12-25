import { Suspense } from "react";
import { routes } from "@/config/routes";
import { buildMetadata } from "@/lib/seo/metadata";
import { RemedyListView } from "@/features/remedy-store/components/RemedyListView";
import { RemedyGridSkeleton } from "@/features/remedy-store/components/RemedyParts";

const titleOf = (slug) => String(slug).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  return buildMetadata({ locale: lang, path: routes.remedyCategory(slug), title: `${titleOf(slug)} Remedies`, description: `Book ${titleOf(slug).toLowerCase()} remedies with verified astrologers, live on Google Meet.` });
}

export default async function RemedyCategoryPage({ params }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div className="container-page py-10"><RemedyGridSkeleton count={8} /></div>}>
      <RemedyListView category={slug} />
    </Suspense>
  );
}
