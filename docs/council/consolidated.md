# Council round 1: consolidated plan

Six reviews: polish (Gemini, Fable, Opus) and features/UX (Gemini, Fable, Opus). Every reviewer reported each item below unless a name is given.

## Verdict

Filing is solid: one ask per item, dedupe, the 422 on bundles, keyboard triage. The return trip is not trustworthy yet: **an answer can fail to reach the bot while the inbox says "sending"**. Visually, it looks like stock shadcn with the dials left at default (pill radius, badges, monograms, icon-in-a-square empty states). The phone shell is broken.

## Product and domain

1. Every answered item has a delivery state: `sending`, `retrying`, `failed`, `not_sent`, `awaiting_pickup`, `delivered`, `picked_up`. Rows show it. `failed` and `not_sent` come back to **Needs you** as "Not delivered".
2. Saving a webhook requeues every answer that never arrived (paused, failed, or switched from pull).
3. Pull mode: `/answers` hides answers still inside the undo window and marks the ones it returns as picked up. Undo is limited to `answeredAt + 8s` in every mode.
4. The owner can close an item: **E** marks a to-do done, marks an approval done in the platform, or closes an item waiting on a bot. Dismissed and done-elsewhere answers resolve once delivered or picked up.
5. Snooze stops at the deadline. A snooze that ends reopens the item unread, and the cron pushes it.
6. Needs you sorts by deadline first, then oldest first.
7. Phone pushes when a default applies, when an item expires, and when a delivery fails for good.
8. The source sidebar count matches Needs you, so snoozed items are excluded.
9. The onboarding sample never reaches the platform and resolves itself once answered.
10. The bundle check ignores `?` inside quotes.
11. Bot rules:
    - In pull mode, check for answers at the start of every run, at least hourly.
    - In webhook mode, `/answers` is the fallback.
    - If filing fails, tell the owner in chat.
    - Check `status=open,snoozed` before asking.
    - The wizard also gives the "inbox answers" routine its own instructions.
12. Stale source: a source with no call in 3 days says so.

## UI

1. The user menu crashes the app (label outside a group). Add a router error component.
2. Phone:
   - The grid needs a row template.
   - A four-view segmented row.
   - Hide keyboard hints on coarse pointers.
   - 44px targets.
3. `--radius: 0.5rem`.
4. Delete:
   - the kind pill on rows (plain text, with a shield icon for approvals);
   - the monogram tiles;
   - the icon in empty states;
   - the stat footer;
   - the boxed approval alert (keep one muted line);
   - the triple count;
   - the "press J" hint on an empty list.
5. One answer path:
   - Clicking, ⌘Enter and the keys all remove the row optimistically and select the next one.
   - Blur the textarea on send.
   - Guard against a double tap.
   - **Z** restores the item and selects it again.
6. Toast:
   - `text-xs`, compact.
   - Enter at 200ms with `--ease-out`, exit at 150ms.
   - Title "Pause · x".
   - Undo is always there during the window, with a 1px bar that drains over 8s.
7. Motion:
   - Buttons transition only color and transform, with `--ease-out`, `active:scale-[0.97]`.
   - A `prefers-reduced-motion` rule.
   - Dialog scrim at `bg-black/40` with no blur.
8. Visible focus ring (outline) on buttons and inputs. Key chips inside buttons are transparent.
9. Layout:
   - Detail capped at `42rem`.
   - Columns retuned at 1024px.
   - The header is a grid.
   - The meta row has a `min-height`.
   - Container widths are consistent.
10. Rows:
    - Unread is `font-medium` with a dot at the start; read is `font-normal`, muted.
    - Selected gets a 2px start bar and a slightly darker accent.
11. Snooze:
    - **H** opens the menu with the times it resolves to.
    - Presets past the deadline are disabled.
    - The detail shows "Snoozed until …".
    - The toast names the time.
12. Time formats: `2:24 PM`, compact `2m`, `3h` and `2d`, "Due in …", "Overdue".
13. The default action button carries its own countdown.
14. Shortcuts dialog: grouped, keys right-aligned, `1–6`, plus Esc, ↑↓, `G ,` and E.
15. Wizard:
    - Show the key right after step 1, kept in `sessionStorage`, and use it in the curl example.
    - Test the webhook before continuing.
    - Done steps are clickable.
    - Drop "Step N".
    - The check confirms that an answer got back, and the sample doesn't count as a bot call.
    - Real plurals.
    - Answers routine rules.
    - Auth help shows only for the selected format.
16. Rotate key needs confirmation. Pull sources hide the deliveries list, which goes on a grid. Settings changes without a reload. Login drops its card border.

## Not now

Search, filter by bot or kind, bulk actions, custom snooze time, daily digest, SSE, a "split" owner action, "updated by the bot" markers.
