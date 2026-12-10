import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  loadPlaywright,
  parsePositiveNumber,
  requireArgValue,
  resolveChromePath,
} from "./chrome.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveDefaultTemplate() {
  const cwdTemplate = path.resolve(process.cwd(), "harness/template.html");
  if (fs.existsSync(cwdTemplate)) return cwdTemplate;
  const skillAssetTemplate = path.resolve(__dirname, "../assets/template.html");
  if (fs.existsSync(skillAssetTemplate)) return skillAssetTemplate;
  return "harness/template.html";
}

function parseArgs(argv) {
  const args = {
    input: "",
    outDir: "frames",
    fps: 60,
    duration: 6.0,
    width: 1080,
    height: 1350,
    chrome: process.env.CHROME_PATH || "",
    loop: false,
    dpr: 1,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      args.help = true;
    } else if (a === "--out-dir") {
      args.outDir = requireArgValue(a, argv, i);
      i++;
    } else if (a === "--fps") {
      args.fps = parsePositiveNumber(a, argv, i);
      i++;
    } else if (a === "--duration") {
      args.duration = parsePositiveNumber(a, argv, i);
      i++;
    } else if (a === "--width") {
      args.width = parsePositiveNumber(a, argv, i, { integer: true });
      i++;
    } else if (a === "--height") {
      args.height = parsePositiveNumber(a, argv, i, { integer: true });
      i++;
    } else if (a === "--chrome") {
      args.chrome = requireArgValue(a, argv, i);
      i++;
    } else if (a === "--dpr") {
      args.dpr = parsePositiveNumber(a, argv, i);
      i++;
    } else if (a === "--loop") {
      args.loop = true;
    } else if (a.startsWith("--")) {
      throw new Error(`Unknown option: ${a}`);
    } else {
      args.input = a;
    }
  }
  if (!args.input) args.input = resolveDefaultTemplate();
  return args;
}

function toTargetUrl(input) {
  if (/^https?:\/\//i.test(input)) {
    const u = new URL(input);
    u.searchParams.set("export", "1");
    return u.toString();
  }
  const abs = path.resolve(process.cwd(), input);
  if (!fs.existsSync(abs)) {
    throw new Error(`Scene file not found: ${abs}`);
  }
  const u = pathToFileURL(abs);
  u.searchParams.set("export", "1");
  return u.toString();
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      "Usage: node export_frames.mjs [scene.html|url] [--out-dir frames] [--fps 60] [--duration 6.0] [--width 1080] [--height 1350] [--dpr 1] [--loop] [--chrome <path>]"
    );
    return;
  }

  const targetUrl = toTargetUrl(opts.input);
  const totalFrames = Math.max(1, Math.round(opts.fps * opts.duration));
  const outDir = path.resolve(process.cwd(), opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const { chromium } = await loadPlaywright();
  const executablePath = resolveChromePath(opts.chrome, chromium);
  const browser = await chromium.launch({
    headless: true,
    executablePath,
  });
  const errors = [];
  try {
    const page = await browser.newPage({
      viewport: { width: opts.width, height: opts.height },
      deviceScaleFactor: opts.dpr,
    });
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });
    await page.goto(targetUrl, { waitUntil: "networkidle" });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    });
    await page.waitForFunction(
      () => typeof window.renderAt === "function" && window.__SCENE_READY__ !== false,
      { timeout: 20000 }
    );
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    });

    for (let i = 0; i < totalFrames; i++) {
      const t = totalFrames === 1 ? 0 : opts.loop ? i / totalFrames : i / (totalFrames - 1);
      await page.evaluate(
        (val) =>
          new Promise((resolve) => {
            window.renderAt(val);
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          }),
        t
      );
      const frameName = `frame_${String(i).padStart(4, "0")}.png`;
      await page.screenshot({ path: path.join(outDir, frameName), type: "png" });
      if ((i + 1) % 60 === 0 || i + 1 === totalFrames) {
        console.log(`Rendered ${i + 1}/${totalFrames} frames`);
      }
    }
    console.log(`Exported ${totalFrames} PNG frames to ${outDir}`);
    if (errors.length > 0) {
      console.error("Browser errors detected:\n" + errors.join("\n"));
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
