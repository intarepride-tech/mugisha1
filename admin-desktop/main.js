// Zao Deal Admin — Windows desktop app.
// Opens the live admin panel (https://zaodealfarmer.pages.dev/stock) in its
// own window. Because it loads the live site, every website update shows up
// here automatically; the app only needs reinstalling if this file changes.

const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("path");

const ADMIN_URL = "https://zaodealfarmer.pages.dev/stock";
const ALLOWED_HOST = "zaodealfarmer.pages.dev";

let win;

function isAllowed(url) {
  try {
    return new URL(url).host === ALLOWED_HOST;
  } catch {
    return false;
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: "Zao Deal Admin",
    backgroundColor: "#0b141a",
    icon: path.join(__dirname, "build", "icon.ico"),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);
  win.loadURL(ADMIN_URL);

  // Keep the window title fixed instead of showing the page title.
  win.on("page-title-updated", (event) => event.preventDefault());

  // Only the admin site may load inside the app window.
  win.webContents.on("will-navigate", (event, url) => {
    if (!isAllowed(url)) {
      event.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });

  // Pop-ups: blank windows (used for printing) open inside the app,
  // ordinary web links (WhatsApp etc.) open in the normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url || url === "about:blank" || isAllowed(url)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          autoHideMenuBar: true,
          icon: path.join(__dirname, "build", "icon.ico"),
        },
      };
    }
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  // No internet: show a friendly page with a "Try again" button.
  win.webContents.on("did-fail-load", (_e, code, _desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3 /* aborted */ && isAllowed(url)) {
      win.loadFile(path.join(__dirname, "offline.html"));
    }
  });

  // F5 / Ctrl+R reload, Ctrl+P print, Ctrl +/- zoom.
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    const key = input.key.toLowerCase();
    if (key === "f5" || (input.control && key === "r")) {
      event.preventDefault();
      win.loadURL(ADMIN_URL);
    } else if (input.control && key === "p") {
      event.preventDefault();
      win.webContents.print();
    } else if (input.control && (key === "=" || key === "+")) {
      event.preventDefault();
      win.webContents.setZoomLevel(win.webContents.getZoomLevel() + 0.5);
    } else if (input.control && key === "-") {
      event.preventDefault();
      win.webContents.setZoomLevel(win.webContents.getZoomLevel() - 0.5);
    } else if (input.control && key === "0") {
      event.preventDefault();
      win.webContents.setZoomLevel(0);
    }
  });
}

// Only one copy of the app at a time.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(createWindow);
  app.on("window-all-closed", () => app.quit());
}
