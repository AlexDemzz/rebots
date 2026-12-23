// The inbox on the store pages. Every ask is invented, with no price and no date: Apple wants
// neither in a preview.

const SOURCES = {
  openbot: ["OpenBot", "openbot"],
  claude: ["Claude Code", "claude"],
  grok: ["Grok Bot", "grok"],
  home: ["Home", null],
};

// Oldest first, as in the inbox. `ago` is in minutes.
const ASKS = [
  {
    source: "openbot",
    ago: 190,
    bot: "seo",
    kind: "approval",
    title: "Publish the comparison post?",
    body: "The draft is ready, and the old version has climbed every week since the rewrite.",
    blocks: [
      {
        type: "stats",
        items: [
          {
            value: "1.8",
            label: "Average position",
            note: "Was 9",
            tone: "good",
          },
          {
            value: "4,210",
            label: "Views this month",
            note: "Up 38%",
            tone: "good",
          },
        ],
      },
      {
        type: "chart",
        chart: "line",
        title: "Search ranking",
        unit: "rank",
        better: "lower",
        x: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5", "Week 6"],
        series: [
          { name: "Our post", values: [9, 7.5, 6.1, 4.2, 2.4, 1.8] },
          { name: "Closest rival", values: [3, 3.1, 3, 3.2, 3.4, 3.6] },
        ],
      },
    ],
    actions: [
      { id: "publish", label: "Publish", style: "primary" },
      { id: "wait", label: "Not yet" },
    ],
  },
  {
    source: "claude",
    ago: 160,
    bot: "release",
    kind: "approval",
    title: "Ship version 2.4 tonight?",
    body: "All 214 tests pass, and the release notes are written.",
    actions: [
      { id: "ship", label: "Ship it", style: "primary" },
      { id: "monday", label: "Wait for Monday" },
    ],
  },
  {
    source: "grok",
    ago: 135,
    bot: "sales",
    kind: "approval",
    title: "Send the renewal offer to Acme?",
    body: "Same price as last year, for two years.",
    actions: [
      { id: "send", label: "Send", style: "primary" },
      { id: "hold", label: "Hold" },
    ],
  },
  {
    source: "home",
    ago: 110,
    bot: "heating",
    kind: "decision",
    title: "Lower the heating while you are away?",
    body: "Nobody is home until Sunday evening.",
    actions: [
      { id: "lower", label: "Lower to 16°" },
      { id: "keep", label: "Keep as is" },
    ],
  },
  {
    source: "openbot",
    ago: 84,
    bot: "growth",
    kind: "decision",
    title: "Which channel gets the budget?",
    body: "Search leads, and referral has doubled.",
    actions: [
      { id: "search", label: "Search" },
      { id: "referral", label: "Referral" },
      { id: "split", label: "Split it" },
    ],
  },
  {
    source: "claude",
    ago: 66,
    seen: true,
    bot: "support",
    kind: "decision",
    title: "How should we settle order 1042?",
    body: "The parcel arrived ten days late, and the customer asks what we can do.",
    blocks: [
      {
        type: "stats",
        items: [
          { value: "3", label: "Items" },
          { value: "10 days", label: "Late by", tone: "bad" },
          {
            value: "12",
            label: "Past orders",
            note: "Since 2023",
            tone: "good",
          },
        ],
      },
      {
        type: "table",
        columns: ["Item", "Quantity", "State"],
        rows: [
          ["Desk lamp", 1, "Broken"],
          ["Pack of bulbs", 2, "Fine"],
        ],
      },
    ],
    actions: [
      { id: "refund", label: "Refund in full" },
      { id: "half", label: "Refund half" },
      { id: "credit", label: "Give a credit" },
    ],
  },
  {
    source: "grok",
    ago: 52,
    seen: true,
    bot: "travel",
    kind: "decision",
    title: "Book the 7:42 train?",
    body: "Two seats left at this price.",
    actions: [
      { id: "book", label: "Book it" },
      { id: "later", label: "Find a later one" },
    ],
  },
  {
    source: "home",
    ago: 38,
    seen: true,
    bot: "groceries",
    kind: "question",
    title: "Anything to add to Friday’s order?",
    body: "It leaves tomorrow at noon.",
  },
  {
    source: "claude",
    ago: 25,
    seen: true,
    bot: "docs",
    kind: "question",
    title: "What should the new feature be called?",
    body: "The guide is written, only the name is missing.",
  },
  {
    source: "openbot",
    ago: 12,
    seen: true,
    bot: "admin",
    kind: "todo",
    title: "Sign the insurance form",
  },
];

const MINUTE = 60_000;

/** Fills the inbox of `userId`, through the inbox's own code. */
export const fileAsks = async ({ load, db, sql, userId }) => {
  const [{ createSource }, { fileItem }, { itemInputSchema, normalizeItem }] =
    await Promise.all([
      load("packages/api/src/inbox/sources.ts"),
      load("packages/api/src/inbox/items.ts"),
      load("packages/api/src/inbox/item-input.ts"),
    ]);
  const sources = Object.fromEntries(
    await Promise.all(
      Object.entries(SOURCES).map(async ([key, [name, logo]]) => [
        key,
        await createSource(db, userId, name, logo),
      ])
    )
  );
  const now = Date.now();
  await Promise.all(
    ASKS.map(async ({ source, ago, seen, ...fields }, index) => {
      const input = itemInputSchema.parse({
        dedupe_key: `ask-${index}`,
        ...fields,
      });
      const { item } = await fileItem(
        db,
        sources[source],
        normalizeItem(input),
        new Date(now)
      );
      const created = now - ago * MINUTE;
      await sql(
        "update item set created_at = ?, updated_at = ?, seen_at = ? where id = ?",
        created,
        created,
        seen ? created + MINUTE : null,
        item.id
      );
    })
  );
};
