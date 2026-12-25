import { Suspense } from "react";
import { routes } from "@/config/routes";
import { buildMetadata } from "@/lib/seo/metadata";
import { RemedyListView } from "@/features/remedy-store/components/RemedyListView";
import { RemedyGridSkeleton } from "@/features/remedy-store/components/RemedyParts";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return buildMetadata({ locale: lang, path: routes.remedyAll, title: "All Remedies", description: "Every astrological remedy you can book with our astrologers on a live Google Meet video call." });
}

export default function RemedyAllPage() {
  return (
    <Suspense fallback={<div className="container-page py-10"><RemedyGridSkeleton count={8} /></div>}>
      <RemedyListView />
    </Suspense>
  );
}
