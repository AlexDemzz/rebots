import { createFileRoute } from "@tanstack/react-router";

import {
  ContactLink,
  LegalPage,
  LegalSection,
} from "@/components/landing/legal-page";
import { marketingHead } from "@/lib/marketing-head";
import { PUBLISHER } from "@/lib/publisher";
import { repoStarsQuery } from "@/lib/repo-stars-query";

const PUBLISHER_ROWS = [
  { term: "Name", value: `${PUBLISHER.name}, ${PUBLISHER.status}` },
  { term: "Address", value: PUBLISHER.address },
  { term: "Phone", value: PUBLISHER.phone },
  { term: "Email", value: <ContactLink /> },
  { term: "SIREN", value: PUBLISHER.siren },
  { term: "APE code", value: PUBLISHER.ape },
  { term: "Publication director", value: PUBLISHER.name },
];

const LegalNoticePage = () => {
  const { stars } = Route.useLoaderData();

  return (
    <LegalPage
      stars={stars}
      lines={["Who’s behind", { text: "the bots.", scale: 1.3 }]}
      intro="Who publishes rebots.app, who hosts it and how to reach them."
    >
      <LegalSection title="Publisher">
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)]">
          {PUBLISHER_ROWS.map((row) => (
            <div key={row.term} className="sm:contents">
              <dt className="font-semibold">{row.term}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </LegalSection>
      <LegalSection title="Host">
        <p>
          Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, United
          States. Phone: +1 650 319 8930.{" "}
          <a
            href="https://www.cloudflare.com"
            className="underline underline-offset-4"
          >
            cloudflare.com
          </a>
        </p>
      </LegalSection>
      <LegalSection title="Names and logos">
        <p>
          The Re:bots name, logo and illustrations belong to the publisher. The
          other names and logos on this site belong to their owners, and showing
          them does not mean they endorse Re:bots.
        </p>
      </LegalSection>
      <LegalSection title="Report a problem">
        <p>
          To report illegal content or a security problem, write to{" "}
          <ContactLink />.
        </p>
      </LegalSection>
    </LegalPage>
  );
};

export const Route = createFileRoute("/legal")({
  loader: async ({ context: { queryClient } }) => ({
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: "/legal",
      title: "Legal notice · Re:bots",
      description: "Who publishes and hosts rebots.app, and how to reach them.",
    }),
  component: LegalNoticePage,
});
