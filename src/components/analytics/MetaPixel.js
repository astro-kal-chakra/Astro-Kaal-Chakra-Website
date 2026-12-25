"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { siteConfig } from "@/config/site";

/**
 * Meta (Facebook) Pixel: the base code from Events Manager, loaded after the page becomes interactive.
 * The base code sends one PageView on the first load. Page changes in the app don't reload the page, so
 * each later route change sends its own PageView. Production builds only, so local testing doesn't add
 * fake visits to the ad reports. With several pixel IDs, each `track` call reports to all of them.
 */
export function MetaPixel() {
  const ids = siteConfig.metaPixelIds;
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (!ids.length) return;
    if (first.current) {
      first.current = false; // the base code already tracked this first page view
      return;
    }
    window.fbq?.("track", "PageView");
  }, [ids, pathname]);

  if (!ids.length || process.env.NODE_ENV !== "production") return null;

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
${ids.map((id) => `fbq('init', '${id}');`).join("\n")}
fbq('track', 'PageView');`}
      </Script>
      <noscript>
        {ids.map((id) => (
          // eslint-disable-next-line @next/next/no-img-element -- tracking pixel for visitors without JavaScript
          <img key={id} height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`} />
        ))}
      </noscript>
    </>
  );
}
