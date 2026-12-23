import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import cues from "./cues";
import { Film } from "./film";
import { MobileFilm } from "./mobile";
import { loadClips } from "./mobile-phone";
import { UPRIGHT } from "./pieces";

import "./film.css";
import { WHEEL, Wheel } from "./wheel";

declare global {
  interface Window {
    /** Draws the frame at `time`. True when a new question opened, which needs a moment to settle. */
    seek: (time: number) => boolean;
  }
}

const holder = document.querySelector("#film");
if (!holder) {
  throw new Error("No #film to draw in");
}
const root = createRoot(holder);
let shown = "";

const WheelAlone = ({ time }: { time: number }) => (
  <main className="film" style={{ background: "var(--brand)" }}>
    <Wheel time={time} />
  </main>
);
/** Scenes that can be drawn alone, with ?scene=<name>, to work on them. */
const SCENES = { wheel: { Scene: WheelAlone, duration: WHEEL.duration } };
const query = new URLSearchParams(location.search);
const alone = query.get("scene") === "wheel" ? SCENES.wheel : null;
const Shown = alone?.Scene ?? (UPRIGHT ? MobileFilm : Film);

window.seek = (time) => {
  flushSync(() => root.render(<Shown time={time} />));
  // A question that has just opened draws its chart after its first layout.
  const answered =
    document.querySelector<HTMLElement>("[data-answered]")?.dataset.answered ??
    "";
  const opened = answered !== shown;
  shown = answered;
  return opened;
};

const start = async () => {
  if (UPRIGHT) {
    await loadClips();
  }
  window.seek(0);
  await document.fonts.ready;
  await Promise.all([...document.images].map((image) => image.decode()));
  document.documentElement.dataset.ready = "true";

  // Opened by hand, the film plays; ?t=12.5 holds one moment.
  if (query.has("t")) {
    window.seek(Number(query.get("t")));
  } else if (!query.has("render")) {
    const began = performance.now();
    const play = () => {
      window.seek(
        ((performance.now() - began) / 1000) %
          (alone?.duration ?? cues.duration)
      );
      requestAnimationFrame(play);
    };
    play();
  }
};

start();
