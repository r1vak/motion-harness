import fs from "node:fs";
import path from "node:path";
import { loadPlaywright, requireArgValue, resolveChromePath } from "./chrome.mjs";

function parseArgs(argv) {
  const args = {
    framesDir: "",
    out: "contact_sheet.png",
    chrome: process.env.CHROME_PATH || "",
    checkOnly: false,
  };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--chrome") {
      args.chrome = requireArgValue(a, argv, i);
      i++;
    } else if (a === "--check") {
      args.checkOnly = true;
    } else if (a.startsWith("--")) {
      throw new Error(`Unknown option: ${a}`);
    } else {
      pos.push(a);
    }
  }
  if (pos[0]) args.framesDir = pos[0];
  if (pos[1]) args.out = pos[1];
  return args;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { chromium } = await loadPlaywright();
  const executablePath = resolveChromePath(opts.chrome, chromium);

  if (opts.checkOnly) {
    console.log(`Playwright + Chrome ready: ${executablePath}`);
    return;
  }

  if (!opts.framesDir) {
    throw new Error("Usage: node stitch_sheet.mjs <frames_dir> <out_png> [--chrome <path>]");
  }
  const absDir = path.resolve(process.cwd(), opts.framesDir);
  const files = fs
    .readdirSync(absDir)
    .filter((f) => f.toLowerCase().endsWith(".png"))
    .sort()
    .slice(0, 9);

  if (files.length !== 9) {
    throw new Error(`Expected 9 PNG frames in ${absDir}, found ${files.length}`);
  }

  const timestamps = [0.0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0];
  const framesBase64 = files.map((f, idx) => {
    const buf = fs.readFileSync(path.join(absDir, f));
    return {
      t: timestamps[idx],
      dataUrl: `data:image/png;base64,${buf.toString("base64")}`,
    };
  });

  const browser = await chromium.launch({
    headless: true,
    executablePath,
  });

  try {
    const sheetPage = await browser.newPage();
    await sheetPage.setContent(`
      <html><body style="margin:0;background:#090B10;font-family:ui-monospace,monospace;">
        <canvas id="c"></canvas>
      </body></html>
    `);

    const { totalW, totalH } = await sheetPage.evaluate(async ({ frames }) => {
      const imgs = await Promise.all(
        frames.map(
          (f, idx) =>
            new Promise((resolve, reject) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = () => reject(new Error(`Failed to decode frame ${idx + 1}`));
              img.src = f.dataUrl;
            })
        )
      );

      const refW = imgs[0].naturalWidth || 1920;
      const refH = imgs[0].naturalHeight || 1080;
      const cellW = 540;
      const cellH = Math.max(1, Math.round((refH / refW) * cellW));
      const pad = 16;
      const headerH = 28;
      const cols = 3;
      const rows = 3;
      const totalW = cols * cellW + (cols + 1) * pad;
      const totalH = rows * (cellH + headerH) + (rows + 1) * pad;

      const c = document.getElementById("c");
      c.width = totalW;
      c.height = totalH;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#090B10";
      ctx.fillRect(0, 0, c.width, c.height);

      for (let i = 0; i < imgs.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = pad + col * (cellW + pad);
        const y = pad + row * (cellH + headerH + pad);

        ctx.fillStyle = "#1E293B";
        ctx.fillRect(x, y, cellW, headerH);
        ctx.fillStyle = "#E2E8F0";
        ctx.font = "bold 13px ui-monospace, monospace";
        ctx.fillText(`#${i + 1}  t = ${frames[i].t.toFixed(3)}`, x + 10, y + 18);

        ctx.drawImage(imgs[i], x, y + headerH, cellW, cellH);
        ctx.strokeStyle = "#334155";
        ctx.strokeRect(x, y, cellW, cellH + headerH);
      }

      return { totalW, totalH };
    }, { frames: framesBase64 });

    await sheetPage.setViewportSize({ width: totalW, height: totalH });
    const outPath = path.resolve(process.cwd(), opts.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    await sheetPage.screenshot({ path: outPath, type: "png" });
    console.log(`Saved stitched 3x3 contact sheet: ${outPath} (${totalW}x${totalH})`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
