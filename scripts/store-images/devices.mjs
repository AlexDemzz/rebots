// Drives the simulators and the emulator of a Mac: installs the app, signs in, and captures
// each screen. SIMULATOR_HOST names that Mac when this runs on another machine.

import { execFileSync, spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

import { ACCOUNT, PORT, SCENES } from "./config.mjs";

const HOST = process.env.SIMULATOR_HOST;
const AGENT_DEVICE =
  process.env.AGENT_DEVICE ?? "npx --yes agent-device@0.22.10";
const APP = "app.rebots.mobile.dev";

const SETUP = `set -eo pipefail
export ANDROID_HOME="\${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="/opt/homebrew/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
`;

/** Runs a script on the Mac and returns what it prints, as bytes. */
const mac = (script) =>
  execFileSync(HOST ? "ssh" : "bash", HOST ? [HOST, "bash -s"] : ["-s"], {
    // Read whole before it runs, and with nothing left to read: `adb shell` eats what follows it.
    input: `${SETUP}{\n${script}\n} </dev/null\n`,
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["pipe", "pipe", "inherit"],
  });

const quote = (text) => `'${text.replaceAll("'", String.raw`'\''`)}'`;

/** Lets the Mac's own localhost reach the API of this machine. Returns what closes it, if anything. */
export const shareApi = async () => {
  if (!HOST) {
    return null;
  }
  const tunnel = spawn(
    "ssh",
    [
      "-N",
      "-o",
      "ExitOnForwardFailure=yes",
      "-R",
      `127.0.0.1:${PORT}:127.0.0.1:${PORT}`,
      HOST,
    ],
    { stdio: "inherit" }
  );
  await sleep(2000);
  if (tunnel.exitCode !== null) {
    throw new Error(`Port ${PORT} of ${HOST} is taken.`);
  }
  return () => tunnel.kill();
};

const simulatorId = ({ simulator, type }) => {
  const { devices } = JSON.parse(mac("xcrun simctl list devices --json"));
  const found = Object.values(devices)
    .flat()
    .find(({ name, isAvailable }) => name === simulator && isAvailable);
  return (
    found?.udid ??
    mac(
      `xcrun simctl create ${quote(simulator)} com.apple.CoreSimulator.SimDeviceType.${type}`
    )
      .toString()
      .trim()
  );
};

// An iPad in windowed mode draws a resize handle on the app, and ignores a rotation. The
// setting counts from the next boot.
const FULL_SCREEN_APPS = `
if [ "$(xcrun simctl spawn $U defaults read com.apple.springboard SBChamoisWindowingEnabled 2>/dev/null)" != 0 ]; then
  for key in SBChamoisWindowingEnabled SBMedusaMultitaskingEnabled SBFlexibleWindowingPreviouslyEnabledAutomaticStageCreation; do
    xcrun simctl spawn $U defaults write com.apple.springboard $key -bool false
  done
  xcrun simctl shutdown $U
  xcrun simctl boot $U
  xcrun simctl bootstatus $U -b >/dev/null
fi
`;

// iOS keeps the session of a removed app in the keychain, so that is emptied too.
const openSimulator = (name, device, app) => {
  const id = simulatorId(device);
  mac(`U=${id}
xcrun simctl boot $U 2>/dev/null || true
xcrun simctl bootstatus $U -b >/dev/null
${device.landscape ? FULL_SCREEN_APPS : ""}
xcrun simctl ui $U appearance light
xcrun simctl status_bar $U override --time 9:41 --wifiBars 3 --cellularBars 4 --batteryState discharging --batteryLevel 100
xcrun simctl uninstall $U ${APP}
xcrun simctl keychain $U reset
xcrun simctl install $U ${app}
xcrun simctl spawn $U defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true`);
  return {
    flags: `--platform ios --udid ${id} --session store-${name}`,
    film: `xcrun simctl io ${id} recordVideo --codec h264 --force /tmp/store-${name}.mp4`,
    capture: `xcrun simctl io ${id} screenshot --type=png /tmp/store-${name}.png >/dev/null 2>&1`,
    close: () => mac(`xcrun simctl shutdown ${id}`),
  };
};

// Android gives a reinstalled app its old data back, session included, so that is cleared.
const openEmulator = (name, { avd, size }, app) => {
  const serial = "emulator-5570";
  const adb = `adb -s ${serial}`;
  const demo = `${adb} shell am broadcast -a com.android.systemui.demo -e command`;
  mac(`if ! ${adb} get-state >/dev/null 2>&1; then
  nohup emulator -avd ${avd} -port 5570 -no-window -no-audio -no-snapshot-save >/dev/null 2>&1 &
fi
${adb} wait-for-device
until [ "$(${adb} shell getprop sys.boot_completed | tr -d '\\r')" = 1 ]; do sleep 1; done
${adb} reverse tcp:${PORT} tcp:${PORT}
${adb} shell wm size ${size.width}x${size.height}
${adb} shell wm density ${size.density}
${adb} shell cmd uimode night no
${adb} shell settings put global sysui_demo_allowed 1
{
  ${demo} enter
  ${demo} clock -e hhmm 0941
  ${demo} battery -e level 100 -e plugged false
  ${demo} network -e wifi show -e level 4 -e fully true
  ${demo} network -e mobile hide
  ${demo} notifications -e visible false
} >/dev/null
${adb} uninstall ${APP} >/dev/null 2>&1 || true
${adb} install -r ${app} >/dev/null
${adb} shell pm clear ${APP} >/dev/null`);
  return {
    flags: `--platform android --serial ${serial} --session store-${name}`,
    capture: `${adb} exec-out screencap -p > /tmp/store-${name}.png`,
    close: () =>
      mac(`${demo} exit >/dev/null
${adb} shell wm size reset
${adb} shell wm density reset
${adb} emu kill`),
  };
};

/** Ends a step that may have nothing to do. */
const OPTIONAL = "# if there";

const LAYOUTS = {
  cards: "Cards. One ask at a time. Swipe to answer it or put it off.",
  list: "List. See every ask at once, and open the one you want.",
};

const touch = (offsetMs, [x, y]) => ({ offsetMs, point: { x, y } });

/** A finger that goes from one point to the other, holds there, and goes back. */
const heldSwipe = ({ from, to }) =>
  JSON.stringify({
    durationMs: 6600,
    samples: [
      touch(0, from),
      touch(400, to),
      touch(6000, to),
      touch(6600, from),
    ],
  });

/** A finger that throws the card out of the screen. */
const thrownSwipe = ({ from, to }) =>
  JSON.stringify({
    durationMs: 520,
    samples: [
      touch(0, from),
      touch(260, to),
      touch(520, [to[0] + (to[0] - from[0]) / 2, to[1]]),
    ],
  });

const choose = (layout) => `press 'label="${LAYOUTS[layout]}"' --settle`;

/**
 * Goes through the app and hands each screen to `save.screen`, as the bytes of a PNG, and what
 * it films to `save.clip`. `app` is the path, on the Mac, of a release build that talks to the
 * API of api.mjs.
 */
export const captureDevice = (name, device, app, save) => {
  const { flags, capture, film, close } =
    device.platform === "ios"
      ? openSimulator(name, device, app)
      : openEmulator(name, device, app);
  // agent-device says what went wrong on its standard output.
  const script = (lines) =>
    lines
      .map((line) => {
        const command = `said=$(${AGENT_DEVICE} ${line.replace(OPTIONAL, "")} ${flags} 2>&1)`;
        return line.endsWith(OPTIONAL)
          ? `${command} || true`
          : `${command} || { echo "$said" >&2; exit 1; }`;
      })
      .join("\n");
  const steps = (lines) => mac(script(lines));
  const wanted = (scene) => device.scenes.includes(scene);
  const shoot = (scene) => {
    if (wanted(scene)) {
      save.screen(
        scene,
        mac(`sleep 1.5\n${capture}\ncat /tmp/store-${name}.png`)
      );
    }
  };

  const closeSession = () =>
    mac(`${AGENT_DEVICE} close ${flags} >/dev/null 2>&1 || true`);

  // A run that failed leaves its session on the device.
  closeSession();
  steps([
    `open ${APP}`,
    // It turns once signed in: agent-device cannot press the sign-in button on its side.
    "orientation portrait",
    `wait text "Send code" 30000`,
    `fill 'editable=true' ${ACCOUNT.email} --settle`,
    `press 'label="Send code"' --settle`,
    `wait text "Resend" 15000`,
    // Android keeps the field of the code out of what agent-device sees, and an iPad may lay
    // its number pad over it.
    ...(device.platform === "ios"
      ? [
          `press 'label="dismiss popup"' ${OPTIONAL}`,
          `fill 'editable=true' ${ACCOUNT.code} --settle`,
        ]
      : [`type ${ACCOUNT.code}`]),
    `wait text "How do you want to answer your bots?" 15000`,
    choose(wanted("pile") ? "cards" : "list"),
  ]);
  shoot("layout");
  steps([
    `press 'label="Continue"' --settle`,
    `press 'label="Not now"' --settle`,
    ...(device.landscape ? ["orientation landscape-left"] : []),
  ]);

  if (wanted("pile")) {
    shoot("pile");
    save.screen(
      "swipe",
      mac(`${AGENT_DEVICE} gesture path ${quote(heldSwipe(device.swipe))} ${flags} >/dev/null &
sleep 4
${capture}
wait
cat /tmp/store-${name}.png`)
    );
    steps([
      `press 'label="Settings"' --settle`,
      `press 'label="Inbox layout, Cards"' --settle`,
      choose("list"),
      "back --settle",
      `press 'label="Inbox"' --settle`,
    ]);
  }
  shoot("list");
  for (const scene of device.scenes) {
    const { open } = SCENES[scene];
    if (open) {
      steps([`find text "${open}" click`]);
      shoot(scene);
    }
  }

  if (device.preview) {
    const record = (lines) =>
      mac(`${film} >/tmp/store-${name}.log 2>&1 &
until grep -q "Recording started" /tmp/store-${name}.log; do sleep 0.1; done
sleep 1.2
${script(lines)}
sleep 1.6
kill -INT $!
wait $! || true
cat /tmp/store-${name}.mp4`);
    steps(["back --settle"]);
    save.clip(
      "list",
      record([
        `find text "${SCENES.answers.open}" click`,
        "wait 1400",
        `press 'label="Refund half"' --settle`,
      ])
    );
    // The answer opened the next ask.
    steps([
      "back --settle",
      `press 'label="Settings"' --settle`,
      `press 'label="Inbox layout, List"' --settle`,
      choose("cards"),
      "back --settle",
      `press 'label="Inbox"' --settle`,
    ]);
    save.clip(
      "pile",
      record([
        `gesture path ${quote(thrownSwipe(device.swipe))}`,
        "wait 900",
        `press 'label="Ship it"' --settle`,
        "wait 600",
        `gesture path ${quote(thrownSwipe(device.swipe))}`,
      ])
    );
  }

  closeSession();
  close();
};
