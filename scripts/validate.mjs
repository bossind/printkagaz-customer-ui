import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
const idSet = new Set(ids);
const refs = [...html.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
const missing = [...new Set(refs.filter(id => !idSet.has(id)))];
assert.deepEqual(missing, [], 'Every JavaScript DOM ID reference must exist');

const inline = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(inline, 'Inline application script must exist');
new Function(inline[1]);

for (const id of ['picker','cameraPicker','go2','cv','auto','go3','go4','placeOrder','payNow','claimPaid','s6','orderId','statusPill','again']) {
  assert.ok(idSet.has(id), `Required customer flow element missing: ${id}`);
}
assert.match(html, /application\/pdf/);
assert.match(html, /capture="environment"/);
assert.match(html, /detectContentCrop/);
assert.match(html, /function showTracking/);
assert.doesNotMatch(html, /Demo shopkeeper controls|demoReceived|demoNotReceived|completePrint|approvalActions/);
assert.doesNotMatch(html, /upi:\/\/pay\?/i, 'Do not invent or hardcode a live UPI destination in the static demo');
console.log(`PASS: HTML structure, ${ids.length} unique IDs, ${refs.length} DOM references, inline JavaScript syntax, upload/camera/crop/order flow, and customer-only UI.`);
