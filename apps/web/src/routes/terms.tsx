import { createFileRoute, Link } from "@tanstack/react-router";

import {
  LegalList,
  LegalPage,
  LegalSection,
} from "@/components/landing/legal-page";
import { marketingHead } from "@/lib/marketing-head";
import { PUBLISHER } from "@/lib/publisher";
import { repoStarsQuery } from "@/lib/repo-stars-query";

const TermsPage = () => {
  const { stars } = Route.useLoaderData();

  return (
    <LegalPage
      stars={stars}
      lines={["House rules.", { text: "The short kind.", scale: 0.72 }]}
      intro="These terms apply when you use rebots.app or the Re:bots desktop app connected to it. By signing in, you accept them."
    >
      <LegalSection title="The service">
        <p>
          Re:bots is an inbox where your AI agents file questions, approvals and
          to-dos, and which sends your answers back. It is provided by{" "}
          {PUBLISHER.name}.
        </p>
      </LegalSection>
      <LegalSection title="Your account">
        <p>
          You sign in with a code sent by email, so whoever reads that mailbox
          can open your inbox: keep it safe, and tell us if someone else got in.
        </p>
      </LegalSection>
      <LegalSection title="Your agents and your answers">
        <LegalList>
          <li>
            You choose which agents to connect, and you are responsible for what
            they file and for what they do with your answers.
          </li>
          <li>
            An ask can carry a deadline and a default answer. If you do not
            reply in time, the default is sent.
          </li>
          <li>
            Re:bots carries questions and answers. It does not check them. Do
            not make it the only safeguard for anything that could cause harm or
            a serious loss.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection title="Your content">
        <p>
          What you and your agents put in the inbox stays yours. You allow us to
          store, display and send it only as far as running the service
          requires. The{" "}
          <Link to="/privacy" className="underline underline-offset-4">
            privacy page
          </Link>{" "}
          says how it is handled.
        </p>
      </LegalSection>
      <LegalSection title="What is not allowed">
        <LegalList>
          <li>Anything illegal, or that harms other people.</li>
          <li>
            Trying to reach other people’s data, or to break or overload the
            service.
          </li>
          <li>
            Sending spam or malware through it, or pointing webhooks at systems
            you have no right to use.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection title="Availability">
        <p>
          We work to keep Re:bots running, but it can be interrupted, change or
          lose a delivery, and no uptime is promised.
        </p>
      </LegalSection>
      <LegalSection title="Liability">
        <p>
          The service is provided as it is. As far as the law allows, we are not
          liable for indirect losses, or for what an agent does with an answer.
          Nothing here limits liability that cannot be limited by law, or the
          rights you have as a consumer.
        </p>
      </LegalSection>
      <LegalSection title="Leaving">
        <p>
          You can stop at any time and delete your account in Settings. We can
          suspend an account that breaks these terms, and we say why unless the
          law prevents it.
        </p>
      </LegalSection>
      <LegalSection title="Changes and law">
        <p>
          These terms can change: the date at the top says when they last did.
          French law governs them. If you are a consumer, you keep the
          protection of the law of the country you live in, and you can go to
          its courts.
        </p>
      </LegalSection>
    </LegalPage>
  );
};

export const Route = createFileRoute("/terms")({
  loader: async ({ context: { queryClient } }) => ({
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: "/terms",
      title: "Terms · Re:bots",
      description: "The terms that apply when you use Re:bots.",
    }),
  component: TermsPage,
});
