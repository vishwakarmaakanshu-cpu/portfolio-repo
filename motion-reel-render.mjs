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
const ffprobe = require('ffprobe-static').path;

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const htmlPath = path.join(root, 'motion-reel.html');
const outPath = path.join(root, 'motion-reel.mp4');
const proofDir = path.join(os.tmpdir(), 'akanshu-reel-proof');
const frameDir = path.join(os.tmpdir(), 'akanshu-reel-frames');
const proof = process.argv.includes('--proof');
const proofTimes = [2, 8, 9.6, 12, 20, 26, 36];

function run(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${bin} exited ${code}`))));
  });
}

async function launch() {
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: true,
    defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
    args: [
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--disable-features=Translate',
      '--font-render-hinting=none',
      '--allow-file-access-from-files'
    ]
  });
  const page = await browser.newPage();
  const url = pathToFileURL(htmlPath).href + '?render=1';
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForFunction('window.__reelReady === true', { timeout: 60000 });
  const fontsOk = await page.evaluate(() => document.fonts.check('700 80px "Space Grotesk"') && document.fonts.check('500 28px "DM Sans"'));
  if (!fontsOk) throw new Error('Google fonts did not load');
  const images = await page.evaluate(() => [...document.images].map((img) => ({ src: img.src, w: img.naturalWidth, h: img.naturalHeight })));
  const broken = images.filter((img) => !img.w);
  if (broken.length) throw new Error('Broken images: ' + broken.map((img) => img.src).join(', '));
  return { browser, page };
}

async function shot(page, file) {
  await page.screenshot({
    path: file,
    type: 'jpeg',
    quality: 90,
    clip: { x: 0, y: 0, width: 1920, height: 1080 },
    captureBeyondViewport: false
  });
}

const { browser, page } = await launch();

if (proof) {
  fs.mkdirSync(proofDir, { recursive: true });
  for (const t of proofTimes) {
    await page.evaluate((time) => window.setReelTime(time), t);
    const file = path.join(proofDir, `t${String(t).padStart(2, '0')}.jpg`);
    await shot(page, file);
    console.log('proof', t, file);
  }
  await browser.close();
  console.log('PROOF', proofDir);
  process.exit(0);
}

fs.rmSync(frameDir, { recursive: true, force: true });
fs.mkdirSync(frameDir, { recursive: true });
const total = 1200;
const started = Date.now();
for (let i = 0; i < total; i++) {
  const time = i / 30;
  await page.evaluate((value) => window.setReelTime(value), time);
  await shot(page, path.join(frameDir, `frame_${String(i).padStart(4, '0')}.jpg`));
  if (i % 60 === 0) {
    const elapsed = ((Date.now() - started) / 1000).toFixed(1);
    console.log(`frame ${i}/${total} ${elapsed}s`);
  }
}
await browser.close();
console.log('encoding');
await run(ffmpeg, [
  '-y',
  '-framerate', '30',
  '-i', path.join(frameDir, 'frame_%04d.jpg'),
  '-c:v', 'libx264',
  '-pix_fmt', 'yuv420p',
  '-profile:v', 'high',
  '-crf', '16',
  '-preset', 'medium',
  '-movflags', '+faststart',
  '-an',
  outPath
]);
fs.rmSync(frameDir, { recursive: true, force: true });
await run(ffprobe, [
  '-v', 'error',
  '-show_entries', 'format=duration:stream=width,height,codec_name,avg_frame_rate,nb_frames',
  '-of', 'json',
  outPath
]);
console.log('WROTE', outPath);
