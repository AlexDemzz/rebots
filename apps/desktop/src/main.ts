import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  BrowserWindow,
  Menu,
  Notification,
  Tray,
  app,
  globalShortcut,
  ipcMain,
  nativeImage,
  nativeTheme,
  session,
  shell,
} from "electron";
import type { MenuItemConstructorOptions } from "electron";

import type { NotificationPayload } from "./bridge";
import { watchErrors } from "./errors";
import {
  APP_ID,
  getNotificationAccess,
  openNotificationSettings,
} from "./notification-access";
import { restartToUpdate, watchForUpdates } from "./updates";

// Self-hosters point the app at their own deployment with "Change server…".
const DEFAULT_SERVER_URL = "https://rebots.app";
const SHOW_SHORTCUT = "CommandOrControl+Shift+O";
const BADGE_FROM_TITLE = /^\((?<count>\d+)\)/u;
// The page's top bars are 48px high and start 8px from the window's edge. The window's buttons
// stand on their middle line, in place of a title bar, and start where the logos of the sidebar and the rows of the list do.
const TITLE_BAR_HEIGHT = 64;
const WINDOW_BUTTONS = { x: 16, y: 25 };
// Windows says a notification is shown, and only then that its settings refuse it.
const REFUSAL_DELAY_MS = process.platform === "win32" ? 1000 : 0;
// The longest an app that fails to start waits for its report to leave.
const REPORT_DELAY_MS = 2000;
const MAX_TITLE_LENGTH = 140;
const MAX_BODY_LENGTH = 300;
const MAX_ID_LENGTH = 128;

interface Config {
  url?: string;
  /** The switch of the page's settings. Missing until a page has told it, which means yes. */
  crashReports?: boolean;
}

const configPath = () => path.join(app.getPath("userData"), "config.json");

const appFile = (...segments: string[]) =>
  path.join(app.getAppPath(), ...segments);

const isSetupFrame = (url: string | undefined): boolean =>
  Boolean(
    url?.startsWith("file:") &&
    fileURLToPath(url) === appFile("static", "setup.html")
  );

const readConfig = (): Config => {
  try {
    return JSON.parse(readFileSync(configPath(), "utf-8")) as Config;
  } catch {
    return {};
  }
};

const writeConfig = (config: Config) => {
  const dir = app.getPath("userData");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(configPath(), JSON.stringify(config, null, 2));
};

const serverUrl = (): string =>
  process.env.REBOTS_URL || readConfig().url || DEFAULT_SERVER_URL;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let unreadCount = 0;
let trayShowsWaiting = false;
let readyUpdate: string | null = null;
const activeNotifications = new Set<Notification>();

const isSameOrigin = (target: string, base: string) => {
  try {
    return new URL(target).origin === new URL(base).origin;
  } catch {
    return false;
  }
};

const isAppFrame = (url: string | undefined): boolean =>
  Boolean(url && isSameOrigin(url, serverUrl()));

// The system opens any address with whatever program claims it, so only web pages go through.
const openInBrowser = (url: string) => {
  if (url.startsWith("https://") || url.startsWith("http://")) {
    shell.openExternal(url);
  }
};

const loadApp = (window: BrowserWindow) => {
  window.loadURL(new URL("/inbox", serverUrl()).toString());
};

// Whether the taskbar or panel the tray sits in is dark. On Windows it has its own setting,
// apart from the apps' one.
const trayBarIsDark = () =>
  process.platform === "win32"
    ? nativeTheme.shouldUseDarkColorsForSystemIntegratedUI
    : nativeTheme.shouldUseDarkColors;

// The drops stay joined while something waits and part into a plain colon once the inbox is empty.
// The icon takes the bar's foreground colour: macOS tints the ink template itself, elsewhere
// a dark bar gets the paper copy.
const trayIcon = (waiting: boolean) => {
  const state = waiting ? "trayWaiting" : "trayIdle";
  const onDark = process.platform !== "darwin" && trayBarIsDark();
  const icon = nativeImage.createFromPath(
    appFile("static", `${state}${onDark ? "OnDark" : "Template"}.png`)
  );
  if (process.platform === "darwin") {
    icon.setTemplateImage(true);
  }
  return icon;
};

const updateBadge = (count: number) => {
  unreadCount = Math.max(0, count);
  app.setBadgeCount(unreadCount);
  if (tray) {
    const waiting = unreadCount > 0;
    if (waiting !== trayShowsWaiting) {
      trayShowsWaiting = waiting;
      tray.setImage(trayIcon(waiting));
    }
    if (process.platform === "darwin") {
      tray.setTitle(waiting ? String(unreadCount) : "");
    }
    tray.setToolTip(waiting ? `Re:bots (${unreadCount} waiting)` : "Re:bots");
  }
};

