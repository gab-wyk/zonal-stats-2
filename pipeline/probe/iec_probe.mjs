// Temporary: record the requests the IEC results pages make, to find the data endpoints.
import { chromium } from 'playwright';
import fs from 'node:fs';
const out = [];
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('response', async (r) => {
  const u = r.url();
  if (/\.(png|jpg|svg|woff2?|ttf|gif|ico)(\?|$)/.test(u)) return;
  let body = '';
  try { body = (await r.text()).slice(0, 1500); } catch {}
  out.push({ url: u, method: r.request().method(), post: r.request().postData(), status: r.status(), type: r.headers()['content-type'], body });
});
for (const u of [
  'https://results.elections.org.za/dashboards/lge/',
  'https://results.elections.org.za/home/Downloads/ME-Results',
]) {
  try { await page.goto(u, { waitUntil: 'networkidle', timeout: 90000 }); } catch (e) { out.push({ url: u, error: String(e) }); }
  await page.waitForTimeout(8000);
  fs.writeFileSync(`probe-${out.length}.html`, await page.content());
}
// Try the download form: pick each select's options and log them.
const selects = await page.$$eval('select', (ss) => ss.map((s) => ({ id: s.id, name: s.name, opts: [...s.options].map((o) => [o.value, o.text]) })));
fs.writeFileSync('selects.json', JSON.stringify(selects, null, 1));
try {
  const sel = await page.$('select');
  if (sel) {
    const v = await sel.$$eval('option', (os) => os.map((o) => o.value).filter((x) => x && /2026|LGE|26/i.test(x + o?.text)));
  }
} catch {}
fs.writeFileSync('requests.json', JSON.stringify(out, null, 1));
await browser.close();
