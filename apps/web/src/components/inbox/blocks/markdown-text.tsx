import { BULLET, readMarkdown } from "@rebots/client/markdown";
import type { MarkdownLine, Span } from "@rebots/client/markdown";
import { cn } from "@rebots/ui/lib/utils";
import type { ReactNode } from "react";

/** A list in a list starts further in. */
const INDENT = ["", "", "ps-5", "ps-10"];

const Run = ({ span }: { span: Span }) => {
  let run: ReactNode = span.text;
  if (span.isCode) {
    run = (
      <code className="bg-muted rounded box-decoration-clone px-1 py-0.5 text-xs">
        {run}
      </code>
    );
  }
  if (span.isItalic) {
    run = <em>{run}</em>;
  }
  if (span.isBold) {
    run = <strong>{run}</strong>;
  }
  return span.href ? (
    <a
      href={span.href}
      className="underline underline-offset-2"
      target="_blank"
      rel="noreferrer"
    >
      {run}
    </a>
  ) : (
    run
  );
};

const Line = ({ line }: { line: MarkdownLine }) => (
  <p className="wrap-break-word whitespace-pre-wrap">
    {line.spans.map((span, index) => (
      <Run key={index} span={span} />
    ))}
  </p>
);

/** The items of each list, and the lines between them. An item can hold several lines. */
const groupLists = (lines: MarkdownLine[]) => {
  const groups: (MarkdownLine | MarkdownLine[][])[] = [];
  for (const line of lines) {
    const list = groups.at(-1);
    if (line.depth === 0) {
      groups.push(line);
    } else if (Array.isArray(list)) {
      const item = list.at(-1);
      // After a list in a list, a line can be back in the outer item.
      if (item && !line.marker && item[0]?.depth === line.depth) {
        item.push(line);
      } else {
        list.push([line]);
      }
    } else {
      groups.push([[line]]);
    }
  }
  return groups;
};

const Item = ({ lines }: { lines: MarkdownLine[] }) => {
  const [{ depth, marker } = { depth: 1, marker: undefined }] = lines;
  return (
    <li className={cn("flex", INDENT[Math.min(depth, INDENT.length - 1)])}>
      <span
        aria-hidden={marker === BULLET}
        className="text-muted-foreground min-w-5 flex-none pe-1.5 tabular-nums"
      >
        {marker}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {lines.map((line, index) => (
          <Line key={index} line={line} />
        ))}
      </div>
    </li>
  );
};

/** What a bot wrote, in the part of Markdown that docs/contract.md allows. */
export const MarkdownText = ({ text }: { text: string }) => (
  <div className="text-foreground/90 flex flex-col gap-2 text-sm/relaxed">
    {groupLists(readMarkdown(text)).map((group, position) =>
      // Lines have no identity of their own and never reorder.
      Array.isArray(group) ? (
        // Never drawn on a flex item, but without `list-disc` Safari no longer calls it a list.
        <ul key={position} className="flex list-disc flex-col gap-1">
          {group.map((lines, index) => (
            <Item key={index} lines={lines} />
          ))}
        </ul>
      ) : (
        <Line key={position} line={group} />
      )
    )}
  </div>
);
