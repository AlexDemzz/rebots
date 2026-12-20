# Polish council

Read docs/council/brief-common.md first.

Your job is a **visual and interaction polish review** of the whole UI: inbox list, item detail (open, answered and approval states), toasts, sidebar, keyboard shortcuts dialog, connect wizard (all 4 steps), source page, settings, login, empty and loading states, and narrow widths (390px phone, 1024px laptop, 1440px desktop). Use Emil Kowalski's design-engineering standard (press feedback, popover origin, easing and durations, transitions versus keyframes, tooltip timing, interruptibility, no motion on high-frequency actions) and the craft of Linear, Superhuman and Raycast.

Inspect the rendered app, not just the code. Take your own screenshots at those widths and in light and dark mode (the app follows `prefers-color-scheme`).

Report:

1. **Verdict**: 2–3 sentences. How far is it from "feels like a tool built by a great team"?
2. **AI-slop audit**: everything that reads as generic or template-like, each with file:line and what to do instead (usually delete).
3. **Findings, ranked** (at most 20): severity (HIGH, MEDIUM or LOW), where (file:line and the screen), what is wrong (current value or behavior), the exact fix (values: px or rem, easing curve, duration, token, copy). Group root causes so one shared fix lists all its locations.
4. **Five signature details** worth adding that would make it feel crafted, not decorated. Examples: what happens on answer (the row leaves; does focus move sensibly?), the undo moment, the count in the title, keyboard hints. Each needs a concrete spec.
5. **Keep**: what already works and must not be touched.

Stay under ~1200 words. No praise padding.
