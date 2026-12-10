import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { resolveChromePath } from "../harness/chrome.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "oled_seq");
const CHROME_PATH = process.env.CHROME_PATH || "";
const TOTAL_FRAMES = 255;
const W = 1280;
const H = 640;

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const executablePath = resolveChromePath(CHROME_PATH, chromium);
  const browser = await chromium.launch({
    headless: true,
    executablePath,
  });

  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(`
      <html><body style="margin:0;background:#04060A;">
        <canvas id="oled" width="${W}" height="${H}"></canvas>
        <script>
          window.drawOledFrame = function(frameIdx) {
            // frameIdx is 1..255 (30fps, 8.5s)
            const c = document.getElementById('oled');
            const ctx = c.getContext('2d');
            const W = ${W}, H = ${H};
            const t = (frameIdx - 1) / ${TOTAL_FRAMES - 1};

            // Deep OLED pure obsidian ground so only lit traces bloom under AgX + Fog Glow
            ctx.fillStyle = '#030508';
            ctx.fillRect(0, 0, W, H);

            // Subtle hairline calibration grid
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
            ctx.lineWidth = 1.5;
            for (let x = 80; x < W; x += 80) {
              ctx.beginPath(); ctx.moveTo(x, 120); ctx.lineTo(x, H - 110); ctx.stroke();
            }
            for (let y = 160; y <= H - 120; y += 90) {
              ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(W - 64, y); ctx.stroke();
            }

            // State timeline:
            // f 1..103: Standby + Encoder rotation rising Freq 42.0 -> 88.4 Hz (Shot 1 top sweep + Shot 2 orbit)
            // f 104..118: Tactile Orange Button press flash & ACTIVE transition (Shot 3 tactile push-in)
            // f 119..255: Live dual-trace oscilloscope + 20-band spectrum analyzer (Shot 4 low flyby + Shot 5 hero)
            const trigMix = frameIdx < 104 ? 0 : Math.min(1, (frameIdx - 104) / 8);
            const flash = frameIdx >= 104 && frameIdx <= 120 ? Math.sin(((frameIdx - 104) / 16) * Math.PI) : 0;

            const rotU = Math.min(1, Math.max(0, (frameIdx - 28) / 72));
            const rotEase = 1 - Math.pow(1 - rotU, 3);
            const freq = 42.0 + rotEase * 46.4;
            const gain = trigMix > 0.5 ? '+4.2 dB' : '-12.0 dB';

            // Top bar UI
            ctx.font = '700 28px "SF Mono", ui-monospace, Menlo, monospace';
            ctx.fillStyle = '#E2E8F0';
            ctx.fillText('R1-01', 64, 72);

            const statusColor = trigMix > 0.5 ? '#FF5A26' : '#38BDF8';
            ctx.fillStyle = statusColor;
            ctx.beginPath();
            ctx.arc(210, 62, 7, 0, Math.PI * 2);
            ctx.fill();

            ctx.font = '600 22px "SF Mono", ui-monospace, Menlo, monospace';
            ctx.fillStyle = statusColor;
            ctx.fillText(trigMix > 0.5 ? 'ACTIVE · 96 KHZ' : 'STANDBY · CAL', 232, 71);

            ctx.textAlign = 'right';
            ctx.font = '700 32px "SF Mono", ui-monospace, Menlo, monospace';
            ctx.fillStyle = '#F8FAFC';
            ctx.fillText(freq.toFixed(1) + ' Hz', W - 64, 73);
            ctx.textAlign = 'left';

            // Brief crisp activation pulse border on button trigger
            if (flash > 0.01) {
              ctx.strokeStyle = 'rgba(255, 90, 38, ' + (0.75 * flash).toFixed(3) + ')';
              ctx.lineWidth = 4;
              ctx.strokeRect(20, 20, W - 40, H - 40);
            }

            // Dual Oscilloscope Waveform (center-left region)
            const waveX0 = 64, waveW = 730, waveMidY = 315;
            const ampBase = 34 + rotEase * 24 + trigMix * 52;
            const phaseTime = frameIdx * 0.145;

            // Secondary cyan shadow trace
            ctx.beginPath();
            for (let i = 0; i <= 140; i++) {
              const u = i / 140;
              const x = waveX0 + u * waveW;
              const env = Math.sin(u * Math.PI);
              const y = waveMidY +
                (Math.sin(u * 13.0 - phaseTime * 1.15) * 0.65 +
                 Math.sin(u * 23.0 + phaseTime * 0.7) * 0.35) * ampBase * 0.78 * env;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = trigMix > 0.4 ? 'rgba(56, 189, 248, 0.85)' : 'rgba(92, 212, 255, 0.75)';
            ctx.lineWidth = 4.5;
            ctx.stroke();

            // Primary bright waveform trace
            ctx.beginPath();
            for (let i = 0; i <= 160; i++) {
              const u = i / 160;
              const x = waveX0 + u * waveW;
              const env = Math.pow(Math.sin(u * Math.PI), 0.75);
              const harmonic = Math.sin(u * (9.0 + rotEase * 4.0) + phaseTime) * 0.72 +
                               Math.cos(u * 19.0 - phaseTime * 1.4) * 0.28;
              const y = waveMidY + harmonic * ampBase * env;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = trigMix > 0.5 ? '#FF6B35' : '#7EE0FF';
            ctx.lineWidth = 6.5;
            ctx.stroke();

            // Right-side 20-band live Spectrum Analyzer
            const specX0 = 838;
            const barW = 12;
            const barGap = 7;
            const specBaseY = 468;
            const specMaxH = 310;
            const bars = 20;
            for (let b = 0; b < bars; b++) {
              const norm = b / (bars - 1);
              const idleLvl = 0.14 + 0.10 * Math.sin(frameIdx * 0.10 + b * 0.55);
              const activeLvl =
                0.28 +
                0.56 * Math.abs(Math.sin(frameIdx * 0.18 + b * 0.48)) * (1.0 - 0.32 * norm) +
                0.18 * Math.sin(frameIdx * 0.31 - b * 0.9);
              const lvl = Math.min(0.98, Math.max(0.08, idleLvl * (1 - trigMix) + activeLvl * trigMix));
              const bh = lvl * specMaxH;
              const bx = specX0 + b * (barW + barGap);
              const by = specBaseY - bh;

              // Bar gradient orange -> cyan in active mode
              const isPeak = lvl > 0.72 && trigMix > 0.5;
              ctx.fillStyle = isPeak ? '#FF5A26' : (trigMix > 0.5 ? '#38BDF8' : '#3B82A6');
              ctx.fillRect(bx, by, barW, bh);
              if (isPeak) {
                ctx.fillStyle = '#FFD3C2';
                ctx.fillRect(bx, by - 6, barW, 4);
              }
            }

            // Bottom calibration telemetry strip
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(64, H - 94, W - 128, 2);

            ctx.font = '600 22px "SF Mono", ui-monospace, Menlo, monospace';
            ctx.fillStyle = '#94A3B8';
            ctx.fillText('GAIN ' + gain, 64, H - 46);
            ctx.fillText('DRIVE ' + Math.round(28 + rotEase * 56) + '%', 340, H - 46);
            ctx.textAlign = 'right';
            ctx.fillStyle = trigMix > 0.5 ? '#FF6B35' : '#94A3B8';
            ctx.fillText('OUT  ' + (trigMix > 0.5 ? '-1.4 LUFS' : 'MUTED'), W - 64, H - 46);
            ctx.textAlign = 'left';

            return c.toDataURL('image/png');
          };
        </script>
      </body></html>
    `);

    for (let f = 1; f <= TOTAL_FRAMES; f++) {
      const dataUrl = await page.evaluate((idx) => window.drawOledFrame(idx), f);
      const b64 = dataUrl.split(",")[1];
      const outPath = path.join(OUT_DIR, `oled_${String(f).padStart(4, "0")}.png`);
      fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
    }
    console.log(`Generated ${TOTAL_FRAMES} live OLED PNG frames in ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
