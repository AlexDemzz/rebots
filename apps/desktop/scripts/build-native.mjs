import { execFileSync } from "node:child_process";
import path from "node:path";

// Node-API is the same in every version of Node and Electron, so Node's own headers do and nothing
// has to be rebuilt for Electron. One file holds both architectures.
const FLAGS =
  "-arch arm64 -arch x86_64 -mmacosx-version-min=12.0 -bundle -undefined dynamic_lookup -fobjc-arc -O2 -Wall -Werror -framework Foundation -framework UserNotifications";

if (process.platform === "darwin") {
  const desktop = path.join(import.meta.dirname, "..");
  execFileSync(
    "clang",
    [
      ...FLAGS.split(" "),
      "-I",
      path.join(process.execPath, "../../include/node"),
      "-o",
      path.join(desktop, "dist/notification-access.node"),
      path.join(desktop, "native/notification-access.m"),
    ],
    { stdio: "inherit" }
  );
}
