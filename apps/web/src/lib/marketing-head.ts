import sansFont from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url";
import funkyFont from "@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2?url";

import { requestOrigin } from "./request-origin";

/** A page's own Open Graph image, 1200 by 630, drawn by scripts/brand-assets.mjs. */
export interface OgImage {
  path: string;
  alt: string;
}

export const DOWNLOAD_OG_IMAGE: OgImage = {
  path: "/og-download.png",
  alt: "Download Re:bots. A small robot under a striped parachute comes down onto a laptop.",
};

export const CONNECT_OG_IMAGE: OgImage = {
  path: "/og-connect.png",
  alt: "Connect your agents. Three small robots line up to plug their cables into a switchboard.",
};

const ogImageMeta = ({ path, alt }: OgImage) => {
  const url = new URL(path, requestOrigin()).toString();
  return [
    { property: "og:image", content: url },
    // Repeated from the root: they describe the og:image they come after.
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:image", content: url },
    { name: "twitter:image:alt", content: alt },
  ];
};

/** The head of a marketing page: its title and description everywhere they are read, and its one URL. Without `image`, it shares the root's. */
export const marketingHead = ({
  path,
  title,
  description,
  image,
}: {
  path: string;
  title: string;
  description: string;
  image?: OgImage;
}) => {
  const canonical = new URL(path, requestOrigin()).toString();
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "color-scheme", content: "light" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(image ? ogImageMeta(image) : []),
    ],
    links: [
      { rel: "canonical", href: canonical },
      // Both, or the text wraps again and moves the page when they arrive.
      ...[sansFont, funkyFont].map((href) => ({
        rel: "preload",
        href,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
    ],
  };
};
