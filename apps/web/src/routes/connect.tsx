import { TOOLS } from "@rebots/api/inbox/tools";
import { mcpResource } from "@rebots/auth/mcp-grant";
import {
  FINISH_MESSAGE,
  READ_ANSWERS_MESSAGE,
  WEBHOOK_MESSAGE,
  installMessage,
} from "@rebots/client/install";
import { createFileRoute, Link } from "@tanstack/react-router";

import { SkillBlock } from "@/components/connect/skill-block";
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
  "From now on, send me your daily recap on Re:bots too.",
  "What is still waiting for me in Re:bots? Then pick up the answers I already gave and act on them.",
] as const;

const TOOL_NOTES = [
  {
    name: TOOLS.fileItems,
    does: "files one ask, or up to 25 at once. Filing the same ask again replaces what it said.",
  },
  {
    name: TOOLS.postUpdate,
    does: "posts an update you asked for and only have to read, such as a daily recap. A new edition takes the place of the last.",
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
    does: "gives the bot the steps to get your answers, by webhook or by checking for them.",
  },
] as const;

const ConnectPage = () => {
  const { origin, stars } = Route.useLoaderData();
  const serverUrl = mcpResource(origin);

  return (
    <ProsePage lines={CONNECT_LINES} stars={stars}>
      <div className="flex flex-col gap-4">
        <p className="text-lg/relaxed">
          Send this message to your bot. Sign in when your bot asks, then choose
          “Allow”.
        </p>
        <CopyLine
          kind="message"
          value={installMessage(origin)}
          copyLabel="Copy the message"
        />
        <p className="text-lg/relaxed">Then send it this one:</p>
        <CopyLine
          kind="message"
          value={FINISH_MESSAGE}
          copyLabel="Copy the last message"
        />
        <p>
          Once its question is in your inbox, everything works. A first sign-in
          creates your account.
        </p>
      </div>
      <LegalSection title="Or add it yourself">
        <p>
          If the message doesn&apos;t work, add this address in your bot&apos;s
          settings:
        </p>
        <CopyLine value={serverUrl} copyLabel="Copy the address" />
        <p id="skill" className="scroll-mt-6">
          Then add this skill. It tells your bot when to use Re:bots:
        </p>
        <SkillBlock variant="outline" />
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
          {/* Older links to the steps for a webhook end here. */}
          <li id="instant-answers" className="scroll-mt-6">
            <strong>In your inbox, with a webhook:</strong> the answer reaches
            the bot at once. While it connects, your bot tells you where its
            webhook URL and key are: paste both in Re:bots.
          </li>
          <li>
            <strong>In your inbox, without one:</strong> the answer waits until
            the bot checks for it, 3 times a day if it can schedule its own
            runs. To have it check now, tell it “{READ_ANSWERS_MESSAGE}”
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
            undone for a few seconds. After that, tell it “
            {READ_ANSWERS_MESSAGE}” To have each one reach it at once, tell it “
            {WEBHOOK_MESSAGE}”
          </li>
          <li>
            <strong>The bot asks in chat, but nothing lands here:</strong> some
            bots don&apos;t open Re:bots on their own. Give yours{" "}
            <a href="#skill" className="underline underline-offset-4">
              the skill
            </a>
            .
          </li>
          <li>
            <strong>The bot lost access:</strong> remove Re:bots from its
            settings, connect it again and pick the same name under “Which bot
            is it?”. Its questions are still there.
          </li>
          <li>
            <strong>You want to disconnect:</strong> open it under “Sources” in
            Re:bots. “Disconnect” beside one bot cuts it off and keeps what it
            filed. “Delete” erases that too.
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
      <LegalSection
        id="developers"
        title="For developers: what an agent can do"
      >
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
        "Send your bot a message, sign in, and its questions arrive in your inbox.",
      image: CONNECT_OG_IMAGE,
    }),
  component: ConnectPage,
});
