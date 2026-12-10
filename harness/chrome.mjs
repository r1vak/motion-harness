import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const SYSTEM_CHROME_CANDIDATES = [
  // macOS
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  // Linux
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/snap/bin/chromium",
  "/usr/bin/microsoft-edge",
  // Windows
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

export async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch (err) {
    if (err?.code !== "ERR_MODULE_NOT_FOUND") throw err;
  }

  // Fallback for global skill installs running inside a project with local node_modules
  try {
    const cwdReq = createRequire(path.join(process.cwd(), "package.json"));
    const resolved = cwdReq.resolve("playwright");
    return await import(pathToFileURL(resolved).href);
  } catch {
    throw new Error(
      'Playwright package not found. Install it in your project with: npm install -D playwright'
    );
  }
}

export function resolveChromePath(explicitPath, chromium) {
  const manual = (explicitPath || "").trim();
  if (manual) {
    if (!fs.existsSync(manual)) {
      throw new Error(`Chrome executable not found at: ${manual}`);
    }
    return manual;
  }

  try {
    const pwPath = chromium?.executablePath?.();
    if (pwPath && fs.existsSync(pwPath)) {
      return pwPath;
    }
  } catch {
    // Fall through to system Chrome candidates
  }

  for (const candidate of SYSTEM_CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'No Chrome/Chromium executable found. Run "npx playwright install chromium" or set CHROME_PATH / pass --chrome <path>.'
  );
}

export function requireArgValue(flag, argv, index) {
  const val = argv[index + 1];
  if (val === undefined || val.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }
  return val;
}

export function parsePositiveNumber(flag, argv, index, { integer = false } = {}) {
  const raw = requireArgValue(flag, argv, index);
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0 || (integer && !Number.isInteger(num))) {
    throw new Error(
      `Invalid value for ${flag}: "${raw}" (expected a positive ${integer ? "integer" : "number"})`
    );
  }
  return num;
}
