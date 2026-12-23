import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

import { platformFromNavigator } from "./downloads";

/**
 * The build for the visitor's system, as the page's request tells it, so the server already
 * writes the right download button. The request doesn't tell an iPad from a Mac.
 */
export const requestPlatform = createIsomorphicFn()
  .server(() =>
    platformFromNavigator({
      userAgent: getRequestHeader("user-agent") ?? "",
      maxTouchPoints: 0,
    })
  )
  .client(() => platformFromNavigator(navigator));
