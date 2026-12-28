// End-to-end regression test. Run: node tests/smoke.js (needs Playwright + Chromium).
// All network traffic is blocked, so no lead is ever sent. Uses made-up data only.
const { chromium } = require('playwright');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const URL = 'http://assessment.test/'; // served from disk below, never reaches the network
const HTML = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const EMPTY = 'const LEAD_ENDPOINT = "";';
assert.ok(HTML.includes(EMPTY), 'the repository must not ship with a lead endpoint set');
const SHOTS = process.env.SHOTS; // optional folder for screenshots

async function run(browser, { name, answers, about, date = '2026-06-10', width = 1280, endpoint = true, check }) {
  const page = await browser.newPage({ viewport: { width, height: 850 } });
  const errors = [], leads = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => {
    if (r.request().method() === 'POST') { leads.push(r.request().postDataJSON()); return r.fulfill({ status: 200, body: '{}' }); }
    if (r.request().url() !== URL) return r.abort();
    return r.fulfill({ contentType: 'text/html', body: endpoint ? HTML.replace(EMPTY, 'const LEAD_ENDPOINT = "/api/test";') : HTML });
  });
  await page.clock.install({ time: new Date(date + 'T12:00:00') });
  await page.goto(URL);
  await page.click('#intro .btn');
  for (let g = 0; g < 5; g++) await page.locator('#aboutbody .group').nth(g).locator('.chip').nth(about[g]).click();
  await page.click('#aboutnext');
  for (let q = 0; q < 16; q++) {
    await page.locator('.opt').nth(Array.isArray(answers) ? answers[q] : answers).click();
    await page.clock.runFor(400);
  }
  // empty form: one error per field, nothing sent
  await page.click('#gate button[type=submit]');
  assert.equal(await page.locator('#gate .err:visible').count(), 3);
  assert.equal(leads.length, 0);
  await page.fill('#fname', 'Test User');
  await page.fill('#company', 'ACME');
  await page.fill('#email', 'user@acme.invalid');
  await page.press('#email', 'Enter'); // Enter submits
  await page.clock.runFor(6000);
  const out = {};
  for (const n of [1, 2, 3]) {
    out['r' + n] = await page.innerText('#r' + n);
    await page.clock.runFor(1000); // let animations finish
    if (SHOTS) await page.waitForTimeout(500);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-r${n}.png`, fullPage: true });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
    if (n === 3) assert.ok(await page.$eval('.tlwrap', e => e.scrollWidth <= e.clientWidth), 'timeline is cut off');
    if (n < 3) await page.click(n === 1 ? '#r1 .btn' : '#r2 .ghost');
  }
  assert.deepEqual(errors, []);
  assert.equal(leads.length, endpoint ? 1 : 0);
  assert.ok(!/undefined|NaN|null/.test(out.r1 + out.r2 + out.r3 + JSON.stringify(leads[0] || '')));
  check(out, leads[0]);
  await page.close();
  console.log('ok -', name);
}

const cases = [
  { name: 'all-zero-type1', answers: 0, about: [0, 0, 0, 0, 0], check(o, lead) {
    assert.equal(lead.OverallScore, 0);
    assert.doesNotMatch(o.r1, /strongest area/);
    assert.doesNotMatch(o.r3, /Type I as a bridge/); // already Type I
  } },
  { name: 'perfect-unsure', answers: 3, about: [1, 1, 3, 3, 2], check(o, lead) {
    assert.equal(lead.OverallScore, 100);
    assert.match(o.r2, /No gaps in your answers/);
    assert.doesNotMatch(o.r1, /weakest|TBD/);
    assert.match(o.r3, /Type I audit/);
    assert.doesNotMatch(o.r3, /Type II audit/);
  } },
  { name: 'no-endpoint-sends-nothing', endpoint: false, answers: 2, about: [0, 0, 0, 0, 0], check() {} },
  { name: 'one-gap', answers: [...Array(15).fill(3), 0], about: [1, 1, 3, 3, 1], check(o) {
    assert.match(o.r2, /Your priority gap —/);
    assert.match(o.r1, /only area with room/);
  } },
  { name: 'mixed-desktop-type2', answers: [1, 2, 2, 3, 2, 1, 2, 3, 1, 0, 1, 1, 2, 2, 1, 1], about: [1, 2, 0, 1, 1], check(o) {
    assert.match(o.r3, /Type II audit/);
  } },
  { name: 'mixed-mobile-jan31', answers: [1, 2, 2, 3, 2, 1, 2, 3, 1, 0, 1, 1, 2, 2, 1, 1], about: [1, 2, 0, 1, 1], date: '2026-01-31', width: 390, check(o, lead) {
    assert.equal(lead.OverallScore, 52);
    assert.match(o.r3, /Feb–Mar 2026/); // next month, not March
    assert.match(o.r3, /Observation period/);
    assert.match(o.r3, /Type I as a bridge/);
  } },
];

(async () => {
  const browser = await chromium.launch();
  try { await Promise.all(cases.map(c => run(browser, c))); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
