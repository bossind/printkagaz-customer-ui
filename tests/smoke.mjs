import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const html = await readFile(resolve('index.html'));
const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(html);
});
await new Promise(resolveListen => server.listen(4173, '127.0.0.1', resolveListen));

let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.route('https://cdnjs.cloudflare.com/**', route => route.abort());
  await page.addInitScript(() => {
    window.pdfjsLib = {
      GlobalWorkerOptions: {},
      getDocument: () => ({
        promise: Promise.resolve({
          numPages: 1,
          getPage: async () => ({
            getViewport: ({ scale }) => ({ width: 595 * scale, height: 842 * scale }),
            render: ({ canvasContext }) => {
              canvasContext.fillStyle = '#fff';
              canvasContext.fillRect(0, 0, 595, 842);
              canvasContext.fillStyle = '#111';
              canvasContext.fillRect(80, 100, 420, 600);
              return { promise: Promise.resolve() };
            }
          })
        })
      })
    };
  });
  await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.title(), 'PrintKagaz | Customer Print Portal');
  assert.equal(await page.locator('#cameraPicker').getAttribute('capture'), 'environment');
  assert.match(await page.locator('#picker').getAttribute('accept'), /application\/pdf/);
  assert.equal(await page.locator('.sticky').isVisible(), true);

  const pngBase64 = await page.evaluate(() => { const canvas = document.createElement('canvas'); canvas.width = 100; canvas.height = 140; const context = canvas.getContext('2d'); context.fillStyle = '#fff'; context.fillRect(0, 0, 100, 140); context.fillStyle = '#111'; context.fillRect(10, 10, 80, 120); return canvas.toDataURL('image/png').split(',')[1]; });
  const png = Buffer.from(pngBase64, 'base64');
  const pdf = Buffer.from('%PDF-1.4\n% smoke test\n');
  await page.locator('#picker').setInputFiles([
    { name: 'sample.png', mimeType: 'image/png', buffer: png },
    { name: 'sample.pdf', mimeType: 'application/pdf', buffer: pdf }
  ]);
  await page.waitForFunction(() => document.querySelectorAll('#files .file').length === 2);
  assert.match(await page.locator('#nfiles').innerText(), /2 of 2/);

  await page.locator('[data-preview="1"]').click();
  assert.equal(await page.locator('#pageviewer').evaluate(el => el.classList.contains('open')), true);
  await page.locator('#viewerClose').click();
  await page.locator('#go2').click();
  assert.equal(await page.locator('#s2').evaluate(el => el.classList.contains('on')), true);
  assert.match(await page.locator('#sheetinfo').innerText(), /2 images on one A4/);
  await page.locator('[data-edit="crop"]').click();
  await page.locator('#auto').click();
  await page.locator('#cropSize').evaluate(el => { el.value = '75'; el.dispatchEvent(new Event('input', { bubbles: true })); });

  await page.locator('#go3').click();
  const cashButton = page.locator('#pay [data-v="Cash"]');
  const cashDiag = await cashButton.evaluate(el => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { handlerAttached: typeof el.onclick === 'function', className: el.className, disabled: el.disabled, hitTarget: hit?.outerHTML?.slice(0, 120) }; });
  console.log('Cash button diagnostic:', JSON.stringify(cashDiag));
  await cashButton.evaluate(el => el.click());
  await page.waitForFunction(() => document.querySelector('#pay [data-v="Cash"]').classList.contains('sel'));
  await page.locator('#go4').click();
  assert.match(await page.locator('#receipt').innerText(), /Cash/);
  const placeOrderButton = page.locator('#placeOrder');
  console.log('Place order handler attached:', await placeOrderButton.evaluate(el => typeof el.onclick === 'function'));
  await placeOrderButton.click();
  await page.waitForTimeout(250);
  console.log('Tracking diagnostic:', JSON.stringify(await page.evaluate(() => ({ screens: [...document.querySelectorAll('.screen')].map(el => ({ id: el.id, on: el.classList.contains('on') })), payment: document.querySelector('#receipt').innerText, status: document.querySelector('#statusPill').innerText }))));
  console.log('Page errors:', JSON.stringify(pageErrors));
  await page.waitForFunction(() => document.querySelector('#s6').classList.contains('on'));
  assert.equal(await page.locator('#s6').evaluate(el => el.classList.contains('on')), true);
  assert.match(await page.locator('#statusPill').innerText(), /PENDING APPROVAL/);
  assert.equal(await page.locator('.sticky').isVisible(), false);
  assert.equal(await page.locator('#demoApproval').count(), 0);
  assert.equal(await page.getByText('Received', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Not Received', { exact: true }).count(), 0);

  await page.locator('#again').click();
  assert.equal(await page.locator('#s1').evaluate(el => el.classList.contains('on')), true);
  await page.locator('#picker').setInputFiles({ name: 'upi-sample.png', mimeType: 'image/png', buffer: png });
  await page.waitForFunction(() => document.querySelectorAll('#files .file').length === 1);
  await page.locator('#go2').click();
  await page.locator('#go3').click();
  await page.locator('#go4').click();
  await page.locator('#placeOrder').click();
  assert.equal(await page.locator('#s5').evaluate(el => el.classList.contains('on')), true);
  await page.locator('#payNow').click();
  assert.equal(await page.locator('#s5').evaluate(el => el.classList.contains('on')), true, 'Pay Now demo notice must not falsely mark payment as received');
  await page.locator('#claimPaid').click();
  assert.equal(await page.locator('#s6').evaluate(el => el.classList.contains('on')), true);
  assert.match(await page.locator('#statusPill').innerText(), /PENDING APPROVAL/);
  console.log('PASS: mobile upload (image + PDF page rendering), camera input, A4 two-up preview, crop controls, page viewer, cash order review, UPI demo claim, customer-only pending tracking, hidden sticky footer, and reset.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
