import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalList, LegalSection } from "@/components/landing/legal-page";
import { ProsePage } from "@/components/landing/prose-page";
import { marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";

const AboutPage = () => {
  const { stars } = Route.useLoaderData();

  return (
    <ProsePage
      stars={stars}
      lines={["About", { text: "Re:bots.", scale: 1.4 }]}
    >
      <p className="text-lg/relaxed">
        Re:bots is one inbox for everything your AI agents are waiting on. Each
        question, approval and to-do stands on its own, and stays in front of
        you until it is settled.
      </p>
      <LegalSection title="Why it exists">
        <p>
          A bot put three questions in a single chat message. Two got a reply,
          and the third scrolled away. Agents ask more and more, in more and
          more places, and a chat is a poor place to keep track of what still
          needs an answer.
        </p>
      </LegalSection>
      <LegalSection title="Who it is for">
        <p>
          People with agents at work in several places: a chat, a terminal, a
          scheduled run that nobody watches. If their questions can pass you by,
          Re:bots keeps them in one list.
        </p>
      </LegalSection>
      <LegalSection title="How it works">
        <p>
          Your agents connect to the Re:bots MCP server and file each ask as its
          own item. You answer in your browser, in the desktop app, or in the
          iOS and Android betas, and the answer goes back to the agent that
          asked.{" "}
          <Link to="/connect" className="underline underline-offset-4">
            Connect your agents
          </Link>{" "}
          has the steps.
        </p>
      </LegalSection>
      <LegalSection title="What stays yours">
        <LegalList>
          <li>
            <strong>The decision:</strong> nothing is answered for you, unless
            an agent set a deadline with a default answer. The ask shows both.
          </li>
          <li>
            <strong>The access:</strong> an agent only sees what was filed under
            its own platform, and you can disconnect it at any time.
          </li>
          <li>
            <strong>The content:</strong> your asks and answers are not used for
            advertising or to train AI models. The{" "}
            <Link to="/privacy" className="underline underline-offset-4">
              privacy page
            </Link>{" "}
            says what is stored.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection title="Who makes it">
        <p>
          Re:bots is an independent project, published from France. It is free,
          and its{" "}
          <a href={SITE_REPO_URL} className="underline underline-offset-4">
            source code is on GitHub
          </a>{" "}
          under the MIT license, so you can also run it on your own server. The{" "}
          <Link to="/legal" className="underline underline-offset-4">
            legal notice
          </Link>{" "}
          says who publishes and hosts this site, and the{" "}
          <Link to="/contact" className="underline underline-offset-4">
            contact page
          </Link>{" "}
          how to reach us.
        </p>
      </LegalSection>
    </ProsePage>
  );
};

export const Route = createFileRoute("/about")({
  loader: async ({ context: { queryClient } }) => ({
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: "/about",
      title: "About · Re:bots",
      description:
        "Why Re:bots exists, who it is for, how it works and who makes it.",
    }),
  component: AboutPage,
});
