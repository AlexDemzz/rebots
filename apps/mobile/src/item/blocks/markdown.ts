import type { PhrasingContent, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";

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

const SAFE_URL = /^(?:https?:|mailto:)/iu;

type Style = Omit<Span, "text">;

const spansOf = (nodes: PhrasingContent[], style: Style = {}): Span[] =>
  nodes.flatMap((node): Span[] => {
    switch (node.type) {
      case "text": {
        return [{ ...style, text: node.value.replaceAll(/\s*\n\s*/gu, " ") }];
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
      case "linkReference": {
        return spansOf(node.children, style);
      }
      // Images and HTML.
      default: {
        return [];
      }
    }
  });

const linesOf = (nodes: RootContent[], depth: number): MarkdownLine[] =>
  nodes.flatMap((node): MarkdownLine[] => {
    switch (node.type) {
      // A heading keeps its words and loses its size.
      case "heading":
      case "paragraph": {
        const spans = spansOf(node.children);
        return spans.some(({ text }) => text.trim()) ? [{ spans, depth }] : [];
      }
      case "code": {
        return [{ spans: [{ text: node.value, isCode: true }], depth }];
      }
      case "blockquote": {
        return linesOf(node.children, depth);
      }
      case "list": {
        const start = node.start ?? 1;
        return node.children.flatMap((item, index) => {
          const marker = node.ordered ? `${start + index}.` : "•";
          const [first, ...rest] = linesOf(item.children, depth + 1);
          return first
            ? [{ ...first, marker: first.marker ?? marker }, ...rest]
            : [];
        });
      }
      default: {
        return [];
      }
    }
  });

/** The part of Markdown that docs/contract.md allows, read by the parser the web uses. */
export const readMarkdown = (text: string): MarkdownLine[] =>
  linesOf(fromMarkdown(text).children, 0);
