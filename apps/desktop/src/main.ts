import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  BrowserWindow,
  Menu,
  app,
  globalShortcut,
  ipcMain,
  session,
  shell,
} from "electron";
import type { MenuItemConstructorOptions } from "electron";

const SHOW_SHORTCUT = "CommandOrControl+Shift+O";
const BADGE_FROM_TITLE = /^\((?<count>\d+)\)/u;

interface Config {
  url?: string;
}

const configPath = () => path.join(app.getPath("userData"), "config.json");

const appFile = (...segments: string[]) =>
  path.join(app.getAppPath(), ...segments);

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

const serverUrl = (): string | null => {
  const fromEnv = process.env.OPENLOOPS_URL;
  return fromEnv || readConfig().url || null;
};

let mainWindow: BrowserWindow | null = null;

const isSameOrigin = (target: string, base: string) => {
  try {
    return new URL(target).origin === new URL(base).origin;
  } catch {
    return false;
  }
};

const loadApp = (window: BrowserWindow) => {
  const url = serverUrl();
  if (url) {
    window.loadURL(new URL("/inbox", url).toString());
  } else {
    window.loadFile(appFile("static", "setup.html"));
  }
};

const createWindow = () => {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 720,
    minHeight: 480,
    title: "OpenLoops",
    backgroundColor: "#0a0a0a",
    webPreferences: {
      preload: appFile("dist", "preload.js"),
      contextIsolation: true,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  window.webContents.on("will-navigate", (event, url) => {
    const base = serverUrl();
    if (base && !isSameOrigin(url, base) && !url.startsWith("file://")) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  window.on("page-title-updated", (_event, title) => {
    const count = Number(title.match(BADGE_FROM_TITLE)?.groups?.count ?? 0);
    app.setBadgeCount(count);
  });

  window.on("closed", () => {
    mainWindow = null;
  });

  loadApp(window);
  return window;
};

const showWindow = () => {
  if (!mainWindow) {
    mainWindow = createWindow();
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
};

const buildMenu = () => {
  const template: MenuItemConstructorOptions[] = [
    { role: "appMenu" },
    {
      label: "File",
      submenu: [
        {
          label: "Change server…",
          click: () => mainWindow?.loadFile(appFile("static", "setup.html")),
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

const launch = async () => {
  await app.whenReady();

  session.defaultSession.setPermissionRequestHandler(
    (_contents, permission, grant) => {
      grant(
        permission === "notifications" ||
          permission === "clipboard-sanitized-write"
      );
    }
  );

  ipcMain.handle("openloops:get-server", () => serverUrl());
  ipcMain.handle("openloops:set-server", (_event, value: unknown) => {
    if (typeof value !== "string") {
      return { ok: false, error: "Enter a URL" };
    }
    let parsed: URL;
    try {
      parsed = new URL(value.trim());
    } catch {
      return { ok: false, error: "That is not a valid URL" };
    }
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
      return { ok: false, error: "Use an https:// address" };
    }
    writeConfig({ ...readConfig(), url: parsed.origin });
    if (mainWindow) {
      loadApp(mainWindow);
    }
    return { ok: true };
  });

  buildMenu();
  mainWindow = createWindow();
  globalShortcut.register(SHOW_SHORTCUT, showWindow);

  app.on("activate", showWindow);
};

const start = async () => {
  try {
    await launch();
  } catch (error) {
    console.error("OpenLoops failed to start", error);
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
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
} else {
  app.quit();
}
