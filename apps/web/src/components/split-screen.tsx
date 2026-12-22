import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps } from "react";

const SplitScreen = ({ className, ...props }: ComponentProps<"main">) => (
  <main
    data-slot="split-screen"
    data-full-bleed
    className={cn("grid min-h-dvh md:grid-cols-2", className)}
    {...props}
  />
);

const SplitScreenContent = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="split-screen-content"
    className="grid place-items-center px-4 py-10"
  >
    <div
      className={cn("flex w-full max-w-xs flex-col gap-6", className)}
      {...props}
    />
  </div>
);

/** A full-bleed illustration, by its slug. `className` sets the `object-position` that keeps its characters in a narrow window. */
const SplitScreenPicture = ({
  slug,
  alt,
  className,
}: {
  slug: string;
  alt: string;
  className?: string;
}) => (
  <img
    data-slot="split-screen-picture"
    src={`/illustrations/${slug}.webp`}
    srcSet={`/illustrations/${slug}-800.webp 800w, /illustrations/${slug}.webp 1200w`}
    sizes="max(50vw, 80dvh)"
    alt={alt}
    width={1200}
    height={1500}
    // A phone, where the picture is hidden, never downloads it.
    loading="lazy"
    className={cn(
      "pointer-events-none sticky top-0 hidden h-dvh w-full object-cover md:block",
      className
    )}
  />
);

export { SplitScreen, SplitScreenContent, SplitScreenPicture };
