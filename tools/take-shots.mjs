// Takes the entry's screenshots: serves game/, opens each ?shot= scene listed in shots.json in
// headless Chrome at 1280x800, waits for the game to say the frame is painted, and saves a JPEG
// under the gate's 256 KiB cap (lowering the quality until it fits). Fails on any page error.
//
//   node tools/take-shots.mjs [--chrome /usr/bin/google-chrome] [--shots shots.json] [--out screenshots] [--only cover]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, serveDir } from './cdp.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const chrome = opt('--chrome', '/usr/bin/google-chrome');
const outDir = opt('--out', join(root, 'screenshots'));
const only = opt('--only', null);
const shots = JSON.parse(readFileSync(opt('--shots', join(root, 'shots.json')), 'utf8')).filter((shot) => only === null || shot.query.includes(`shot=${only}`));
const CAP = 256 * 1024;

mkdirSync(outDir, { recursive: true });
const server = await serveDir(join(root, 'game'));
const page = await launchChrome(chrome, 1280, 800);
const problems = [];
page.on('Runtime.exceptionThrown', (p) => problems.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text));
page.on('Runtime.consoleAPICalled', (p) => {
  if (p.type === 'error') problems.push(p.args.map((a) => a.value ?? a.description).join(' '));
});
try {
  for (const shot of shots) {
    await page.send('Page.navigate', { url: `${server.url}/index.html${shot.query}` });
    await page.waitFor('window.__shotReady === true');
    if (problems.length > 0) throw new Error(`page errors on ${shot.name}:\n${problems.join('\n')}`);
    let quality = 90;
    let bytes;
    for (;;) {
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality, clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 } });
      bytes = Buffer.from(data, 'base64');
      if (bytes.length <= CAP - 2048 || quality <= 40) break;
      quality -= 4;
    }
    writeFileSync(join(outDir, shot.name), bytes);
    console.log(`${shot.name}: ${bytes.length} bytes at quality ${quality}`);
  }
} finally {
  page.close();
  server.close();
}
