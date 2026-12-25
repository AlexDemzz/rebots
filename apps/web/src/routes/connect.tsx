import { TOOLS } from "@rebots/api/inbox/tools";
import { mcpResource } from "@rebots/auth/mcp-grant";
import { installMessage } from "@rebots/client/install";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment } from "react";

import { BOTS } from "@/components/connect/bots";
import { CopyLine } from "@/components/landing/copy-line";
import {
  ContactLink,
  LegalList,
  LegalSection,
} from "@/components/landing/legal-page";
import { CONNECT_LINES } from "@/components/landing/page-lines";
import { ProsePage } from "@/components/landing/prose-page";
import { CONNECT_OG_IMAGE, marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";
import { requestOrigin } from "@/lib/request-origin";

const GUIDES = BOTS.filter(({ guide }) => guide);

const PROMPTS = [
  "Go through my open pull requests and file one approval in Re:bots for each one that is ready to merge.",
  "File a decision in Re:bots: should we renew the design tool? Add the price as a number, and make “No” the default on Friday.",
  "What is still waiting for me in Re:bots? Then pick up the answers I already gave and act on them.",
] as const;

const TOOL_NOTES = [
  {
    name: TOOLS.fileItems,
    does: "files one ask, or up to 25 at once. Filing the same ask again replaces what it said.",
  },
  {
    name: TOOLS.listItems,
    does: "reads the asks filed under the bot's name. It changes nothing.",
  },
  {
    name: TOOLS.listAnswers,
    does: "reads your answers and marks them as picked up.",
  },
  {
    name: TOOLS.resolveItem,
    does: "moves an ask to Done once the agent has acted on your answer from the inbox.",
  },
  {
    name: TOOLS.withdrawItem,
    does: "takes back an ask you answered in chat, or one that no longer matters.",
  },
  {
    name: TOOLS.instantAnswers,
    does: "tells the agent how to get each answer at once, by webhook. It changes nothing.",
  },
] as const;

const ConnectPage = () => {
  const { origin, stars } = Route.useLoaderData();
  const serverUrl = mcpResource(origin);

  return (
    <ProsePage lines={CONNECT_LINES} stars={stars}>
      <div className="flex flex-col gap-4">
        <p className="text-lg/relaxed">
          Send this message to your bot. It connects itself, then gives you a
          link: open it, sign in and choose “Allow”.
        </p>
        <CopyLine
          kind="message"
          value={installMessage(origin)}
          copyLabel="Copy the message"
        />
        <p>
          A first sign-in creates your account. Bots under one name share their
          questions and your answers.
        </p>
      </div>
      <LegalSection id="address" title="Or add it yourself">
        <p>
          If the message doesn&apos;t work, add this address in your bot&apos;s
          settings:
        </p>
        <CopyLine value={serverUrl} copyLabel="Copy the address" />
        <p>
          It is a remote MCP server (Streamable HTTP) with OAuth sign-in and no
          API key. These guides show where to add it:{" "}
          {GUIDES.map(({ id, name, guide }, index) => (
            <Fragment key={id}>
              {index > 0 ? ", " : null}
              <a
                href={guide}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                {name}
              </a>
            </Fragment>
          ))}
          .
        </p>
        <p>
          Re:bots is also{" "}
          <a
            href="https://glama.ai/mcp/connectors/app.rebots/rebots"
            className="underline underline-offset-4"
          >
            listed on Glama
          </a>
          , a directory of MCP servers.
        </p>
      </LegalSection>
      <LegalSection title="Try it">
        <p>Ask your bot one of these:</p>
        <LegalList>
          {PROMPTS.map((prompt) => (
            <li key={prompt}>{prompt}</li>
          ))}
        </LegalList>
        <p>
          Each ask lands in{" "}
          <Link
            to="/inbox"
            search={{ view: "needs" }}
            className="underline underline-offset-4"
          >
            your inbox
          </Link>
          . The bot asks you in chat too, so you can answer in either place.
        </p>
      </LegalSection>
      <LegalSection id="answers" title="How your answers get back">
        <LegalList>
          <li>
            <strong>In chat:</strong> the bot acts right away and takes the ask
            out of your inbox.
          </li>
          <li>
            <strong>In your inbox:</strong> the bot picks your answer up by
            itself, the next time it uses Re:bots. One that can schedule its own
            runs also checks once a day for the first few days.
          </li>
          <li>
            <strong>At once:</strong> if your bot can start a routine by
            webhook, tell it “Set up instant answers for Re:bots”. You then
            paste the routine&apos;s URL and key into Re:bots once.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection id="help" title="If something goes wrong">
        <LegalList>
          <li>
            <strong>An ask was refused:</strong> it held several questions. The
            error tells the bot to file one item per question.
          </li>
          <li>
            <strong>The bot does not see your answer:</strong> an answer can be
            undone for a few seconds. After that, ask the bot to pick up its
            answers, or{" "}
            <a href="#answers" className="underline underline-offset-4">
              have them sent at once
            </a>
            .
          </li>
          <li>
            <strong>The bot asks in chat, but nothing lands here:</strong> some
            bots only see the names of their tools and don&apos;t open Re:bots
            on their own. Tell yours to use Re:bots for what it needs from you.
          </li>
          <li>
            <strong>The bot lost access:</strong> remove Re:bots from its
            settings, connect it again and pick the same name under “Which bot
            is it?”. Its questions are still there.
          </li>
          <li>
            <strong>You want to disconnect:</strong> open it under “Sources” in
            Re:bots. “Disconnect” beside one agent cuts it off and keeps what it
            filed. Disconnecting the whole source erases that too.
          </li>
        </LegalList>
        <p>
          For anything else, or to report a security problem, write to{" "}
          <ContactLink />. The{" "}
          <Link to="/privacy" className="underline underline-offset-4">
            privacy page
          </Link>{" "}
          says what is stored.
        </p>
      </LegalSection>
      <LegalSection title="For developers: what an agent can do">
        <LegalList>
          {TOOL_NOTES.map((tool) => (
            <li key={tool.name}>
              <code>{tool.name}</code> {tool.does}
            </li>
          ))}
        </LegalList>
      </LegalSection>
    </ProsePage>
  );
};

export const Route = createFileRoute("/connect")({
  loader: async ({ context: { queryClient } }) => ({
    origin: requestOrigin(),
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: "/connect",
      title: "Connect your agents · Re:bots",
      description:
        "Send your bot one message and it connects to Re:bots by itself.",
      image: CONNECT_OG_IMAGE,
    }),
  component: ConnectPage,
});
