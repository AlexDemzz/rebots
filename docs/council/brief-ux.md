# Features and UX council

Read docs/council/brief-common.md first.

Your job is a **product and UX review**. Does this v1 actually make sure no ask from a bot ever gets lost, and is it pleasant enough that the owner will live in it every day instead of the bot chats? Use the live app and the code. Try the flows yourself: file items with curl (ask me nothing; the key is not available to you, so use the "File a sample item myself" button on the wizard's last step, or read how filing works in docs/contract.md and packages/api/src/inbox/flow.test.ts), answer, undo, snooze, and look at Waiting on bots and Done.

Report:

1. **Verdict**: 2–3 sentences. Does it solve the stated problem? What is the single biggest risk that loops still get lost?
2. **Flow problems, ranked**: places where the owner would hesitate, make a mistake or lose an item. Include the onboarding wizard (could a non-technical owner connect OpenBot or Grok Bot with it?), the item lifecycle (answered → delivered → resolved; who closes what), snooze, deadlines, approvals and failed deliveries. Each needs evidence (screen or file:line) and a concrete fix.
3. **Missing for v1**: what must exist before the owner can trust it daily. Keep this list short and justify each item.
4. **Next and later**: good ideas that wait. One line each.
5. **Cut or simplify**: what is over-built, confusing or premature.
6. **Copy**: labels, empty states and error messages that are unclear or slop. Give the replacement text.

Respect the hard rule: no platform-specific code. A feature that only works for one platform is out. Platform-side setup (routine text, rules) is fine.

Stay under ~1200 words.
