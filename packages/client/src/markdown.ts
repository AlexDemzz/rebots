import type { List, PhrasingContent, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";

export const BULLET = "•";

/** A run of text in one style. */
export interface Span {
  text: string;
  isBold?: boolean;
  isItalic?: boolean;
  isCode?: boolean;
  href?: string;
}

export interface MarkdownLine {
  spans: Span[];
  /** How many lists it is in. */
  depth: number;
  /** What stands before the first line of a list item. */
  marker?: string;
}

/** A bot's link opens nothing but a page or an address. */
const SAFE_URL = /^(?:https?:|mailto:)/iu;

/**
 * Bots also send plain text, where `<Button>`, `[1]: …`, `>50%` or a line of dashes is content.
 * Read as Markdown, it would vanish or change what the text says.
 */
const KEEP_AS_WRITTEN = {
  disable: {
    null: [
      "blockQuote",
      "codeIndented",
      "definition",
      "htmlFlow",
      "htmlText",
      "setextUnderline",
    ],
  },
};

type Style = Omit<Span, "text">;

const spansOf = (nodes: PhrasingContent[], style: Style = {}): Span[] =>
  nodes.flatMap((node): Span[] => {
    switch (node.type) {
      case "text": {
        return [{ ...style, text: node.value.replaceAll(/\s*\n\s*/gu, "\n") }];
      }
      case "break": {
        return [{ ...style, text: "\n" }];
      }
      case "inlineCode": {
        return [{ ...style, isCode: true, text: node.value }];
      }
      case "strong": {
        return spansOf(node.children, { ...style, isBold: true });
      }
      case "emphasis": {
        return spansOf(node.children, { ...style, isItalic: true });
      }
      case "link": {
        return spansOf(
          node.children,
          SAFE_URL.test(node.url) ? { ...style, href: node.url } : style
        );
      }
      // Never loaded: the owner opens it if they want to.
      case "image": {
        const href = SAFE_URL.test(node.url) ? node.url : undefined;
        const alt = node.alt || (href && "Image");
        // Inside a link, it leads where the link does.
        return alt ? [{ ...(href && { href }), ...style, text: alt }] : [];
      }
      default: {
        return [];
      }
    }
  });

const FENCE = /^\s*(?:```|~~~)/u;
const LIST_LINE = /^\s*(?:[-+*]|\d+[.)])\s/u;
/** Under a sentence, a line such as "2026. A good year" is no list. */
const FIRST_LIST_LINE = /^\s*(?:[-+*]|1[.)])\s/u;

/**
 * Markdown takes the line under a list for the end of its last item. To a bot it is the next
 * sentence, so an empty line goes between them, and before the items that follow it.
 */
const separateLists = (text: string) => {
  let isCode = false;
  let isList = false;
  let hasList = false;
  let hasSigns = false;
  let previous = "";
  const lines = text.split("\n").map((line) => {
    const above = previous;
    previous = line;
    if (FENCE.test(line)) {
      isCode = !isCode;
      return line;
    }
    if (isCode || !line.trim()) {
      return line;
    }
    const wasList = isList;
    const isItem =
      above.trim() && !hasList
        ? FIRST_LIST_LINE.test(line)
        : LIST_LINE.test(line);
    // An indented line belongs to the item above it.
    isList = isItem || (wasList && /^\s/u.test(line));
    hasList ||= isItem;
    hasSigns ||= isItem && line.trimStart().startsWith("+");
    return hasList && isList !== wasList ? `\n${line}` : line;
  });
  return { source: lines.join("\n"), hasSigns };
};

const WRITTEN_NUMBER = /\d+/uy;

/** The part of Markdown that docs/contract.md allows, as both apps draw it. */
export const readMarkdown = (text: string): MarkdownLine[] => {
  const { source, hasSigns } = separateLists(text);

  const markersOf = (list: List) => {
    let written: number | undefined;
    let shown = 0;
    return list.children.map((item) => {
      const start = item.position?.start.offset ?? 0;
      if (!list.ordered) {
        // Next to a `+`, a `-` is a minus: a bullet in its place would hide a fall.
        const sign = source.charAt(start);
        return hasSigns && sign !== "*" ? sign : BULLET;
      }
      WRITTEN_NUMBER.lastIndex = start;
      const number = Number(WRITTEN_NUMBER.exec(source)?.[0]);
      // Kept as written, since an answer may name one. Only "1. 1. 1." counts up.
      shown = number === written ? shown + 1 : number;
      written = number;
      return `${shown}.`;
    });
  };

  const linesOf = (nodes: RootContent[], depth: number): MarkdownLine[] =>
    nodes.flatMap((node): MarkdownLine[] => {
      switch (node.type) {
        // A heading keeps its words and loses its size.
        case "heading":
        case "paragraph": {
          const spans = spansOf(node.children);
          return spans.some((span) => span.text.trim())
            ? [{ spans, depth }]
            : [];
        }
        case "code": {
          return node.value
            ? [{ spans: [{ text: node.value, isCode: true }], depth }]
            : [];
        }
        case "list": {
          const markers = markersOf(node);
          return node.children.flatMap((item, index) => {
            const [first, ...rest] = linesOf(item.children, depth + 1);
            return first
              ? [{ ...first, marker: first.marker ?? markers[index] }, ...rest]
              : [];
          });
        }
        default: {
          return [];
        }
      }
    });

  return linesOf(
    fromMarkdown(source, { extensions: [KEEP_AS_WRITTEN] }).children,
    0
  );
};
