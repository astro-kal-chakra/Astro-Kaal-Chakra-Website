import { AppDownloadPopup } from "@/components/layout/AppDownloadPopup";
import { CookieConsent } from "@/components/layout/CookieConsent";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SmartAppBanner } from "@/components/layout/SmartAppBanner";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { ProfileReminder } from "@/features/auth/components/ProfileReminder";
import { contentService } from "@/lib/api/services/content.service";

/** Standard chrome for all browseable pages: header, footer, app banner. */
export default async function SiteLayout({ children, params }) {
  const { lang } = await params;
  const config = await contentService.getSiteConfig(); // app links & support contacts from the dashboard settings
  return (
    <>
      <SmartAppBanner appLinks={config.appLinks} />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer locale={lang} config={config} />
      <WhatsAppButton whatsapp={config.support?.whatsapp} />
      {/* "Please complete your profile" nudge every 20–30 min for users who skipped onboarding */}
      <ProfileReminder />
      <CookieConsent />
      {/* "Get the app" popup a few seconds after landing (only when a store link is set in the dashboard) */}
      <AppDownloadPopup appLinks={config.appLinks} freeChat={config.freeChat} />
    </>
  );
}