const createWindow = () => {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 720,
    minHeight: 480,
    title: "Re:bots",
    ...(process.platform === "darwin"
      ? {
          titleBarStyle: "hidden" as const,
          titleBarOverlay: { height: TITLE_BAR_HEIGHT },
          trafficLightPosition: WINDOW_BUTTONS,
        }
      : {}),
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0f0f0f" : "#f9f7ee",
    webPreferences: {
      preload: appFile("dist", "preload.js"),
      additionalArguments: [`--rebots-version=${app.getVersion()}`],
      contextIsolation: true,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    openInBrowser(url);
    return { action: "deny" };
  });

  // The window only shows the server and the setup page, wherever a link or the server leads.
  window.webContents.on("will-navigate", (event) => {
    if (!isAppFrame(event.url) && !isSetupFrame(event.url)) {
      event.preventDefault();
      openInBrowser(event.url);
    }
  });
  window.webContents.on("will-redirect", (event) => {
    if (event.isMainFrame && !isAppFrame(event.url)) {
      event.preventDefault();
      openInBrowser(event.url);
    }
  });

  window.on("page-title-updated", (_event, title) => {
    const count = Number(title.match(BADGE_FROM_TITLE)?.groups?.count ?? 0);
    updateBadge(count);
  });

  // Hide instead of closing so background polling and OS notifications keep running.
  window.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      window.hide();
    }
  });

  window.on("show", refreshTrayMenu);
  window.on("hide", refreshTrayMenu);

  window.on("closed", () => {
    mainWindow = null;
  });

  loadApp(window);
  return window;
};

