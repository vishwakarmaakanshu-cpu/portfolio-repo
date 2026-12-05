import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const tools = path.join(process.env.TEMP || os.tmpdir(), 'reel-tools', 'node_modules', 'puppeteer-core', 'package.json');
const require = createRequire(tools);
const puppeteer = require('puppeteer-core');
const ffmpeg = require('ffmpeg-static');

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlPath = path.join(root, 'pricing-portrait.html');
const outPath = path.join(root, 'public', 'videos', 'pricing-portrait.mp4');
const frameDir = path.join(os.tmpdir(), 'pricing-portrait-frames');
const width = 720;
const height = 1280;
const fps = 12;
const seconds = 15;
const total = fps * seconds;

function run(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${path.basename(bin)} exited ${code}`))));
  });
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  defaultViewport: { width, height, deviceScaleFactor: 1 },
  args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']
});
const page = await browser.newPage();
await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle0', timeout: 120000 });
await page.waitForFunction('window.__reelReady === true', { timeout: 30000 });
try {
  await page.evaluate(() => document.fonts.ready);
} catch { /* system fonts still render the frame */ }

fs.rmSync(frameDir, { recursive: true, force: true });
fs.mkdirSync(frameDir, { recursive: true });
const preview = (process.env.FRAME_TIMES || '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)
  .map(Number)
  .filter((value) => Number.isFinite(value));
const frames = preview.length ? preview.map((time, index) => ({ index, time })) : Array.from({ length: total }, (_, index) => ({ index, time: index / fps }));
const started = Date.now();
for (const frame of frames) {
  await page.evaluate((time) => window.setReelTime(time), frame.time);
  await page.screenshot({
    path: path.join(frameDir, `frame_${String(frame.index).padStart(4, '0')}.jpg`),
    type: 'jpeg',
    quality: 86,
    clip: { x: 0, y: 0, width, height },
    captureBeyondViewport: false
  });
  if (frame.index % 24 === 0) console.log(`frame ${frame.index}/${frames.length} ${((Date.now() - started) / 1000).toFixed(1)}s`);
}
if (preview.length) {
  await browser.close();
  console.log('PREVIEW', frameDir);
  process.exit(0);
}
await browser.close();
console.log('encoding');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
await run(ffmpeg, [
  '-y',
  '-framerate', String(fps),
  '-i', path.join(frameDir, 'frame_%04d.jpg'),
  '-c:v', 'libx264',
  '-pix_fmt', 'yuv420p',
  '-profile:v', 'high',
  '-crf', '20',
  '-preset', 'veryfast',
  '-movflags', '+faststart',
  '-an',
  outPath
]);
fs.rmSync(frameDir, { recursive: true, force: true });
console.log('WROTE', outPath);
