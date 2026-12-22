import type { ComponentProps } from "react";

import { BuildLink } from "@/components/landing/get-started-actions";
import { DESKTOP_BUILDS, OS_NAMES, platformsFor } from "@/lib/downloads";
import type { DesktopOs } from "@/lib/downloads";

/** A pill for each build a system has. */
export const BuildLinks = ({
  os,
  ...pill
}: { os: DesktopOs } & Pick<
  ComponentProps<typeof BuildLink>,
  "tone" | "size"
>) => (
  <div className="flex flex-wrap gap-3">
    {platformsFor(os).map((platform) => {
      const build = DESKTOP_BUILDS[platform];
      return (
        <BuildLink key={platform} platform={platform} {...pill}>
          <span className="sr-only">Download Re:bots for {OS_NAMES[os]}, </span>
          {"variant" in build
            ? build.variant
            : `Download ${build.file.slice(build.file.lastIndexOf("."))}`}
        </BuildLink>
      );
    })}
  </div>
);
