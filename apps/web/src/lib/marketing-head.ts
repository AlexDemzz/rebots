import funkyFont from "@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2?url";

import { requestOrigin } from "./request-origin";

/** The head of a marketing page: its title and description everywhere they are read, and its one URL. */
export const marketingHead = ({
  path,
  title,
  description,
}: {
  path: string;
  title: string;
  description: string;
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
    ],
    links: [
      { rel: "canonical", href: canonical },
      {
        rel: "preload",
        href: funkyFont,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      },
    ],
  };
};