const showWindow = () => {
  if (!mainWindow) {
    mainWindow = createWindow();
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
  if (process.platform === "darwin") {
    app.focus({ steal: true });
  }
};

const toggleWindow = () => {
  if (mainWindow?.isVisible() && mainWindow.isFocused()) {
    mainWindow.hide();
    return;
  }
  showWindow();
};

const openSetup = () => {
  showWindow();
  mainWindow?.loadFile(appFile("static", "setup.html"));
};

const installUpdate = () => {
  // The window only closes for good, and lets the installer in, once the app is quitting.
  isQuitting = true;
  restartToUpdate();
};

const buildTrayMenu = () => {
  const visible = Boolean(mainWindow?.isVisible());
  const login = app.getLoginItemSettings();
  return Menu.buildFromTemplate([
    {
      label: visible ? "Hide Re:bots" : "Open Re:bots",
      accelerator: SHOW_SHORTCUT,
      click: toggleWindow,
    },
    ...(readyUpdate
      ? [{ label: "Restart to update", click: installUpdate }]
      : []),
    { type: "separator" },
    {
      label: "Launch at login",
      type: "checkbox",
      checked: login.openAtLogin,
      click: (menuItem) => {
        app.setLoginItemSettings({ openAtLogin: menuItem.checked });
        refreshTrayMenu();
      },
    },
    {
      label: "Change server…",
      click: openSetup,
    },
    { type: "separator" },
    {
      label: "Quit Re:bots",
      accelerator: "CommandOrControl+Q",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
};

// Linux trays only show a prebuilt context menu, so rebuild it when its labels change.
const refreshTrayMenu = () => {
  if (process.platform === "linux") {
    tray?.setContextMenu(buildTrayMenu());
  }
};

const createTray = () => {
  trayShowsWaiting = unreadCount > 0;
  tray = new Tray(trayIcon(trayShowsWaiting));
  tray.setToolTip("Re:bots");
  nativeTheme.on("updated", () => {
    tray?.setImage(trayIcon(trayShowsWaiting));
  });
  if (process.platform === "linux") {
    refreshTrayMenu();
  } else {
    tray.on("click", toggleWindow);
    tray.on("right-click", () => {
      tray?.popUpContextMenu(buildTrayMenu());
    });
  }
};

const buildMenu = () => {
  const template: MenuItemConstructorOptions[] = [
    { role: "appMenu" },
    {
      label: "File",
      submenu: [
        {
          label: "Change server…",
          click: openSetup,
        },
        { type: "separator" },
        { role: "close" },
      ],
    },
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
};

const parseNotificationPayload = (
  value: unknown
): NotificationPayload | null => {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record: Record<string, unknown> = { ...value };
  const rawTitle = typeof record.title === "string" ? record.title.trim() : "";
  if (!rawTitle) {
    return null;
  }
  const rawBody = typeof record.body === "string" ? record.body.trim() : "";
  const rawId = typeof record.id === "string" ? record.id.trim() : "";
  return {
    title: rawTitle.slice(0, MAX_TITLE_LENGTH),
    body: rawBody.slice(0, MAX_BODY_LENGTH),
    ...(rawId ? { id: rawId.slice(0, MAX_ID_LENGTH) } : {}),
  };
};

/** Whether the system took it. Both macOS and Windows only say so afterwards. macOS refuses an app without a valid signature, but can take a notification it won't show when the app's are turned off. */
const showNativeNotification = (
  payload: NotificationPayload
): Promise<boolean> => {
  if (!Notification.isSupported()) {
    return Promise.resolve(false);
  }
  const notification = new Notification({
    title: payload.title,
    body: payload.body,
  });
  activeNotifications.add(notification);
  const cleanup = () => {
    activeNotifications.delete(notification);
  };
  notification.on("close", cleanup);
  notification.on("click", () => {
    cleanup();
    showWindow();
    if (payload.id) {
      mainWindow?.webContents.send("rebots:open-item", payload.id);
    }
  });
  const { promise, resolve } = Promise.withResolvers<boolean>();
  notification.on("show", () => {
    setTimeout(resolve, REFUSAL_DELAY_MS, true);
  });
  notification.on("failed", (_event, error) => {
    console.error("Notification refused", error);
    cleanup();
    resolve(false);
  });
  notification.show();
  return promise;
};

const launch = async () => {
  // Windows ties a notification to the installed app by this id. The installer puts it on the shortcut.
  app.setAppUserModelId(APP_ID);
  await app.whenReady();

  session.defaultSession.setPermissionRequestHandler(
    (_contents, permission, grant) => {
      grant(
        permission === "notifications" ||
          permission === "clipboard-sanitized-write"
      );
    }
  );

  ipcMain.handle("rebots:get-server", (event) =>
    isSetupFrame(event.senderFrame?.url) ? serverUrl() : null
  );
  ipcMain.handle("rebots:set-server", (event, value: unknown) => {
    if (!isSetupFrame(event.senderFrame?.url)) {
      return { ok: false, error: "Forbidden" };
    }
    if (typeof value !== "string") {
      return { ok: false, error: "Enter a URL" };
    }
    let parsed: URL;
    try {
      parsed = new URL(value.trim());
    } catch {
      return { ok: false, error: "That is not a valid URL" };
    }
    const isLocal =
      parsed.protocol === "http:" && parsed.hostname === "localhost";
    if (parsed.protocol !== "https:" && !isLocal) {
      return { ok: false, error: "Use an https:// address" };
    }
    writeConfig({ ...readConfig(), url: parsed.origin });
    if (mainWindow) {
      loadApp(mainWindow);
    }
    return { ok: true };
  });
  ipcMain.handle("rebots:notify", (event, value: unknown) => {
    if (!isAppFrame(event.senderFrame?.url)) {
      return false;
    }
    const payload = parseNotificationPayload(value);
    if (!payload) {
      return false;
    }
    return showNativeNotification(payload);
  });
  ipcMain.handle("rebots:get-notification-access", (event) =>
    isAppFrame(event.senderFrame?.url) ? getNotificationAccess() : null
  );
  ipcMain.handle("rebots:open-notification-settings", async (event) => {
    if (isAppFrame(event.senderFrame?.url)) {
      await openNotificationSettings();
    }
  });
  ipcMain.handle("rebots:get-update", (event) =>
    isAppFrame(event.senderFrame?.url) ? readyUpdate : null
  );
  ipcMain.handle("rebots:install-update", (event) => {
    if (readyUpdate && isAppFrame(event.senderFrame?.url)) {
      installUpdate();
    }
  });
  ipcMain.handle("rebots:set-crash-reports", (event, isOn: unknown) => {
    const config = readConfig();
    if (
      typeof isOn === "boolean" &&
      isOn !== config.crashReports &&
      isAppFrame(event.senderFrame?.url)
    ) {
      writeConfig({ ...config, crashReports: isOn });
    }
  });

  buildMenu();
  createTray();
  mainWindow = createWindow();
  globalShortcut.register(SHOW_SHORTCUT, showWindow);
  watchForUpdates((version) => {
    readyUpdate = version;
    refreshTrayMenu();
    mainWindow?.webContents.send("rebots:update-ready", version);
  });

  app.on("activate", showWindow);
  app.on("before-quit", () => {
    isQuitting = true;
  });
};

const start = async () => {
  // Another server's owner has not asked for our reports.
  const errors = watchErrors(
    () =>
      readConfig().crashReports !== false && serverUrl() === DEFAULT_SERVER_URL
  );
  try {
    await launch();
  } catch (error) {
    console.error("Re:bots failed to start", error);
    errors.captureException(error);
    await errors.shutdown(REPORT_DELAY_MS);
    app.exit(1);
  }
};

if (app.requestSingleInstanceLock()) {
  app.on("second-instance", showWindow);

  start();

  app.on("will-quit", () => {
    globalShortcut.unregisterAll();
  });

  app.on("window-all-closed", () => {
    if (isQuitting) {
      app.quit();
    }
  });
} else {
  app.quit();
}
