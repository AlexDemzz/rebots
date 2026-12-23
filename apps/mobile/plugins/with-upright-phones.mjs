import configPlugins from "expo/config-plugins";

const ANCHOR = "\n}\n\nclass ReactNativeDelegate";

const ORIENTATIONS = `

  // A phone stays upright: on its side, a card has no room for its question. What opens as wide as
  // a tablet turns.
  override func application(
    _ application: UIApplication,
    supportedInterfaceOrientationsFor window: UIWindow?
  ) -> UIInterfaceOrientationMask {
    let size = window?.bounds.size ?? .zero
    return min(size.width, size.height) < 600 ? .portrait : .all
  }`;

/** `orientation` alone would also keep an open iPhone Duo upright. */
const withUprightPhones = (config) =>
  configPlugins.withAppDelegate(config, (mod) => {
    const { contents } = mod.modResults;
    if (contents.includes("supportedInterfaceOrientationsFor")) {
      return mod;
    }
    if (!contents.includes(ANCHOR)) {
      throw new Error(
        "with-upright-phones: AppDelegate.swift has changed, update the plugin"
      );
    }
    mod.modResults.contents = contents.replace(
      ANCHOR,
      `${ORIENTATIONS}${ANCHOR}`
    );
    return mod;
  });

export default withUprightPhones;
