/** Where a pressed 1 belongs to something else: typing, a dialog or menu, the sample inbox. */
const SOMEONE_ELSES = [
  "input",
  "textarea",
  "select",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='textbox']",
  "dialog",
  "[role='dialog']",
  "[role='alertdialog']",
  "[role='menu']",
  "[data-keys-scope]",
].join(", ");

export interface KeyPress {
  key: string;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  target: unknown;
}

const isElsewhere = (target: unknown) =>
  typeof target === "object" &&
  target !== null &&
  "closest" in target &&
  typeof target.closest === "function" &&
  Boolean(target.closest(SOMEONE_ELSES));

/**
 * Whether a key press on the page is a press of the figure's key. Shift is allowed: an
 * AZERTY keyboard types 1 with it.
 */
export const shouldPlayOnKey = (
  event: KeyPress,
  { inView }: { inView: boolean }
) =>
  inView &&
  event.key === "1" &&
  !event.repeat &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  !isElsewhere(event.target);
