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
            <strong>Your visits:</strong> the pages you open and, only if you
            say yes, which features you use, in a browser or in the desktop app.
            Never what your inbox holds. The section on cookies and usage
            statistics says what is sent, and when.
          </li>
          <li>
            <strong>Crash reports:</strong> when the site or the desktop app
            fails, the kind of the error and where in our code it happened,
            unless you turn them off. The section on crash reports says what
            they hold.
          </li>
          <li>
            <strong>Your use of the phone apps:</strong> usage statistics and
            crash reports, each only if you allow it. The section on the phone
            apps says what they hold.
          </li>
          <li>
            <strong>Your inbox:</strong> what your agents file (titles, text,
            links, attached context) and what you answer.
          </li>
          <li>
            <strong>Your sources:</strong> the name of each platform, the agents
            you allowed, whether they said a webhook can reach them, and the
            webhook address that answers go to. Webhook secrets are encrypted
            before they are stored.
          </li>
          <li>
            <strong>Your phones:</strong> a push token for each one where you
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
            To count the pages that are opened in a browser, until you answer
            our question about it. The legal basis is our legitimate interest,
            and saying no stops it.
          </li>
          <li>
            To know which pages and features are used, on the site and in the
            desktop app, and what brings people here. The legal basis is your
            consent, and you can take it back at any time.
          </li>
          <li>
            To find and fix what fails on the site and in the desktop app. The
            legal basis is our legitimate interest in a service that works, and
            you can object by turning crash reports off.
          </li>
          <li>
            To know which features of the phone apps are used. The legal basis
            is your consent, and you can take it back at any time.
          </li>
          <li>
            To find and fix what fails in the phone apps. The legal basis is
            your consent, given apart from the one above, and you can take it
            back at any time.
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
            <strong>PostHog</strong> counts the visits, and receives crash
            reports and what you allow the site, the desktop app and the phone
            apps to send. It works for us as a processor and stores this data in
            Germany.
          </li>
          <li>
            <strong>The platforms you connect</strong> receive your answers,
            through the webhook you set or when their agents ask for them. Their
            own policies apply from there.
          </li>
          <li>
            <strong>Expo, and Apple or Google</strong>, only if you allow
            notifications in the mobile app, deliver them to your phone. They
            receive the title of each ask, the name of the bot and the platform,
            an identifier of the ask, the default answer when a deadline applies
            it, and how many asks are waiting.
          </li>
        </LegalList>
        <p>
          Cloudflare, PostHog, Expo, Apple and Google are US companies and may
          process data outside the European Economic Area. Cloudflare and
          PostHog rely on the EU–US Data Privacy Framework and the European
          Commission’s standard contractual clauses.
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
          <li>Technical logs are kept for up to 30 days.</li>
          <li>
            Visit counts and usage statistics are kept for about one year, and
            so are crash reports. PostHog then deletes them in batches.
          </li>
          <li>A sign-in code works for 10 minutes.</li>
          <li>
            A phone’s push token is erased when you sign out of the app, when
            the phone is reported gone, or when you delete your account.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection id="cookies" title="Cookies and usage statistics">
        <p>
          The cookies that sign you in and keep you signed in are strictly
          necessary, so they are not up for a choice. One of them stays for 180
          days after a sign-in: it tells your browser from a stranger’s when
          someone asks for too many codes for your address.
        </p>
        <p>
          The other cookies are for one purpose, usage statistics with PostHog:
          which pages and features are used, and how people find us. Each
          browser asks you once. The desktop app doesn’t ask: statistics are off
          there until you turn them on in Settings. Re:bots works the same
          either way.
        </p>
        <LegalList>
          <li>
            <strong>Before you answer, in a browser:</strong> PostHog only
            counts the pages you open. It receives the address of the page, the
            name of the site you came from, your time zone, and what your
            browser says of itself and of your system. Nothing is stored in your
            browser. PostHog tells one visit from the next with an anonymous
            identifier, made on its servers from your IP address and browser,
            that changes every day. It does not keep your IP address.
          </li>
          <li>
            <strong>In the desktop app, until you turn them on:</strong> no
            statistics are sent.
          </li>
          <li>
            <strong>After a yes</strong> in a browser, or once they are on in
            the desktop app: PostHog keeps an identifier in a cookie and in your
            browser’s storage, so it can recognise your browser from one visit
            to the next. It goes with your yes, after 180 days at most. PostHog
            receives the pages you open, how long you stay on each and how far
            you scroll, the name of the site you came from and the campaign
            named in the link you followed. It also receives that you started a
            download, and for which system, that you signed up, that you
            connected an agent, and that you sent an answer, by a button or in
            writing. All of it comes with the time, your time zone, your
            browser, your system, the size of your screen and window, and the
            version of the desktop app if you use it. Your browser notes that
            your sign-up was counted, so that it is counted once.
          </li>
          <li>
            <strong>After a no</strong> in a browser, or once they are off again
            in the desktop app: no statistics are sent, and the identifier is
            erased if there was one. A no to the question in a browser stops its
            crash reports too.
          </li>
        </LegalList>
        <p>
          PostHog never receives your asks, your answers, the names of your bots
          and sources, your email address or an identifier of your account. The
          address of a page is sent without the identifier of the ask or the
          source it shows. Nothing records your screen, and we ask PostHog not
          to look up your location from your IP address.
        </p>
        <p>
          Your choice is kept with its date in your browser, or in the desktop
          app, for 180 days. Then a browser asks you again, and the desktop app
          turns statistics off until you turn them on again. Change it any time:
          in Settings for the desktop app, in Settings or here for this browser.
          After a no, no more statistics are sent. What was already sent holds
          no identifier of your account, so we cannot pick it out: it stays
          until its period ends.
        </p>
        <CookieChoice />
      </LegalSection>
      <LegalSection
        id="crashes"
        title="Crash reports of the site and the desktop app"
      >
        <p>
          When something fails in the site’s or the desktop app’s own code, a
          report goes to PostHog. It holds the kind of the error, the lines of
          our code where it happened, the page, the call to our server that
          failed if there was one, the time, your browser, your system and the
          version of the desktop app. The error’s own message stays on your
          computer.
        </p>
        <p>
          A report never holds your asks, your answers, the names of your bots
          and sources, your email address or an identifier of your account. It
          carries a random identifier that lasts until the page or the app is
          closed, is never saved on your computer, and is not the one of usage
          statistics. As with any request, PostHog’s servers see your IP address
          when it is sent. We ask PostHog not to look up your location from it.
        </p>
        <p>
          Reports are on until you turn them off in Settings, or say no to the
          question about cookies. Your choice in Settings is kept in your
          browser, or in the desktop app, until you change it.
        </p>
      </LegalSection>
      <LegalSection id="apps" title="The iPhone and Android apps">
        <p>
          The phone apps send nothing to PostHog until you say yes. They ask two
          questions, one for usage statistics and one for crash reports, and
          work the same whatever you answer.
        </p>
        <LegalList>
          <li>
            <strong>Usage statistics:</strong> that the app was opened, whether
            a notification opened it, and whether your inbox is a list or cards.
            That an answer was sent, and whether it was swiped, tapped or
            written. That an ask was snoozed. Whether you allowed notifications.
            In newer versions of the app, that you connected a bot.
          </li>
          <li>
            <strong>Crash reports:</strong> the kind of an error in the app’s
            code and the lines of that code where it happened. The error’s own
            message stays on your phone.
          </li>
        </LegalList>
        <p>
          Both come with the system (iOS or Android), the version of the app and
          the time. They never hold your asks, your answers, the names of your
          bots and sources, your email address or an identifier of your account.
          The app makes up a random identifier each time it starts and does not
          keep it. As with any request, PostHog’s servers see your IP address
          when the app sends something. We ask PostHog not to look up your
          location from it.
        </p>
        <p>
          Your two answers are kept on your phone for 180 days, then you are
          asked again. Change them any time in the app’s Settings: from then on
          nothing more is sent, and what was waiting is erased. What was already
          sent holds no identifier of your account, so we cannot pick it out: it
          stays until its period ends.
        </p>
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
