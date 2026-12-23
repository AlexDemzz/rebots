import { AGENT_LINE } from "@rebots/api/inbox/agent-rules";
import { TOOLS } from "@rebots/api/inbox/tools";
import { mcpResource } from "@rebots/auth/mcp-grant";
import { createFileRoute, Link } from "@tanstack/react-router";

import { FunkyHeadline } from "@/components/brand/funky-headline";
import { CopyLine } from "@/components/landing/copy-line";
import { LandingShell } from "@/components/landing/landing-shell";
import {
  ContactLink,
  LegalList,
  LegalSection,
} from "@/components/landing/legal-page";
import { CONNECT_LINES } from "@/components/landing/page-lines";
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
] as const;

const ConnectPage = () => {
  const { origin, stars } = Route.useLoaderData();
  const serverUrl = mcpResource(origin);

  return (
    <LandingShell stars={stars}>
      <div className="flex flex-col gap-10 pt-8 pb-(--section-space)">
        <div className="@container">
          <FunkyHeadline as="h1" className="text-8xl" lines={CONNECT_LINES} />
        </div>
        <div className="flex max-w-[65ch] flex-col gap-10 text-base/relaxed">
          <div className="flex flex-col gap-4">
            <p className="text-lg/relaxed">
              Re:bots has an MCP server. Add its address to the place where your
              agents run, and they file their questions, approvals and to-dos in
              your inbox.
            </p>
            <CopyLine value={serverUrl} copyLabel="Copy the MCP server URL" />
          </div>
          <LegalSection title="Add the server">
            <LegalList>
              <li>
                <strong>Claude, on the web and desktop:</strong> open Customize,
                then Connectors. Choose “Add custom connector”, name it Re:bots
                and paste the address.
              </li>
              <li>
                <strong>Poke:</strong> open{" "}
                <a
                  href="https://poke.com/integrations/new"
                  className="underline underline-offset-4"
                >
                  poke.com/integrations/new
                </a>
                , paste the address and leave the API key empty.
              </li>
              <li>
                <strong>Any other MCP client:</strong> add a remote server that
                speaks Streamable HTTP and signs in with OAuth. There is no API
                key.
              </li>
            </LegalList>
            <p>In Claude Code, run this, then sign in from /mcp:</p>
            <CopyLine
              value={`claude mcp add --transport http rebots ${serverUrl}`}
              copyLabel="Copy the Claude Code command"
            />
          </LegalSection>
          <LegalSection title="Sign in and name the platform">
            <p>
              The first time, a page opens where you sign in with a code sent by
              email. A first sign-in creates your account. Then pick the
              platform the agent belongs to, or name a new one, and allow it.
              The agent only ever sees what was filed under that platform.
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
              . Answer it there, and the agent picks your answer up the next
              time it looks.
            </p>
          </LegalSection>
          <LegalSection title="Make it a habit">
            <p>
              Connecting the server does not make an agent use it. This line
              does, once you add it to the agent’s own instructions. The agent
              still asks you in chat, and what you don’t answer there waits in
              your inbox:
            </p>
            <CopyLine value={AGENT_LINE} copyLabel="Copy the instruction" />
          </LegalSection>
          <LegalSection title="What an agent can do">
            <LegalList>
              {TOOL_NOTES.map((tool) => (
                <li key={tool.name}>
                  <code>{tool.name}</code> {tool.does}
                </li>
              ))}
            </LegalList>
          </LegalSection>
          <LegalSection id="help" title="If something goes wrong">
            <LegalList>
              <li>
                <strong>An ask was refused:</strong> it held several questions.
                The error tells the agent to file one item per question.
              </li>
              <li>
                <strong>The agent does not see your answer:</strong> an answer
                can be undone for about eight seconds, and leaves after that.
                Then ask the agent to pick up its answers.
              </li>
              <li>
                <strong>The agent lost access:</strong> remove the server from
                your client, add it again and pick the same platform. Your items
                are still there.
              </li>
              <li>
                <strong>You want to disconnect:</strong> open the platform in
                Re:bots. Disconnect beside an agent cuts it off and keeps what
                it filed. Disconnecting the whole platform erases that too.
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
        </div>
      </div>
    </LandingShell>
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
        "Add the Re:bots MCP server to Claude, Poke, Claude Code or any MCP client, and get every question from your agents in one inbox.",
      image: CONNECT_OG_IMAGE,
    }),
  component: ConnectPage,
});
