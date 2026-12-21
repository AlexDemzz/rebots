// Kept apart from the window itself, so the page can hold the window's place without
// loading the inbox behind it.

/**
 * One height at every width, like an app window: the panes scroll inside it, so opening
 * or answering an ask never moves the page under it.
 */
export const WINDOW_HEIGHT = "h-[35rem]";

/** The window's height with its hard shadow, for whatever stands in for it while it loads. */
export const PREVIEW_HEIGHT = "min-h-[35.25rem]";
