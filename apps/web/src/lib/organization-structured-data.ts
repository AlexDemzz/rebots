import { SITE_REPO_URL } from "@rebots/api/repo-stars";

import { PUBLISHER } from "./publisher";
import { requestOrigin } from "./request-origin";

/** Who is behind the site, for search engines and agents. The postal address stays on /legal. */
export const organizationStructuredData = (description: string) => {
  const url = requestOrigin();
  return {
    type: "application/ld+json",
    children: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Re:bots",
      description,
      url,
      logo: `${url}/icon-512.png`,
      email: PUBLISHER.email,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: PUBLISHER.email,
        url: `${url}/contact`,
      },
      knowsAbout: ["AI agents", "MCP"],
      sameAs: [SITE_REPO_URL],
    }),
  };
};
