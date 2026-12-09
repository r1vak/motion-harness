import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

function parseArgs(argv) {
  const args = {
    framesDir: "",
    out: "contact_sheet.png",
    chrome: process.env.CHROME_PATH || "",
  };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--chrome" && argv[i + 1]) args.chrome = argv[++i];
    else if (!a.startsWith("--")) pos.push(a);
  }
  if (pos[0]) args.framesDir = pos[0];
  if (pos[1]) args.out = pos[1];
  return args;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.framesDir) {
    throw new Error("Usage: node harness/stitch_sheet.mjs <frames_dir> <out_png> [--chrome <path>]");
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
    ...(opts.chrome ? { executablePath: opts.chrome } : {}),
  });

  try {
    const sheetPage = await browser.newPage();
    const cellW = 540;
    const cellH = 304; // 16:9 proportional cell
    const pad = 16;
    const headerH = 28;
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
          ctx.fillText(`#${i + 1}  t = ${frames[i].t.toFixed(3)}`, x + 10, y + 18);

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
