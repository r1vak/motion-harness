import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

function parseArgs(argv) {
  const args = {
    input: "harness/template.html",
    out: "contact_sheet.png",
    width: 1080,
    height: 1350,
    chrome: process.env.CHROME_PATH || "",
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out" && argv[i + 1]) args.out = argv[++i];
    else if (a === "--width" && argv[i + 1]) args.width = Number(argv[++i]);
    else if (a === "--height" && argv[i + 1]) args.height = Number(argv[++i]);
    else if (a === "--chrome" && argv[i + 1]) args.chrome = argv[++i];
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
  const timestamps = [0.0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0];

  const browser = await chromium.launch({
    headless: true,
    ...(opts.chrome ? { executablePath: opts.chrome } : {}),
  });
  const errors = [];

  try {
    const page = await browser.newPage({
      viewport: { width: opts.width, height: opts.height },
      deviceScaleFactor: 1,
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

    const framesBase64 = [];
    for (const t of timestamps) {
      await page.evaluate(
        (val) =>
          new Promise((resolve) => {
            window.renderAt(val);
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          }),
        t
      );
      const buf = await page.screenshot({ type: "png" });
      framesBase64.push({ t, dataUrl: `data:image/png;base64,${buf.toString("base64")}` });
    }

    // Composite 3x3 labeled grid on an offscreen canvas page (zero native image deps)
    const sheetPage = await browser.newPage();
    const cellW = 360;
    const cellH = Math.round((opts.height / opts.width) * cellW);
    const pad = 14;
    const headerH = 26;
    const cols = 3;
    const rows = 3;
    const totalW = cols * cellW + (cols + 1) * pad;
    const totalH = rows * (cellH + headerH) + (rows + 1) * pad;
    await sheetPage.setViewportSize({ width: totalW, height: totalH });

    await sheetPage.setContent(`
      <html><body style="margin:0;background:#090B10;font-family:ui-monospace,monospace;">
        <canvas id="c" width="${totalW}" height="${totalH}"></canvas>
      </body></html>
    `);

    await sheetPage.evaluate(
      async ({ frames, cellW, cellH, pad, headerH, cols }) => {
        const c = document.getElementById("c");
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#090B10";
        ctx.fillRect(0, 0, c.width, c.height);

        for (let i = 0; i < frames.length; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = pad + col * (cellW + pad);
          const y = pad + row * (cellH + headerH + pad);

          ctx.fillStyle = "#1E293B";
          ctx.fillRect(x, y, cellW, headerH);
          ctx.fillStyle = "#E2E8F0";
          ctx.font = "bold 13px ui-monospace, monospace";
          ctx.fillText(`#${i + 1}  t = ${frames[i].t.toFixed(3)}`, x + 10, y + 17);

          const img = new Image();
          img.src = frames[i].dataUrl;
          await new Promise((res) => (img.onload = res));
          ctx.drawImage(img, x, y + headerH, cellW, cellH);
          ctx.strokeStyle = "#334155";
          ctx.strokeRect(x, y, cellW, cellH + headerH);
        }
      },
      { frames: framesBase64, cellW, cellH, pad, headerH, cols }
    );

    const outPath = path.resolve(process.cwd(), opts.out);
    await sheetPage.screenshot({ path: outPath, type: "png" });
    console.log(`Saved 3x3 contact sheet: ${outPath} (${totalW}x${totalH})`);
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
