---
name: "Re:bots"
description: "One inbox for everything your bots are waiting on: a flat, quiet app and a loud, printed marketing site."
colors:
  ink: "oklch(0 0 none)"
  paper: "oklch(0.975 0.012 95)"
  brand: "oklch(0.9 0.185 98)"
  brand-muted-foreground: "oklch(0.4 0 none)"
  waiting: "oklch(0.72 0.19 50)"
  waiting-text: "oklch(0.52 0.138 50)"
  riso-blue: "oklch(0.416 0.227 266)"
  card: "oklch(1 0 none)"
  muted: "oklch(0.925 0.014 95)"
  muted-foreground: "oklch(0.45 0 none)"
  border: "oklch(0 0 none / 12%)"
  hairline: "oklch(0 0 none / 5%)"
  sidebar: "oklch(0.95 0.013 95)"
  destructive: "oklch(0.52 0.2 25)"
  success: "oklch(0.5 0.13 155)"
  warning: "oklch(0.5 0.11 90)"
  background-dark: "oklch(0.17 0 none)"
  card-dark: "oklch(0.215 0 none)"
  muted-dark: "oklch(0.3 0 none)"
  accent-dark: "oklch(0.27 0 none)"
  muted-foreground-dark: "oklch(0.76 0 none)"
  border-dark: "oklch(1 0 none / 14%)"
  hairline-dark: "oklch(1 0 none / 4%)"
  sidebar-dark: "oklch(0.15 0 none)"
  waiting-text-dark: "oklch(0.8 0.133 55)"
  destructive-dark: "oklch(0.72 0.16 25)"
  success-dark: "oklch(0.72 0.15 155)"
  warning-dark: "oklch(0.85 0.15 95)"
typography:
  display:
    fontFamily: "Londrina Solid, Impact, sans-serif"
    fontSize: "6rem"
    fontWeight: 900
    lineHeight: 0.92
  headline:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  lead:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  prose:
    fontFamily: "Geist Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  page-title:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.33
  section-title:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
  pane-title:
    fontFamily: "system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  title:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.25
  body:
    fontFamily: "system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
  control:
    fontFamily: "system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  label:
    fontFamily: "system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
rounded:
  sm: "0.1875rem"
  md: "0.25rem"
  lg: "0.3125rem"
  xl: "0.375rem"
  2xl: "0.5rem"
  3xl: "0.625rem"
  4xl: "0.75rem"
  window: "1.375rem"
  palette: "1.25rem"
  full: "9999px"
spacing:
  page-gutter: "clamp(1rem, 0.5rem + 2.5vw, 2rem)"
  section-space: "clamp(3.5rem, 2rem + 5vw, 6rem)"
  card: "1.25rem"
  card-sm: "1rem"
---

# Design System: Re:bots

The CSS is the source of truth: tokens and shared utilities live in `packages/ui/src/styles/globals.css`, and the frontmatter above is a copy. This file holds what the code can't tell you: which rule applies where, and why.

## Overview

**Creative North Star: "The Ticket Counter"**

Every ask is a ticket: one question on its own slip, handed over a counter and stamped. An update, such as a daily recap, lies in the same pile, under the asks, and only has to be read. The whole product shares that idea, the paper and the inks, in two registers. **Pick the register before you design anything.** Both use the same shadcn components from `packages/ui`; the register decides the variant:

- **App** (everything behind sign-in, plus sign-in and consent): the counter. Flat and quiet, because people answer from the keyboard dozens of times a day. Follows the system's light or dark scheme.
- **Marketing** (landing, download, legal pages): the poster. Printed and loud. Always on light paper, which a route gets with `staticData: { scheme: "light" }`.

|  | App | Marketing |
| --- | --- | --- |
| Headlines | the system's font | Londrina Solid, through `FunkyHeadline` |
| Lines | 1px `hairline` between blocks, `border` around fields and tables | 2px `ink` on controls and frames, slightly heavier on drawn objects |
| Depth | flat panes, a 2px ledge under buttons, soft shadow on what floats | hard offset shadow |
| Controls | `Button` and `Card`, standard variants | the same components, `brand` variants |
| Illustrations | none, except on split screens | riso cutouts |
| Motion | instant or about 100ms | drawings loop in stop motion, controls take 100 to 150ms |

