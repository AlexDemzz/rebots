import { createFileRoute, Link } from "@tanstack/react-router";

import { CookieChoice } from "@/components/cookie-toast";
import {
  ContactLink,
  LegalList,
  LegalPage,
  LegalSection,
} from "@/components/landing/legal-page";
import { marketingHead } from "@/lib/marketing-head";
import { PUBLISHER } from "@/lib/publisher";
import { repoStarsQuery } from "@/lib/repo-stars-query";

const PrivacyPage = () => {
  const { stars } = Route.useLoaderData();

  return (
    <LegalPage
      stars={stars}
      lines={["Your asks.", { text: "Your business.", scale: 0.72 }]}
      intro="What rebots.app stores about you, why, who else sees it and how to have it removed. There are no ads, and your data is not sold."
    >
      <LegalSection title="Who is responsible">
        <p>
          {PUBLISHER.name} runs rebots.app and is the controller of the data
          described here. Write to <ContactLink /> for anything about your data.
          The full contact details are in the{" "}
          <Link to="/legal" className="underline underline-offset-4">
            legal notice
          </Link>
          .
        </p>
        <p>
          If you use Re:bots on a server run by someone else, that person is
          responsible for your data, and this page does not apply.
        </p>
      </LegalSection>
      <LegalSection title="What is stored">
        <LegalList>
          <li>
            <strong>Your account:</strong> your email address, and your name if
            one is set. If you sign in with Google or Apple, they give us both,
            with the identifier of your account there. With Apple you can hide
            your address.
          </li>
          <li>
            <strong>Your sign-ins:</strong> the IP address and browser of each
            session, and counters by IP address that limit repeated attempts.
          </li>
          <li>
            <strong>Technical logs:</strong> Cloudflare records the requests
            made to the site, with their IP address and time.
          </li>
          <li>
            <strong>Your visits:</strong> the pages you open, without the
            content of your inbox. The section on cookies says how.
          </li>
          <li>
            <strong>Your inbox:</strong> what your agents file (titles, text,
            links, attached context) and what you answer.
          </li>
          <li>
            <strong>Your sources:</strong> the name of each platform, the agents
            you allowed, and the webhook address that answers go to. Webhook
            secrets are encrypted before they are stored.
          </li>
          <li>
            <strong>Your notification settings:</strong> the ntfy server and
            topic, if you set them, and a push token for each phone where you
            allow notifications in the mobile app.
          </li>
        </LegalList>
        <p>
          Agents decide what they file. Do not let them send passwords, health
          data or other sensitive details that the question does not need.
        </p>
      </LegalSection>
      <LegalSection title="Why it is used">
        <LegalList>
          <li>
            To run the service you asked for: signing you in, showing your asks
            and sending your answers back. The legal basis is our contract with
            you.
          </li>
          <li>
            To keep it safe: limiting sign-in attempts and looking into abuse or
            failures. The legal basis is our legitimate interest in a secure
            service.
          </li>
          <li>
            To know which pages are read and what brings people here. Without a
            cookie, the legal basis is our legitimate interest. With one, it is
            your consent, and you can take it back at any time.
          </li>
        </LegalList>
        <p>
          Your asks and answers are not used for advertising or to train AI
          models.
        </p>
      </LegalSection>
      <LegalSection title="Who else receives it">
        <LegalList>
          <li>
            <strong>Cloudflare</strong> hosts the site and its database, and
            delivers the sign-in emails.
          </li>
          <li>
            <strong>Google or Apple</strong>, only if you sign in with them,
            learn that you signed in to Re:bots. They receive nothing from your
            inbox.
          </li>
          <li>
            <strong>PostHog</strong> counts the visits, on its servers in the
            European Union.
          </li>
          <li>
            <strong>The platforms you connect</strong> receive your answers,
            through the webhook you set or when their agents ask for them. Their
            own policies apply from there.
          </li>
          <li>
            <strong>Your ntfy server</strong>, only if you turn notifications
            on, receives the title of each ask, its kind, the name of the bot
            and the platform, a link to the ask, and the default answer when a
            deadline applies it. Anyone who knows a public ntfy topic can read
            all of this.
          </li>
          <li>
            <strong>Expo, and Apple or Google</strong>, only if you allow
            notifications in the mobile app, deliver them to your phone. They
            receive the same details, with an identifier of the ask instead of
            the link, and how many asks are waiting.
          </li>
        </LegalList>
        <p>
          Cloudflare, Expo, Apple and Google are US companies and may process
          data outside the European Economic Area. Cloudflare relies on the
          EU–US Data Privacy Framework and the European Commission’s standard
          contractual clauses.
        </p>
      </LegalSection>
      <LegalSection title="How long it is kept">
        <LegalList>
          <li>
            Asks and answers stay until you delete the source they were filed
            under, or until you delete your account.
          </li>
          <li>
            The copy of an answer sent to a webhook is erased 30 days after it
            is delivered. A copy that was cancelled or could not be delivered
            stays as long as its ask.
          </li>
          <li>
            A sign-in ends when you sign out, or after 7 days without use. Its
            IP address and browser are erased then. The counters by IP address
            are erased after about a day.
          </li>
          <li>
            Technical logs are kept for up to 30 days, and visit counts for at
            most 25 months.
          </li>
          <li>A sign-in code works for 10 minutes.</li>
          <li>
            A phone’s push token is erased when you sign out of the app, when
            the phone is reported gone, or when you delete your account.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection id="cookies" title="Cookies">
        <p>
          The cookies that sign you in and keep you signed in are strictly
          necessary, so they are not up for a choice. One of them stays for 180
          days after a sign-in: it tells your browser from a stranger’s when
          someone asks for too many codes for your address.
        </p>
        <p>
          Everything else is for one purpose, counting visits with PostHog.
          Until you say yes, and after you say no, it only counts the pages you
          open. Nothing is stored in your browser. PostHog tells one visit from
          the next with an anonymous identifier, made on its servers from your
          IP address and browser, that changes every day. It does not keep your
          IP address.
        </p>
        <p>
          If you say yes, PostHog keeps an identifier in a cookie for 180 days,
          and in your browser’s storage, so it can recognise your browser from
          one visit to the next. It also counts clicks on the public pages,
          without the text you clicked. It never counts clicks in your inbox,
          records your screen or learns who you are.
        </p>
        <p>
          Your choice is kept in a cookie for 180 days, then you are asked
          again.
        </p>
        <CookieChoice />
      </LegalSection>
      <LegalSection title="Your rights">
        <p>
          You have the right to access your data, to have it corrected or
          erased, to restrict or object to its use, to receive it in a portable
          form, and to leave instructions for what happens to it after your
          death. Write to <ContactLink /> and ask. You can delete your account
          yourself, with everything in it, in Settings.
        </p>
        <p>
          You can also complain to the{" "}
          <a
            href="https://www.cnil.fr/en/complaints"
            className="underline underline-offset-4"
          >
            CNIL
          </a>
          , the French data protection authority: 3 place de Fontenoy, TSA
          80715, 75334 Paris Cedex 07, France.
        </p>
      </LegalSection>
      <LegalSection title="Changes">
        <p>This page can change. The date at the top says when it last did.</p>
      </LegalSection>
    </LegalPage>
  );
};

export const Route = createFileRoute("/privacy")({
  loader: async ({ context: { queryClient } }) => ({
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: "/privacy",
      title: "Privacy · Re:bots",
      description:
        "What Re:bots stores about you, why, who else sees it and how to have it removed.",
    }),
  component: PrivacyPage,
});
