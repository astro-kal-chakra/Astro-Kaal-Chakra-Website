import { Suspense } from "react";
import { routes } from "@/config/routes";
import { buildMetadata } from "@/lib/seo/metadata";
import { RemedyBookingFlow } from "@/features/remedy-store/components/RemedyBookingFlow";

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  return buildMetadata({ locale: lang, path: routes.remedyBook(slug), title: "Book Remedy", noIndex: true });
}

export default async function RemedyBookPage({ params }) {
  const { slug } = await params;
  return (
    <Suspense fallback={null}>
      <RemedyBookingFlow slug={slug} />
    </Suspense>
  );
}
