import { DESKTOP_OSES, OS_NAMES } from "./downloads";
import type { DesktopOs } from "./downloads";
import { requestOrigin } from "./request-origin";

/** What search engines read to know this page is where an app is downloaded. */
export const appStructuredData = ({
  path,
  description,
  oses = DESKTOP_OSES,
}: {
  path: string;
  description: string;
  oses?: readonly DesktopOs[];
}) => ({
  type: "application/ld+json",
  children: JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Re:bots",
    description,
    applicationCategory: "BusinessApplication",
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    operatingSystem: oses.map((os) => OS_NAMES[os]).join(", "),
    url: requestOrigin(),
    downloadUrl: new URL(path, requestOrigin()).toString(),
  }),
});
