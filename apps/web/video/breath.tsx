import buckle from "../illustrations/video/breath/buckle.png";
import exhale from "../illustrations/video/breath/exhale.png";
import flop from "../illustrations/video/breath/flop.png";
import inhale from "../illustrations/video/breath/inhale.png";
import cues from "./cues";
import { easeInOut, mix, pose, progress } from "./motion";
import { HEIGHT, WIDTH } from "./pieces";

const { start, open, flop: down, breaths } = cues.breath;

const SIZE = { left: 205, top: 40, width: 1500, height: 1000 };
/** A bare spot on the front of the key, where the camera starts, and how close it is. */
const FACE = {
  x: SIZE.left + SIZE.width * 0.6,
  y: SIZE.top + SIZE.height * 0.75,
};
const CLOSE = 9;

/**
 * All that yellow was the giant key. The camera backs away from it and finds the one who
 * pressed it all along, out of breath. It breathes on the cues, then its legs give way.
 */
export const Breath = ({ time }: { time: number }) => {
  const last = breaths.filter(([, at = 0]) => time >= at).length - 1;
  const inward = breaths[last]?.[0] === 1;
  let shown = inward ? inhale : exhale;
  let squash = pose(
    time,
    breaths[last]?.[1] ?? 0,
    inward ? [1, 1.025] : [0.965, 0.98, 0.99]
  );
  if (time >= down) {
    shown = flop;
    squash = pose(time, down, [0.94, 1.03, 0.99, 1, 1, 1, 0.985, 0.985, 1]);
  } else if (time >= down - 0.25) {
    shown = buckle;
    squash = 1;
  }
  const zoom = CLOSE ** (1 - easeInOut(progress(time, start - 0.12, open)));
  // The spot slides from the middle of the frame to its place as the camera backs away.
  const near = (1 - 1 / zoom) / (1 - 1 / CLOSE);
  const x = mix(FACE.x, WIDTH / 2, near) - FACE.x * zoom;
  const y = mix(FACE.y, HEIGHT / 2, near) - FACE.y * zoom;
  return (
    <div
      className="fill"
      style={{
        overflow: "visible",
        transformOrigin: "0 0",
        transform: `translate(${x}px, ${y}px) scale(${zoom})`,
      }}
    >
      <div className="breath" style={{ ...SIZE, scale: `1 ${squash}` }}>
        {[exhale, inhale, buckle, flop].map((src) => (
          <img
            key={src}
            src={src}
            alt=""
            style={{ visibility: src === shown ? undefined : "hidden" }}
          />
        ))}
      </div>
    </div>
  );
};
