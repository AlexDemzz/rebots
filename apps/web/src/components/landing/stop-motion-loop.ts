/** One drawn frame of a stop-motion loop and how long it is held, in milliseconds. */
export interface LoopFrame {
  name: string;
  hold: number;
}

/**
 * A stop-motion loop as it is served: its frames packed in a grid sheet, row by row, each
 * cell the size of one frame. `node scripts/brand-assets.mjs motion` draws the sheet.
 */
export interface StopMotionLoop {
  frames: readonly LoopFrame[];
  holds: readonly number[];
  /** Twice the width the scene is drawn at. */
  frameWidth: number;
  columns: number;
  rows: number;
  sheet: string;
}

/**
 * Some mobile GPUs and WebViews refuse a texture wider or taller than this, and a sheet
 * past it shows blank.
 */
export const SHEET_MAX = 8192;

/** Packs the frames in as few rows as fit under SHEET_MAX, and as even as they can be. */
export const defineLoop = ({
  frames,
  frameWidth,
  sheet,
}: {
  frames: readonly LoopFrame[];
  frameWidth: number;
  sheet: string;
}): StopMotionLoop => {
  const rows = Math.ceil((frames.length * frameWidth) / SHEET_MAX);
  return {
    frames,
    holds: frames.map((frame) => frame.hold),
    frameWidth,
    columns: Math.ceil(frames.length / rows),
    rows,
    sheet,
  };
};

export const frameNamed = (loop: StopMotionLoop, name: string) => {
  const index = loop.frames.findIndex((frame) => frame.name === name);
  if (index === -1) {
    throw new Error(`No frame named ${name}.`);
  }
  return index;
};
