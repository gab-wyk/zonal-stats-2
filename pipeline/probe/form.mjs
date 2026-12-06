// Temporary: explore the IEC downloads form.
import { chromium } from 'playwright';
import fs from 'node:fs';
const steps = JSON.parse(process.argv[2] || '[]'); // [[selector, value], ...]
const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true });
const page = await ctx.newPage();
const log = [];
page.on('request', (r) => { if (r.method() === 'POST' || /xls|csv|pdf|Report/i.test(r.url())) log.push([r.method(), r.url(), (r.postData() || '').slice(0, 300)]); });
await page.goto('https://results.elections.org.za/home/Downloads/ME-Results', { waitUntil: 'networkidle' });
async function dump(tag) {
  const c = await page.$$eval('select, input:not([type=hidden]), button, img[src*="button"], [src*="csv" i], [src*="xls" i], a[href*="javascript"], a[id*="Main"]', (els) => els.map((e) => ({
    tag: e.tagName, id: e.id, name: e.getAttribute('name'), type: e.type, value: e.value, text: (e.innerText || '').trim().slice(0, 80), src: e.getAttribute('src'), html: e.outerHTML.slice(0, 300),
    label: e.id && document.querySelector(`label[for="${e.id}"]`)?.innerText,
    opts: e.tagName === 'SELECT' ? [...e.options].slice(0, 40).map((o) => [o.value, o.text]) : undefined,
  })));
  fs.writeFileSync(`probe-out/form-${tag}.json`, JSON.stringify(c, null, 1));
  fs.writeFileSync(`probe-out/form-${tag}.txt`, (await page.innerText('body')).slice(0, 20000));
}
await dump('0');
let i = 1;
for (const [sel, val] of steps) {
  try {
    if (val === 'click') {
      const dl = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
      await page.click(sel);
      const d = await dl;
      if (d) { await d.saveAs(`probe-out/dl-${i}-${d.suggestedFilename()}`); }
    } else if (val.startsWith('check')) { await page.check(sel); }
    else { await page.selectOption(sel, val); }
    await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  } catch (e) { log.push(['ERR', sel, String(e).slice(0, 300)]); }
  await dump(String(i++));
}
fs.writeFileSync('probe-out/form-log.json', JSON.stringify(log, null, 1));
await browser.close();
