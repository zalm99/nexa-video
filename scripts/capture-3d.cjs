/**
 * Rekam klip 3D (1080×1920, 30 fps) dari web app Kantor NEXA (web/kantor) untuk dipakai di episode.
 *   node scripts/capture-3d.cjs <shots.json> <folder-output> [nama-shot ...]
 * Contoh: node scripts/capture-3d.cjs episodes/002-upgrade-3d.shots.json public/clips/002
 *
 * Tiap shot: mode (siang|sunset|malam), seconds, cam (dua keyframe {p,t} + fov),
 * people (status & lokasi per karakter), tp (posisi bebas, mis. di dalam kolam).
 */
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "web/kantor");
const THREE_DIR = path.join(ROOT, "node_modules/three");
const FPS = 30;

const [shotsFile, outDir, ...only] = process.argv.slice(2);
if (!shotsFile || !outDir) {
  console.error("Pakai: node scripts/capture-3d.cjs <shots.json> <folder-output> [nama-shot ...]");
  process.exit(1);
}
const shots = JSON.parse(fs.readFileSync(shotsFile, "utf8"));
fs.mkdirSync(outDir, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "application/javascript", ".glb": "model/gltf-binary" };
const server = http.createServer((req, res) => {
  const f = path.join(WEB, decodeURIComponent(req.url.split("?")[0]));
  if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const [name, shot] of Object.entries(shots)) {
    if (only.length && !only.includes(name)) continue;
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => console.error("  ! " + e.message));
    // three.js dari node_modules (versi sama dengan CDN), font Google boleh gagal
    await page.route("https://cdn.jsdelivr.net/npm/three@0.147.0/**", (r) =>
      r.fulfill({ path: path.join(THREE_DIR, r.request().url().split("three@0.147.0/")[1]), contentType: "application/javascript" }),
    );
    await page.goto(`http://localhost:${port}/index.html?cap`);
    await page.waitForFunction(() => window.__cap, null, { timeout: 60000 });
    await page.evaluate(() => window.__cap.ready);
    await page.evaluate(async () => document.fonts && (await document.fonts.ready));
    await page.evaluate((s) => {
      const c = window.__cap;
      c.mode(s.mode);
      c.set(s.people || {});
      c.labels(s.labels || null);
      if (s.cat) c.cat(s.cat);
      for (const [id, base] of Object.entries(s.float || {})) c.float(id, base);
      if (s.surf) c.surf(s.surf);
      for (const [id, name] of Object.entries(s.anim || {})) c.anim(id, name);
      for (const [id, v] of Object.entries(s.tp || {})) c.tp(id, v[0], v[1], v[2], v[3] || 0);
      window.__shot = s;
      window.__camAt = (k) => {
        const [a, b] = s.cam.keys;
        const e = k * k * (3 - 2 * k);
        const mix = (x, y) => x.map((v, i) => v + (y[i] - v) * e);
        c.cam(mix(a.p, b.p), mix(a.t, b.t), s.cam.fov || 50);
      };
      window.__camAt(0);
      for (let i = 0; i < 45; i++) c.step(1 / 30); // animasi & label tenang dulu
    }, shot);
    const tmp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), `cap-${name}-`));
    const n = Math.round(shot.seconds * FPS);
    process.stdout.write(`  ● ${name} (${n} frame) `);
    for (let i = 0; i < n; i++) {
      await page.evaluate((k) => {
        window.__camAt(k);
        window.__cap.step(1 / 30);
      }, i / Math.max(1, n - 1));
      await page.screenshot({ path: path.join(tmp, `${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 92 });
      if (i % 30 === 0) process.stdout.write(".");
    }
    const out = path.join(outDir, `${name}.mp4`);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(tmp, "%04d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "slow", out]);
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(` → ${path.relative(ROOT, out)}`);
    await page.close();
  }
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
