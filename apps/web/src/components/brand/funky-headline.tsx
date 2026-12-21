import { cn } from "@rebots/ui/lib/utils";
import type { CSSProperties, ComponentProps } from "react";

import { funkyLayout } from "./funky-letters";
import type { FunkyLine } from "./funky-letters";

/**
 * A marketing display headline in dancing letters. `className` sets the font size of a line
 * at scale 1; the headline shrinks below it so its widest line still fits the nearest container.
 */
export const FunkyHeadline = ({
  as: Tag = "h2",
  lines,
  className,
  ...props
}: Omit<ComponentProps<"h2">, "children"> & {
  as?: "h1" | "h2" | "h3" | "p";
  lines: readonly FunkyLine[];
}) => {
  const layout = funkyLayout(lines);

  return (
    <Tag className={cn("font-funky font-black", className)} {...props}>
      <span className="sr-only select-none">{layout.label}</span>
      <span
        aria-hidden
        className="funky-fit block uppercase"
        style={{ "--funky-width": layout.width } as CSSProperties}
      >
        {layout.lines.map((line) => (
          <span
            key={line.id}
            className="funky-line"
            style={
              {
                "--funky-scale": line.scale,
                "--funky-inset": line.inset,
              } as CSSProperties
            }
          >
            {line.letters.map((letter) =>
              letter.char === " " ? (
                " "
              ) : (
                <span
                  key={letter.id}
                  className="funky-letter"
                  style={
                    {
                      "--funky-rotate": `${letter.rotate}deg`,
                      "--funky-shift": `${letter.shift}em`,
                    } as CSSProperties
                  }
                >
                  {letter.char}
                </span>
              )
            )}
          </span>
        ))}
      </span>
    </Tag>
  );
};