Three pieces cross over. The cookie toast is drawn in the marketing register and can appear over the app in a browser. Its question takes two or three lines at most: no title, no icon, one or two sentences and two 32px buttons, 8px apart, all on one left edge; every detail goes on `/privacy#cookies`. The desktop app never asks: usage statistics are off there, with a switch in the settings, next to the one for crash reports, which are on. The pages outside the inbox (sign-in, consent, not found) are a `SplitScreen`: the content on the left follows the app column, and the right half is one full-bleed riso picture, the same in light and dark and hidden on a phone. Each page has its own picture, except the page that signs the desktop app in, which continues sign-in and keeps its picture. In the narrow column everything starts on the left edge and fills it: one button takes the whole width, two share it in halves, with the way out on the left. No row of links under them: an action that belongs to a value, such as changing the email, is a `link` in the sentence that shows it. The landing's sample inbox is real app UI inside a marketing frame, so its contents follow the app column.

## Colors

Three printing inks (black, yellow, orange) on warm paper. Use the semantic tokens (`bg-card`, `text-muted-foreground`) so dark mode follows; the hex values are for work outside CSS.

### Primary

- **Sunflower Yellow** (`brand`, #ffde09): the brand. Marketing calls to action and hover fills, the download band, the primary button and the suggested answer in the app.
- **Ink** (`ink`, #000000): text, logo, marketing outlines, the edge of the primary button in the light app.

### Secondary

- **Waiting Orange** (`waiting`, #fe7802): unread markers, drawn with `waiting-marker`, which adds the ink ring. For orange words, use `waiting-text`, the shade that passes AA.

### Tertiary

- **Riso Cobalt** (`riso-blue`, #152fc4): the blue of the illustrations, for marks drawn beside them, such as the "Yes" stamp. Links and controls stay ink.

### Neutral

- **Paper** (`paper`, #f9f7ee): the light background, and the text color in dark.
- **Status:** `destructive` for reject, failed and overdue; `success` for enabled and good numbers; `warning` for retrying and a deadline that is close. `warning` is a dark yellow so it can't be read as the waiting orange.

### Named Rules

**The One Surface Rule.** In the app, a page of cards is paper (`background`), and all that lies on it is `card` with `rounded-4xl`: a list, a field, a text to copy, a tile to pick. The same holds in a dialog and in the phone app. They differ by what they hold and never by their background. Only a field has a line around it, `border`; a tile has a `hairline`, and an ink one once picked. `muted` is for a selected row and for code inside a sentence.

**The Orange Means You Rule.** Orange says "this waits on your answer", so it disappears when the inbox is empty. A count is a plain gray number. Orange is otherwise only a printing ink: in the illustrations, and on the misregistered edge of drawn tickets.

**The Page Follows Its List Rule.** On a phone, in the app and on the web, the background follows Apple's lists. A page of cards is `background`. A page without cards, such as the inbox as a list and an open item, is `page`: white in light, and in dark the same base as every other page, never the lighter tone of a card. So two tabs may differ in light, and never in dark. Its rows have no card around them: an inset `border` line parts them, from the text of the row to its end, with none after the last.

**The Yellow Is a Surface Rule.** Yellow on paper has a 1.25:1 contrast, so on light it is a fill with ink on top. Yellow text sits only on ink or on the dark background.

**The On-Brand Rule.** A yellow surface that holds text gets the `on-brand` utility, which darkens the tones that fail AA on yellow.

## Typography

**Display font:** Londrina Solid Black. **Other text of the public pages:** Geist Variable. **The app:** the system's own font.

In the app, the system's font stays out of the way of the question being asked: it is the one people already read everywhere else on their device. Londrina looks cut out by hand and is for display headlines, plus the big tilted step numbers (`font-funky`).

### Hierarchy

Marketing:

- **Display:** `text-8xl` for section headlines and legal openers, `text-9xl` for download pages and the closing yellow band; the hero has its own size. That is the size of a line at `scale: 1`, and each line multiplies it (0.62 to 2 today). `FunkyHeadline` then shrinks the block until its widest line fits the nearest `@container`, so wrap it in one.
- **Headline:** step and card titles in Geist. 1.25rem for smaller blocks.
- **Lead:** opening paragraphs, 40 to 48ch wide. Above a button, write that width in `em` (46ch of Geist is 30.5em): `ch` follows the font that is loaded, so the text wraps again when Geist arrives and moves the button.
- **Prose:** other paragraphs, and legal text up to 65ch.
- **Caption:** 0.875rem in `muted-foreground`, for a short note beside a title or a list. All other marketing text is ink.

App:

- **Page title:** the h1 of a `Heading`, 1.5rem at weight 500: the largest text of its page.
- **Section title:** the h2 of a `Heading`, 1rem.
- **Pane title:** the name of the list in the inbox, 0.875rem in the pane's bar (`PaneTitle`).
- **Title:** the question at the top of an open item.
- **Body:** the ask itself, descriptions.
- **Control:** buttons and unread row titles. A read row drops to weight 400.
- **Label:** source, age, deadline, table cells, and the bot in a row. In an open item the bot is a Control.

### Named Rules

**The Two Fonts Rule.** Geist and Londrina Solid are the only typefaces we ship, and only for the public pages, the ones with `scheme: "light"`. The app never loads a font: the inbox in a browser, the pages around it such as sign-in, the desktop app and the phones all take the system's (San Francisco on Apple's systems, Segoe UI on Windows). Its widths change with the system, so no app layout may count on where a line breaks. `--font-sans` holds the right one, so never name a font in a component. The system monospace is for literal machine values: a URL to copy, code, an event type.

**The Flush Left Rule.** Every line of a display headline hangs from the left edge at its natural width. Set each line's `scale` so the right edge is clearly ragged: two lines that end almost together look like a failed alignment.

**The Steady Numbers Rule.** Counts, ages, countdowns and table figures use `tabular-nums`.

## Layout

**App.** The page itself never scrolls. One sheet (`card`) with rounded corners and no outline lies 8px inside the window, on the sidebar's tone (`sidebar`). It holds the list and the item, with a `hairline` between them. On the pages of settings and sources, which hold cards, the sheet is paper instead: a `PageBar` turns it. On a phone the page fills the window and follows the Page Follows Its List rule. Each pane scrolls alone, in a `PaneScroller`, which fades the edge where there is more. Panes collapse one at a time as the window narrows: first list and item become one pane with a back button, then the sidebar becomes a menu and the sheet fills the window. An item fills its pane, from its bar to its answers. Only the pages of settings and sources keep a centred column (`max-w-2xl`).

Every page has the same 3rem top bar: the list's title and the item's bar in the inbox, a `PageBar` elsewhere.

**A page outside the inbox is a `Page`**, whatever it shows, except while it loads or is not found, when its content is in the middle under a `PageBar`: its bar, then one column that opens with a `Heading`. The bar only leads elsewhere, such as "Back" on the page of one thing, and is empty on the others. The `Heading` says what the page is, always in this order: the thing's logo if it has one (`HeadingMedia`), its name as the h1, one short sentence or the facts under it (`HeadingDescription`), and its one action (`HeadingActions`). The action has a column of its own at the end, centred on the name and the sentence together and not on the name's line: the sentence would then run close under the button. Where the column is narrow, as on a phone, the action goes under the sentence. A section opens with the same `Heading` and an h2.

The inbox is the page, and it has one name: "Inbox", or the source's while one is picked. The other views (Snoozed, Waiting on bots, Done) are where its items go, so they are entries of the sidebar and never tabs beside it. The bots come after them, under the heading "Bots", and each opens its part of the inbox. A group after the first one always has a heading: a gap alone looks like a missing row. The heading is plain text, and its + connects a bot. The last row of the group, "All bots", leads to the page that manages them. With no bot yet, "Connect a bot" is the only row. Only the bots scroll. The counts are of asks only. "Done" has none: its total only grows. An empty view says the same on the web and on the phone (`packages/client/src/views.ts` has the words).

**A place with nothing in it is an `Empty`**, always in this order and centred: a 40px tile with the icon of the place, or the bot's logo, a title, one sentence, then the one thing to do or the rows that lead elsewhere. Its gaps are measured on the letters, which `trim-text` makes the edges of a text: 20px from the tile to the title, 16px from the title to the sentence, 24px to what follows. Under the large title of a public page (`size="lg"`) the first two are 24px and 20px. Nothing in it is animated, and the logo is not an illustration. Something that is not found has no tile, and without a bot the tile is a plug. An inbox view without items has no list, and no item beside it unless one is open: one pane, with the `Empty` in the middle of the sheet. The empty inbox leads to what is snoozed and what waits on bots, the rows of one card; the inbox of one bot does not, since those count every bot. The page of the bots keeps its `Heading`, without its action, which is in the `Empty`.

**Shared edges.** What stands above a column starts and ends on it, measured on the glyphs and not on the buttons around them: the wordmark on the logos of the sidebar, its last button on the counts, the item's bar on the question. Icons beside source logos go in a `NavIcon`, which has a logo's width. In the sidebar, the current row is 8px from both edges, as the sheet is from the window's; icons start at 16px, labels at 42px, and what ends a line, a count or an icon, is centred 22px from the right: a count that ends on an icon's edge looks off beside it. The first row starts level with the first row of the list.

The sidebar ends with one line, as far from the bottom as the top bar is from the top: the avatar, as wide as a logo, the name and a chevron. It opens the account's menu, which holds the settings. It shows a name and never the address, which is in the menu; without a name, `personName` reads one from the address. In the desktop app, "Restart to update" stands above that line once a new version is downloaded, and at no other time.

The macOS app has no title bar: the top bars drag the window, and its buttons stand on their line. Every top bar is 3rem high and starts 8px from the window's edge, so its centre is at 32px; `TITLE_BAR_HEIGHT` and `WINDOW_BUTTONS` in `apps/desktop/src/main.ts` put the buttons there, 16px from the left: on the edge of the sidebar's logos when it is open, and of the list's rows when it is hidden. Change one with the other. Whatever bar starts at the top left takes the `window-bar` utility, which clears those buttons. In the sidebar that is the wordmark, in its `BarWordmark` form: no taller than the icons on the line, with the foot of its letters on the line where their drawings end. Centred by its box it looks low, because only the b and the t rise.

The sidebar and the list are resized by dragging their edge, and ⌘B or Ctrl+B hides the sidebar. Its button then moves to the start of the page's own bar, through `ShowSidebar`.

**Marketing.** Wrap every page in `LandingShell` (`apps/web/src/components/landing/landing-shell.tsx`): it brings the header, the footer and `page-grid`, a centered 62rem column. Sections are its direct children, and `col-[full]` runs one edge to edge.

- **Rhythm:** a section opens with `pt-(--section-space)`. Only the last one before a full-width band or the end of the page also gets bottom padding, otherwise the gaps double.
- **Two columns:** text on the left, drawing on the right. Only consecutive rows inside one section, such as the steps of "How it works", alternate sides. Stacked, the text comes first.
- **One drawing, one block:** in a section with a single drawing, the headline sits in the text column with its paragraph, and the drawing is centered on both and about as tall. A full-width headline above leaves a short paragraph alone beside the drawing.
- Check phone width first.

A component that appears in both registers, such as the inbox preview, responds to its container instead of the viewport.

## Elevation & Depth

**App.** Panes, rows and the sidebar are flat. Their tones tell them apart, and a `hairline` is barely there where two blocks share a tone. Only what floats (menus, dialogs, toasts) gets a soft shadow.

A list of things, such as sources or connected bots, is one card, as in the phone app: an `ItemGroup` with the variant `card`, whose rows each end with an `ItemInsetSeparator`. The line starts on the row's text and runs to the end of the card, and the last row has none. A row that leads to a page ends with a chevron. A thing alone is an `Item` with the variant `card`. On the sheet of the inbox, which already has a card's tone, the group is `muted`. Never rule a list above and below.

Buttons are the exception: `shadow-raised` is the calm version of the marketing shadow, a 2px ledge straight down in the color of the button's 1px edge (`--edge`). The button rises a pixel on hover, and lies flat on the page when pressed, open or disabled.

**Marketing.** `shadow-hard` is a second printing of ink, offset 4px with no blur. It goes on what the visitor can act on: the `brand` button and its menu, the inbox preview, the cookie toast. The footer ticket and the balloon use `drop-shadow-hard`, which follows their cut edge. A `torn` card already prints its own yellow and orange edge, which takes the place of a shadow. That button lifts off its shadow on hover (`shadow-hard-lifted`) and lands on it when pressed (`shadow-hard-pressed`).

### Named Rules

**The No Shadow Under Ink Rule.** An ink shadow vanishes under an ink fill, so ink pills go without one.

## Shapes

**The radius scale is custom.** `rounded-2xl` is 8px here, half of Tailwind's default, so read the scale above before you pick a class.

- **App:** key caps `lg`, menu items `xl`, controls, menus, rows and nav items `2xl`, toolbars `3xl`, notices a pill, the sheet, cards, fields, text to copy and dialogs `4xl`. A card of rows (`ItemGroup`, and an `Item` that is a card) takes `squircle-4xl` instead: the continuous corners of iOS, as round to the eye as `rounded-4xl`, which is what a browser without `corner-shape` shows. The command palette (`CommandDialog`) is the one dialog that hugs what it holds: its field and its rows are `4xl`, and its own corners are `palette`, that radius plus the 8px gap, so the curves are concentric. A tile, for a logo or an icon, grows its corners with its size, about a fifth of it: `md` at 18px, `xl` at 28px, `2xl` at 36 and 40px, `4xl` at 56px.
- **Marketing:** controls and their hover fills are pills (`full`). The cookie toast and the footer ticket use `xl`; the inbox preview uses `window`, the sheet's radius plus the gap and the frame around it, so the two curves are concentric; download cards and menus use `3xl`.
- **Tickets:** paper with notches bitten out of its edges, made with the `Card` variants `torn` (printed out of register) and `ticket` (with a perforated stub).

## Components

Start from a shadcn component in `packages/ui`. When no variant fits, add one to that component, so the next screen can use it. Drawings are the exception: illustrations, the speech balloon, the stamp.

### Buttons (marketing)

`Button` variants, all pills with a 2px ink focus outline:

- **`brand`:** yellow with a hard shadow. The main action on paper.
- **`ink`:** ink with yellow text. The main action on yellow.
- **`brand-outline`:** white, yellow on hover. The quieter action, or two answers of equal weight. It has dark colors, because the cookie toast shows over the app in a browser.
- **`brand-ghost`:** bare text, for header and footer links.
- **`brand-link`:** semibold, underlined, ending with an arrow, for a link that stands alone in a page. On hover the underline thickens; a fill would stick out of the column. A link inside a sentence is a plain underline.
- **`brand-caption`:** small and gray, underlined on hover with no fill, for a note under the main action that is also a link, such as "Free and open source".
- **`brand-segment`:** one part of a `ButtonGroup` with the variant `brand` or `ink`, which draws a single pill around its parts.

Use size `2xl` in a page, and `xl` (44px, the smallest touch target) in a header or a card. The cookie toast has `default`: 32px high to the eye, 44px to a finger. For a link, pass it through `render`.

**The download is the main action of every marketing page.** `GetStartedActions` (`apps/web/src/components/landing/get-started-actions.tsx`) puts "Free and open source" under it, a small link to the GitHub repo. The link to the browser inbox is on `/download`. The download is a split button: "Download for" the detected system, and a menu with every build. Until the system is known it reads "Download" and links to `/download`, as the header's button always does. In a tight spot, use `PrimaryAction`.

The header holds the wordmark, the GitHub repo, Sign in and Download; sections are reached by scrolling, so it has no in-page links. It stays in view on the page’s background. Once the page has scrolled, it gets the ink line that tops the yellow download band.

### Cards (marketing)

`Card` variants:

- **`outline`:** an ink frame, for one choice among several, such as a download. `CodeBlock` has the same variant, for a line to copy.
- **`hard`:** an ink frame on a hard shadow, for a window or a toast. Size `flush` lets the content reach the frame.
- **`torn`:** drawn paper beside the illustrations, with `data-torn="foot"` when its foot is torn off.
- **`ticket`:** a ticket whose `CardContent` is the main part and `CardFooter` the perforated stub.

### Marketing Blocks

- **A story or a step** is a drawn object or scene with live text on it: a torn ticket, a doorman with a speech balloon. One idea per scene, and every figure in it adds something the text doesn't say.
- **A list of short points** is an open grid, with no box around the items: a spot icon, a 1.25rem title and a paragraph each, as in `apps/web/src/components/landing/dependable.tsx`.
- **`outline` cards** are for picking a download. A phone app in beta gets the same card, with the links a tester needs, in order. Until its link works it reads "Coming soon", with nothing to press.

### Buttons (app)

`default` (yellow) for the main action, `secondary` (white) for every other one, `destructive` for a dangerous answer. These three are raised. `ghost` is for tools and stays flat, so a toolbar never competes with the answers; `ghost-muted` is the same in gray, for actions beside content that matters more, such as the tools of a `Toolbar`. A new raised variant sets its fill and its `--edge`, nothing else. A button with a shortcut shows its key in a `Kbd` after the label, or in its tooltip in a `Toolbar`. The exception is the "Send" of a written reply, which says only "Send": its ⌘/Ctrl+Enter is in `aria-keyshortcuts` and in the shortcuts dialog.

### Inbox Row

- **Every row opens with its source's tile**, so every title starts on one edge.
- **Unread:** an orange marker on the tile's corner and a medium title. **Read:** neither, and a lighter title. The marker never gets a column of its own: read rows would show a hole.
- **An update** comes after the asks and says "Update" after its bot. Its unread marker is gray: nothing waits on it.
- **A long list** opens with 100 rows and ends with "Show 100 more", or how many are left. It stops at 1,000 and says so.
- **Selected:** a `muted` fill, and the tile turns to ink. Never yellow, which would swallow the orange marker and take the color of the suggested answer.

### Source Tile

`SourceTile` shows a source as its platform's logo, or two letters of its name when it has none (`text-2xs` in a row, a size for nothing else). It is a rounded square in the text color on a faint fill, never in the platform's own colors: color already means yours to answer, or a status. A logo that is itself a filled square gives only its `figure`, and the tile stands in for its background. The owner picks the logo from `PLATFORMS` (`apps/web/src/components/brand/platforms.ts`), which the landing's logo row also uses.

Tell facts about an item apart by position, size and tone. A row of texts joined by middle dots reads as one gray line.

### Item Detail

In order: the item's bar, the question, the link, the context, attached blocks, then the answers. The link is the page the bot gave: a `secondary` button that names its site, "Open npmjs.com", in the same place on the web, in an open ask of the phone app and on a card. It comes before the context, so a long text never pushes it out of sight, and shows nowhere else. Attached blocks sit straight on the surface, without a card around them. The answers are docked at the bottom of the pane at every size (`docked-actions`): a short question leaves the room above them, and a long one scrolls under them. The outcome of an answered item follows its content.

The bar (`ItemBar`) stays above the scrolling item: who asks (tile, bot and time), then a `Toolbar` with what can be done besides answering. Its tools are icons, with their names and keys in tooltips. Snooze is a moon with Zs (`IconMoonZzz`).

The answers are one `Ballot` (`packages/ui/src/components/ballot.tsx`): a full-width row each on a faint fill, starting with its key. The free reply is the last row, so it reads as one more answer and not as a second form. A deadline shows on the row it will pick. Only one thing is yellow: the key of the suggested answer, or the send button once a reply is written.

### Inputs

One look everywhere: `card` with a `border`. The line is light, so every field keeps a visible label.

**A notice is a sentence:** "Answer sent", "Question dismissed", "Snoozed until tomorrow 9:00 AM". No dot separators and no bot's name. The words for answers are shared by the web and the phone (`packages/client/src/triage.ts`). It is one line in a pill at the top, never at the bottom, where the answers are, with nothing under the sentence and no close button. Aim for 35 characters at most, 30 beside a button, failures too, so it holds on one line on a phone: say what happened, and leave the why to the page. Its button is the app's own `secondary`, fully round. One shows at a time, and only a failure may take more lines. On the web and the desktop the pill is opaque, as wide as its words, and centered, in the tone of a raised button as on Android. The landing's sample inbox shows its own at the top of its window, not of the page.

**Settings go from the account to the exit:** the account first, how to sign in, the rest, and deleting the account last. A row shows its state only when its button doesn't say it: "Connect" already means not connected. A note under a title adds something the rows don't say, or there is none.

**A setting saves itself:** a choice when it is picked, a text when its field is left or on Enter. The change shows at once and nothing confirms it. If it is refused, the last saved value comes back, and a toast says so with a Retry (`useOptimisticSave`). A Save button is for fields that only make sense together, or a save that sets something off, such as a source's webhook.

### States

Hover styles apply only to a precise pointer (`fine-hover`). Pair every color that carries a state with text, a shape or a position.

### Logo

Use the `Wordmark` and `Mark` SVGs, in one color. The app icon is the ink mark on yellow; on a Mac set to dark icons it is the yellow mark on near-black. The wordmark is outlined from Poppins SemiBold; Poppins is not loaded as a font and sets no text. In a sentence, write "Re:bots". Other products' logos come from svgl.app when it has them, and are drawn in the current text color. The one exception is Google's on the sign-in page: Google only allows it in color.

### Illustrations

Make them with the `rebots-illustration` skill, which owns the style, the cast and the minimum sizes. For anything the size of a UI icon, use `Mark`.

### Mobile App

The app's rules, with the system's own parts: tab bar, header and its title, menus, sheets, date wheel. Nothing imitates them.

- **Titles.** The first page of each tab has the system's large title on iPhone, the cards included. A page starts on its title's edge.
- **One inbox.** The first tab opens on it, with nothing between its title and its first ask. One button leads to what the web's sidebar holds: the other views, then the sources. The title says which one is open, and a back button returns. Since that button doesn't say what is behind it, an empty inbox lists what is snoozed and what waits on bots.
- **Pages over the tabs.** The tab bar shows on the first page of each tab only. What opens from there covers it, and the back button returns to it. Its route sits beside `(tabs)`, never inside.
- **One left edge.** What stands outside a card starts on the edge of the cards. Only the label and the note of a group are set in, on the text of its rows. A divider starts on the text and runs to the end of the card.
- **A rarer way.** When a screen has one main way and one for fewer people, the second is a row with a chevron that opens its own screen, as in the system's Settings. No accordion, no tabs.
- **Text to copy.** One yellow button, "Copy", on the text to copy now; the one that comes later is white. Share is a white icon button beside it, never yellow. A long text is cut after four lines, on a whole word, and ends with "… more", as in the App Store.
- **Two panes.** From 640 points wide (an open iPhone Duo, a tablet), the List layout keeps the list and opens the ask beside it. The cards stay one pile. There is no sidebar at any size: the menu button and the tab bar stay.
- **Safe area.** An iPhone Duo keeps its clock and its bars in a column at the side. Every page is inside the safe area on its four sides, sheets stay below the clock.
- **Notices.** The pill covers the header. It is the system's glass on iOS 26 and later, and opaque elsewhere, since a pill without a blur shows the header through.
- **Answers.** They stay at the bottom, on top of the keyboard, and grow upward. The reply field grows with its text, then scrolls.

### Motion

- **App:** an answer takes effect at once; no keypress waits for an animation. Connecting a bot is rare: each next step fades in over 200ms, and nothing else moves.
- **Marketing drawings:** stop motion. Each pose is held, then jumps to the next, in a seamless loop that plays on its own. Use `StopMotionScene` for redrawn frames and `step-end` keyframes for cut-out layers. The hero stays still so the inbox preview below it gets the attention.
- **Marketing controls:** short `ease-out` transitions. The logo row is the one continuous scroll.
- **Reduced motion:** a loop becomes its still image, and movement becomes a fade or nothing. Put CSS motion behind `motion-safe:`.

### Store Images

The images of the App Store and Google Play are posters: a headline in Londrina, **centered** and alone, over a real screen in a drawn device, on yellow or on paper in turn. No illustration on them. The pile of cards is shown on phones only: a tablet shows the inbox, with the list beside the open question. `scripts/store-images` draws them.

The App Store's preview is the launch film, upright: the same script, scenes and sound, in under 30 seconds, with the filmed app on an iPhone in place of the desktop inbox. Its headlines are centered. No price and no date in the asks the app shows. It reads without sound, since it plays muted.

### Copy

Marketing copy is in the present tense and covers macOS, Windows and Linux alike. It says what the visitor gets, in one or two short sentences: "bot" and "question", never "ask", "item" or a word of the protocol, which belong to `/connect` and the docs. A title states the good outcome, and a point made once on the page is not made again. In prose, write both shortcuts (⌘⇧O or Ctrl+Shift+O); in the app, take the modifier from `useModKey`.

The iOS and Android apps are "in beta", beside what needs no beta, the browser. One whose beta is not open yet is "coming soon", without a date. The menu of builds leaves them out, because each of its rows downloads a file.

In the app, there is one **inbox**, and "Inbox" is its only name: no "All inboxes" beside it, and no "Needs you", which is false of an update. "Open inbox" on a source opens its part. An **ask** waits on an answer, an **update** is only to be read. What the owner connected is a **bot** wherever the web app names it, the page that lists them included. "Source" is for the connection itself: its settings, its webhook. The phone app still calls its tab "Sources".
