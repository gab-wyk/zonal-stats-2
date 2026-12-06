// Temporary: read the CSV link the IEC downloads page builds for each province.
import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage();
page.setDefaultTimeout(60000);
await page.goto('https://results.elections.org.za/home/Downloads/ME-Results', { waitUntil: 'networkidle' });
for (const ev of ['1887', '1091', '402']) {
  await page.selectOption('#MainContent_ddlElections', ev); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
  await page.check('#MainContent_radReports_5'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
  for (const p of ['9', '3']) {
    await page.selectOption('#MainContent_ddlProvinceDownloadableDetailedResults', p); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
    await page.selectOption('#MainContent_ddlMunicipalityDownloadableDetailedResults', '-1'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
    console.log(ev, p, await page.getAttribute('#MainContent_imgbtnCSVDownloadableDetailedResults', 'href'));
  }
}
await browser.close();
