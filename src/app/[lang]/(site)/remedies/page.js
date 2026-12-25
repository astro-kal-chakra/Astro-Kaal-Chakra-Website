import { routes } from "@/config/routes";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/seo/JsonLd";
import { RemedyStoreHome } from "@/features/remedy-store/components/RemedyStoreHome";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return buildMetadata({
    locale: lang,
    path: routes.remedyStore,
    title: "Book Remedies and Puja Online with Astrologers",
    description: "Book astrological remedies like Mangal Shanti, Shani puja and Kaal Sarp puja with verified astrologers. Pick a time, pay from your wallet and join live on Google Meet.",
  });
}

export default function RemedyStorePage() {
  return (
    <>
      <RemedyStoreHome />
      <JsonLd data={[breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Remedies", path: routes.remedyStore }])]} />
    </>
  );
}
