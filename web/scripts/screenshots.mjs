// Screenshots of the built web app on the built-in simulator, for the README.
//   cd web && npm run build && npx vite preview --port 4173 &
//   npm i --no-save puppeteer-core && node scripts/screenshots.mjs http://localhost:4173/ <out dir> [chrome path]
import puppeteer from 'puppeteer-core';
const [url = 'http://localhost:4173/', out = '.', chrome = '/usr/bin/google-chrome'] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('page error:', e.message));
const click = async (text) => {
  const ok = await p.evaluate((t) => {
    const el = [...document.querySelectorAll('button')].find((x) => x.innerText.replace(/\s+/g, ' ').trim().startsWith(t));
    if (el) el.click();
    return !!el;
  }, text);
  if (!ok) console.log('no button:', text);
  await sleep(900);
  return ok;
};
const shot = async (name) => { await p.screenshot({ path: `${out}/${name}.png` }); console.log(name); };
const pickDemo = async () => {
  const ok = await p.evaluate(() => {
    for (const sel of document.querySelectorAll('select')) {
      const o = [...sel.options].find((x) => /demo/i.test(x.text + x.value));
      if (o) { const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(sel, o.value); sel.dispatchEvent(new Event('change', { bubbles: true })); return true; }
    }
    return false;
  });
  if (!ok) console.log('no demo drive in a list');
  await sleep(3000);
};
const screen = async (key, name, wait = 1500) => { await p.keyboard.press(key); await sleep(wait); await shot(name); };

await p.goto(url + '?sim', { waitUntil: 'networkidle2' });
await sleep(1000);
await p.keyboard.press('F8'); await sleep(500);
await click('Cable'); await click('Simulator (dev)');
await sleep(45000);                       // warm up, some history on the strips
await screen('F1', 'f1-live');
await screen('F2', 'f2-drive');
if (await click('◈ Map view')) { await sleep(6000); await shot('f2-drive-map'); await click('Gauges'); await click('▦ Gauges'); }
await screen('F3', 'f3-events');
await screen('F4', 'f4-replay', 3000);
await p.keyboard.press('F5'); await sleep(1500); await pickDemo(); await shot('f5-power');
await p.keyboard.press('F6'); await sleep(1500); await pickDemo(); await shot('f6-gps');
await p.keyboard.press('F7'); await sleep(1000); await click('S Sweep'); await sleep(9000); await shot('f7-bytes');
await p.keyboard.press('F8'); await sleep(800);
for (const tab of ['Cable', 'Files', 'Downloads']) { await click(tab); await sleep(1500); await shot('f8-setup-' + tab.toLowerCase()); }
await b.close();
