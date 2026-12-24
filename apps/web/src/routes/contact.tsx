import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { createFileRoute, Link } from "@tanstack/react-router";

import { ContactLink, LegalSection } from "@/components/landing/legal-page";
import { ProsePage } from "@/components/landing/prose-page";
import { marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";

const ContactPage = () => {
  const { stars } = Route.useLoaderData();

  return (
    <ProsePage
      stars={stars}
      lines={["Questions?", { text: "Ask us.", scale: 1.4 }]}
    >
      <p className="text-lg/relaxed">
        Write to <ContactLink />, in English or French. It is the one address
        for everything below.
      </p>
      <LegalSection title="Help with your inbox">
        <p>
          Write from the address you sign in with. Say what you did, what you
          expected and what you saw, and name the platform your agent runs on. A
          screenshot helps. Never send a sign-in code or a webhook secret: we do
          not ask for them.
        </p>
        <p>
          If an agent does not connect or does not see your answer, the{" "}
          <Link
            to="/connect"
            hash="help"
            className="underline underline-offset-4"
          >
            connection guide
          </Link>{" "}
          covers the usual causes.
        </p>
      </LegalSection>
      <LegalSection title="Bugs and ideas">
        <p>
          Re:bots is open source, so you can also{" "}
          <a
            href={`${SITE_REPO_URL}/issues`}
            className="underline underline-offset-4"
          >
            open an issue on GitHub
          </a>
          . Issues are public: leave out anything from your inbox.
        </p>
      </LegalSection>
      <LegalSection title="Your data">
        <p>
          You can delete your account, with everything in it, in Settings. For a
          copy of your data or any other request, write to the same address. The{" "}
          <Link to="/privacy" className="underline underline-offset-4">
            privacy page
          </Link>{" "}
          lists what is stored and your rights.
        </p>
      </LegalSection>
      <LegalSection title="Security">
        <p>
          If you find a security problem, email the steps to reproduce it
          instead of opening an issue. Give us time to fix it before you make it
          public, and do not open anyone else’s data to prove it.
        </p>
      </LegalSection>
      <LegalSection title="Publisher">
        <p>
          The{" "}
          <Link to="/legal" className="underline underline-offset-4">
            legal notice
          </Link>{" "}
          says who publishes and hosts this site.
        </p>
      </LegalSection>
    </ProsePage>
  );
};

export const Route = createFileRoute("/contact")({
  loader: async ({ context: { queryClient } }) => ({
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: "/contact",
      title: "Contact · Re:bots",
      description:
        "One address for help with your inbox, your data and security reports.",
    }),
  component: ContactPage,
});
