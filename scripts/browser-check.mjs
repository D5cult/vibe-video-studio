import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { siteFiles } from '../site-files.mjs';

const prefix = '/vibe-video-studio/';
const server = createServer(async (request, response) => {
  const path = request.url?.slice(prefix.length) || 'index.html';
  const asset = request.url?.startsWith(prefix) && siteFiles.get(path);
  if (!asset) {
    response.writeHead(404).end();
    return;
  }
  const [, contentType] = asset;
  response.writeHead(200, { 'Content-Type': contentType });
  response.end(await readFile(new URL('../dist/' + path, import.meta.url)));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const address = 'http://127.0.0.1:' + server.address().port + prefix;
let browser;

try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chromium' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(address);
  await page.waitForFunction(() => !document.querySelector('#export').disabled);
  assert.equal(await page.locator('.scene').count(), 4);
  await page.locator('#duplicate-scene').click();
  assert.equal(await page.locator('.scene').count(), 5);
  await page.locator('#move-later').click();
  assert.equal(await page.locator('#scene-heading').innerText(), '镜头 03');
  await page.locator('#remove-scene').click();
  assert.equal(await page.locator('.scene').count(), 4);
  await page.locator('#add-scene').click();
  assert.equal(await page.locator('#scene-title').inputValue(), '新镜头');
  await page.locator('#remove-scene').click();
  assert.equal(await page.locator('.scene').count(), 4);

  await page.locator('.scene').nth(2).click();
  await page.locator('#checkpoint').click();
  await page.locator('#cue').fill('5');
  await page.locator('#cue').press('Tab');
  await page.locator('#scrubber').evaluate((input) => {
    input.value = 14 * 24;
    input.dispatchEvent(new Event('input'));
  });
  const still = () => page.locator('#film').evaluate((canvas) => canvas.toDataURL());
  const changed = await still();
  await page.locator('#before').click();
  assert.equal(Number(await page.locator('#scrubber').inputValue()), 14 * 24);
  assert.notEqual(await still(), changed);
  await page.locator('#current').click();
  assert.equal(await still(), changed);
  await page.locator('#jump-cue').click();
  assert.equal(Number(await page.locator('#scrubber').inputValue()), 15 * 24);

  async function download(selector) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()]);
    return { name: file.suggestedFilename(), data: await readFile(await file.path()) };
  }

  const subtitle = await download('#export-srt');
  assert.equal(subtitle.name, 'vibe-subtitles.srt');
  assert.match(subtitle.data.toString(), /00:00:15,000 --> 00:00:17,000/u);
  const project = await download('#save');
  assert.equal(JSON.parse(project.data).scenes[2].cue, 5);

  await page.locator('#scene-title').fill('');
  await page.locator('#export').click();
  assert.match(await page.locator('#status').innerText(), /镜头 3/u);
  const draft = await download('#export-draft');
  assert.match(draft.name, /^vibe-draft\.(mp4|webm)$/u);
  await checkVideo(draft, 10);

  await page.locator('#project-file').setInputFiles({ name: 'project.json', mimeType: 'application/json', buffer: project.data });
  await page.waitForFunction(() => document.querySelector('#status').textContent === '工程已打开。');
  assert.equal(await page.locator('#before').isDisabled(), true);
  const film = await download('#export');
  await checkVideo(film, 22);

  await page.locator('#project-file').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await page.waitForFunction(() => document.querySelector('#status').textContent.startsWith('打开失败'));
  assert.equal(await page.locator('#project-title').inputValue(), JSON.parse(project.data).title);

  const example = await download('.example-link');
  await page.locator('#project-file').setInputFiles({ name: example.name, mimeType: 'application/json', buffer: example.data });
  await page.waitForFunction(() => document.querySelector('#project-title').value.includes('冰杯'));
  await page.locator('.scene').nth(2).click();
  await page.locator('#jump-cue').click();
  assert.equal(await page.locator('#card-b').inputValue(), '杯壁上的液态水');
  if (process.env.CAPTURE_MEDIA === '1') {
    await mkdir(new URL('../qa-output/', import.meta.url), { recursive: true });
    await page.locator('#checkpoint').click();
    await page.screenshot({ path: fileURLToPath(new URL('../qa-output/release-desktop.png', import.meta.url)), fullPage: true });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth), true);
  assert.deepEqual(errors, []);
  console.log('Browser verified: scene operations, A/B comparison, SRT, 10 s draft, 22 s film, import, and repository subpath.');

  async function checkVideo(file, duration) {
    const metadata = await page.evaluate(({ name, base64 }) => new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const extension = name.split('.').at(-1);
      const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'video/' + extension }));
      video.onloadedmetadata = () => { video.currentTime = 2; };
      video.onseeked = () => {
        resolve({ duration: video.duration, width: video.videoWidth, height: video.videoHeight });
        URL.revokeObjectURL(url);
      };
      video.onerror = () => reject(new Error(video.error.message));
      video.src = url;
    }), { name: file.name, base64: file.data.toString('base64') });
    assert.equal(metadata.width, 720);
    assert.equal(metadata.height, 1280);
    assert.ok(Math.abs(metadata.duration - duration) < 0.09);
  }
} finally {
  await browser?.close();
  server.close();
}
