import { useEffect, useState } from "react";

import { getDesktopBridge } from "./desktop";

/** Restarts the desktop app into its new version. Null until one is downloaded, and in a browser. */
export const useDesktopUpdate = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const desktop = getDesktopBridge();
    const stop = desktop?.onUpdateReady?.(() => setReady(true));
    // It may have been ready before this page loaded.
    const ask = async () => {
      if (await desktop?.getUpdate?.()) {
        setReady(true);
      }
    };
    void ask();
    return stop;
  }, []);

  return ready ? () => getDesktopBridge()?.installUpdate?.() : null;
};
