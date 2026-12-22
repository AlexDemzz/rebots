import { autoUpdater } from "electron-updater";

const CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000;

const check = async () => {
  try {
    const result = await autoUpdater.checkForUpdates();
    await result?.downloadPromise;
  } catch {
    // The updater has logged it, and the next check tries again.
  }
};

/** Downloads new versions as they come out, and says when one is ready to install. */
export const watchForUpdates = (onReady: (version: string) => void) => {
  if (!autoUpdater.isUpdaterActive()) {
    return;
  }
  // It compares two versions' files by URL, and every version is published under the same one.
  autoUpdater.disableDifferentialDownload = true;
  autoUpdater.on("update-downloaded", ({ version }) => onReady(version));
  void check();
  setInterval(check, CHECK_INTERVAL_MS);
};

/** Quits, installs the downloaded version without its wizard, and opens the app again. */
export const restartToUpdate = () => autoUpdater.quitAndInstall(true, true);
