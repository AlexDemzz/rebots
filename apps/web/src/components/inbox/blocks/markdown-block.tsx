import type { MarkdownBlock as MarkdownBlockData } from "@openloops/db/inbox-types";
import Markdown from "react-markdown";
import type { Components } from "react-markdown";

const ALLOWED_ELEMENTS = [
  "p",
  "br",
  "strong",
  "em",
  "code",
  "ul",
  "ol",
  "li",
  "a",
];

const SAFE_URL = /^(?:https?:|mailto:)/iu;

const components: Components = {
  a: ({ node: _node, children, href, ...props }) =>
    href ? (
      <a
        {...props}
        href={href}
        className="underline underline-offset-2"
        target="_blank"
        rel="noreferrer"
      >
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  code: ({ node: _node, ...props }) => (
    <code {...props} className="bg-muted rounded px-1 py-0.5 text-xs" />
  ),
  ul: ({ node: _node, ...props }) => (
    <ul {...props} className="flex list-disc flex-col gap-1 ps-5" />
  ),
  ol: ({ node: _node, ...props }) => (
    <ol {...props} className="flex list-decimal flex-col gap-1 ps-5" />
  ),
};

export const MarkdownBlock = ({ block }: { block: MarkdownBlockData }) => (
  <div className="text-foreground/90 flex flex-col gap-2 text-sm/relaxed">
    <Markdown
      allowedElements={ALLOWED_ELEMENTS}
      unwrapDisallowed
      skipHtml
      components={components}
      urlTransform={(url) => (SAFE_URL.test(url) ? url : "")}
    >
      {block.text}
    </Markdown>
  </div>
);
