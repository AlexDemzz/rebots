import { TOOLS } from "@rebots/api/inbox/tools";
import { mcpResource } from "@rebots/auth/mcp-grant";
import { installMessage } from "@rebots/client/install";
import { createFileRoute, Link } from "@tanstack/react-router";

import {
  BOTS,
  claudeCodeCommand,
  claudeConnectorUrl,
} from "@/components/connect/bots";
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
    does: "reads the asks this platform filed. It changes nothing.",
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
          link: open it, sign in and choose Allow.
        </p>
        <CopyLine
          kind="message"
          value={installMessage(origin)}
          copyLabel="Copy the message"
        />
        <p>
          A first sign-in creates your account. A bot sees the questions filed
          under the name you give it there, and your answers to them. Bots under
          one name share them.
        </p>
      </div>
      <LegalSection title="Or add it yourself">
        <p>
          Claude, ChatGPT and Claude Code need the steps below. Some apps want
          the address of the Re:bots server in their settings:
        </p>
        <CopyLine value={serverUrl} copyLabel="Copy the address" />
        <LegalList>
          <li>
            <strong>Claude:</strong>{" "}
            <a
              href={claudeConnectorUrl(origin)}
              className="underline underline-offset-4"
            >
              open the form, already filled in
            </a>
            . Press “Add”, then “Connect”.
          </li>
          {BOTS.map(({ id, name, needs, byHand }) =>
            byHand ? (
              <li key={id}>
                <strong>{name}:</strong> {byHand} {needs}
              </li>
            ) : null
          )}
          <li>
            <strong>Any other app:</strong> add a remote MCP server that speaks
            Streamable HTTP and signs in with OAuth. There is no API key.
          </li>
        </LegalList>
        <p>In Claude Code, run this, then sign in from /mcp:</p>
        <CopyLine
          value={claudeCodeCommand(origin)}
          copyLabel="Copy the Claude Code command"
        />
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
        <p>Ask your agent one of these:</p>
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
          . The agent asks you in chat too, so you can answer in either place.
        </p>
      </LegalSection>
      <LegalSection id="answers" title="How your answers get back">
        <LegalList>
          <li>
            <strong>In chat:</strong> the agent acts right away and takes the
            ask out of your inbox.
          </li>
          <li>
            <strong>In your inbox:</strong> there is nothing to set up. The
            agent gets your answer the next time it files or withdraws an ask.
            One that can schedule its own runs also checks once a day while it
            waits for you, and stops when an ask has not changed for 3 days.
          </li>
          <li>
            <strong>At once:</strong> if your platform can start a routine by
            webhook, tell your agent “Set up instant answers for Re:bots”. It
            creates the routine. You paste its URL and its key into Re:bots,
            once for the platform, and it no longer checks every day.
          </li>
        </LegalList>
      </LegalSection>
      <LegalSection id="help" title="If something goes wrong">
        <LegalList>
          <li>
            <strong>An ask was refused:</strong> it held several questions. The
            error tells the agent to file one item per question.
          </li>
          <li>
            <strong>The agent does not see your answer:</strong> an answer can
            be undone for about eight seconds. After that, ask the agent to pick
            up its answers, or{" "}
            <a href="#answers" className="underline underline-offset-4">
              have them sent at once
            </a>
            .
          </li>
          <li>
            <strong>The agent asks in chat, but nothing lands here:</strong>{" "}
            some agents only see the names of their tools and don&apos;t open
            Re:bots on their own. Tell yours to use Re:bots for what it needs
            from you.
          </li>
          <li>
            <strong>The agent lost access:</strong> remove the server from your
            client, add it again and pick the same platform. Your items are
            still there.
          </li>
          <li>
            <strong>You want to disconnect:</strong> open the platform in
            Re:bots. Disconnect beside an agent cuts it off and keeps what it
            filed. Disconnecting the whole platform erases that too.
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
        "Send your bot one message and it connects to Re:bots by itself. Steps for Grok Bot, Claude, Claude Code, ChatGPT, OpenBot, OpenClaw and Hermes Agent.",
      image: CONNECT_OG_IMAGE,
    }),
  component: ConnectPage,
});
