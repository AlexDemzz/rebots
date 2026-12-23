import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import configPlugins from "expo/config-plugins";

const ANCHOR = "  // Extension point for config plugins.\n";

const LAUNCH = `  // With scenes, iOS hands the notification that starts the app to the scene alone, and Expo's own
  // delegate drops it: the tap would open the inbox and not its item.
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    if let response = connectionOptions.notificationResponse {
      NotificationCenterManager.shared.userNotificationCenter(
        .current(),
        didReceive: response,
        withCompletionHandler: {}
      )
    }
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }
`;

/** Gives expo-notifications the tap that starts the app. Remove it once Expo forwards it itself. */
const withNotificationLaunch = (config) =>
  configPlugins.withDangerousMod(config, [
    "ios",
    async (mod) => {
      const { platformProjectRoot, projectName } = mod.modRequest;
      const file = path.join(
        platformProjectRoot,
        projectName ?? "",
        "SceneDelegate.swift"
      );
      const source = await readFile(file, "utf-8");
      if (source.includes("connectionOptions.notificationResponse")) {
        return mod;
      }
      if (!source.includes(ANCHOR)) {
        throw new Error(
          "with-notification-launch: SceneDelegate.swift has changed, update the plugin"
        );
      }
      await writeFile(
        file,
        source
          .replace(
            "internal import Expo\n",
            "internal import Expo\ninternal import ExpoNotifications\nimport UserNotifications\n"
          )
          .replace(ANCHOR, LAUNCH)
      );
      return mod;
    },
  ]);

export default withNotificationLaunch;
