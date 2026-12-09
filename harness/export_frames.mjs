import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

function parseArgs(argv) {
  const args = {
    input: "harness/template.html",
    outDir: "frames",
    fps: 60,
    duration: 6.0,
    width: 1080,
    height: 1350,
    chrome: process.env.CHROME_PATH || "",
    loop: false,
    dpr: 1,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out-dir" && argv[i + 1]) args.outDir = argv[++i];
    else if (a === "--fps" && argv[i + 1]) args.fps = Number(argv[++i]);
    else if (a === "--duration" && argv[i + 1]) args.duration = Number(argv[++i]);
    else if (a === "--width" && argv[i + 1]) args.width = Number(argv[++i]);
    else if (a === "--height" && argv[i + 1]) args.height = Number(argv[++i]);
    else if (a === "--chrome" && argv[i + 1]) args.chrome = argv[++i];
    else if (a === "--dpr" && argv[i + 1]) args.dpr = Number(argv[++i]);
    else if (a === "--loop") args.loop = true;
    else if (!a.startsWith("--")) args.input = a;
  }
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
  const targetUrl = toTargetUrl(opts.input);
  const totalFrames = Math.max(1, Math.round(opts.fps * opts.duration));
  const outDir = path.resolve(process.cwd(), opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    ...(opts.chrome ? { executablePath: opts.chrome } : {}),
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
