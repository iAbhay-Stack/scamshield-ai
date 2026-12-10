import { chromium } from 'playwright-core';
import qr from 'qrcode';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const existing = process.argv.includes('--development');
const target = process.env.SCAMSHIELD_TEST_URL ? new URL(process.env.SCAMSHIELD_TEST_URL) : undefined;
if (target && (target.protocol !== 'https:' || target.username || target.password || target.pathname !== '/' || target.search || target.hash || existing)) {
  throw new Error('SCAMSHIELD_TEST_URL must be the public HTTPS origin without a path, credentials, query or fragment');
}
const root = target?.origin ?? (existing ? 'http://127.0.0.1:3000' : 'http://127.0.0.1:3101');
const axeScript = fileURLToPath(import.meta.resolve('axe-core/axe.min.js'));

async function run() {
  const windowsEdge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const executablePath = process.env.BROWSER_EXECUTABLE || (existsSync(windowsEdge) ? windowsEdge : undefined);
  const browser = await chromium.launch({
    executablePath, headless: true,
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    // Capture the actual browser API call without relying on host audio devices.
    await context.addInitScript(() => {
      window.auditSpeech = null;
      Object.defineProperty(window.speechSynthesis, 'speak', {
        value: utterance => { window.auditSpeech = { language: utterance.lang, text: utterance.text }; },
      });
    });
    const page = await context.newPage();
    const outbound = [];
    const errors = [];
    const writes = [];
    page.on('request', request => {
      if (new URL(request.url()).origin !== root) outbound.push(request.url());
      if (request.method() !== 'GET' || request.postData()) writes.push(request.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    const waitText = (value) => page.getByText(value, { exact: true }).filter({ visible: true }).first().waitFor();
    await page.goto(root);
    await waitText('Ready for your first scan');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to scanner');
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#scanner');
    await page.getByRole('link', { name: 'Report fraud', exact: true }).click();
    assert.equal(new URL(page.url()).hash, '#report');
    await page.getByRole('link', { name: 'Back to top' }).click();
    assert.equal(new URL(page.url()).hash, '#top');
    await page.getByRole('link', { name: 'Open scanner' }).click();
    assert.equal(new URL(page.url()).hash, '#scanner');
    await page.getByRole('link', { name: 'Benchmark', exact: true }).click();
    assert.equal(new URL(page.url()).hash, '#benchmark');
    const benchmark = page.getByRole('region', { name: 'Detection benchmark' });
    await benchmark.getByText('View confusion matrices', { exact: true }).click();
    assert.equal(await benchmark.getByRole('table').count(), 3);
    async function audit() {
      if (!(await page.evaluate(() => Boolean(window.axe)))) await page.addScriptTag({ path: axeScript });
      return page.evaluate(async () => (await window.axe.run()).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })));
    }
    assert.deepEqual(await audit(), []);
    for (const label of ['Fake job offer', 'UPI payment', 'Fake investment', 'Lottery scam', 'Legitimate message']) {
      const sample = page.getByRole('button', { name: label, exact: true });
      await sample.click();
      await waitText('Synthetic demo');
      assert.equal(await sample.getAttribute('aria-pressed'), 'true');
      if (label === 'Legitimate message') await waitText('Few indicators');
    }
    await page.getByRole('button', { name: 'Bank KYC' }).click();
    await waitText('Synthetic demo');
    await waitText('High risk');
    await page.getByRole('button', { name: 'Read warning aloud' }).click();
    const spoken = await page.evaluate(() => window.auditSpeech);
    if (spoken) assert.match(spoken.text, /High risk.*official app/);
    await page.getByRole('button', { name: 'Switch to Hindi' }).click();
    await waitText('कृत्रिम डेमो');
    await page.getByRole('region', { name: 'पहचान का बेंचमार्क' }).waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'), 'hi');
    await page.getByRole('button', { name: 'चेतावनी सुनें' }).click();
    if (await page.evaluate(() => window.auditSpeech)) assert.equal(await page.evaluate(() => window.auditSpeech.language), 'hi-IN');
    await page.getByRole('button', { name: 'रंग थीम बदलें' }).click();
    await page.reload();
    await waitText('खतरे की जाँच');
    assert.equal(await page.locator('.site').getAttribute('data-theme'), 'light');
    await page.getByRole('button', { name: 'अंग्रेज़ी में बदलें' }).click();
    await page.getByRole('button', { name: 'Toggle colour theme' }).click();
    assert.equal(await page.locator('.site').getAttribute('data-theme'), 'dark');
    await page.getByRole('button', { name: 'Toggle colour theme' }).click();
    await page.getByLabel('Suspicious message').fill('Send your OTP: 427891 immediately.');
    await page.getByRole('button', { name: 'Message', exact: true }).click();
    assert.equal(await page.getByLabel('Suspicious message').inputValue(), 'Send your OTP: 427891 immediately.');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('Rules + local ML');
    await waitText('Request for a secret code');
    await page.getByText('See highlighted evidence in context', { exact: true }).click();
    const source = page.getByRole('region', { name: 'Redacted source with highlighted evidence' });
    assert.equal(await source.locator('mark').first().textContent(), 'Send your OTP');
    assert(!(await source.textContent()).includes('427891'));
    assert.deepEqual(writes, []);
    const timeline = page.getByRole('region', { name: 'How this could unfold' });
    assert.match(await timeline.textContent(), /No event or loss is confirmed/);
    assert.match(await timeline.textContent(), /Credential theft/);
    const reportEvent = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download safety report' }).click();
    const report = await reportEvent;
    assert.equal(report.suggestedFilename(), 'scamshield-safety-report.txt');
    const reportText = await readFile(await report.path(), 'utf-8');
    assert.match(reportText, /Request for a secret code/);
    assert(!reportText.includes('427891') && !reportText.includes('Send your OTP'));
    assert.deepEqual(writes, []);
    const method = page.getByLabel('Detection method');
    await method.selectOption('ml');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('Local ML analysis');
    await method.selectOption('rules');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('Rule-based analysis');
    await method.selectOption('hybrid');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('Rules + local ML');
    await page.getByRole('link', { name: 'Get reporting help' }).click();
    assert.equal(new URL(page.url()).hash, '#report');
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    assert.equal(await page.getByLabel('Suspicious message').inputValue(), '');
    await waitText('Ready for your first scan');
    await page.getByRole('button', { name: 'URL', exact: true }).click();
    await page.getByLabel('Suspicious URL').fill('https://sbi.co.in.attacker.example/secret?session=123456');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('Trusted name in a subdomain');
    await waitText('Rule-based analysis');
    await page.getByRole('button', { name: 'Try a synthetic example' }).click();
    await waitText('Synthetic demo');
    await page.getByRole('button', { name: 'QR code', exact: true }).click();
    await page.getByRole('button', { name: 'Try a synthetic example' }).click();
    await page.getByLabel('Review extracted content').waitFor();
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('Synthetic demo');
    await page.locator('input[type=file]').setInputFiles({
      name: 'synthetic.png', mimeType: 'image/png', buffer: await qr.toBuffer('upi://pay?pa=demo@upi&am=750'),
    });
    await page.getByLabel('Review extracted content').waitFor();
    assert.equal(await page.getByLabel('Review extracted content').inputValue(), 'upi://pay?redacted=1');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('UPI payment instruction');
    for (const type of ['jpeg', 'webp']) {
      const url = `https://${type}.example/redacted`;
      const image = await sharp(await qr.toBuffer(url)).toFormat(type).toBuffer();
      await page.locator('input[type=file]').setInputFiles({ name: `synthetic.${type}`, mimeType: `image/${type}`, buffer: image });
      await page.waitForFunction(expected => document.querySelector('#artifact')?.value === expected, url);
      await page.getByRole('button', { name: 'Analyse for scams' }).click();
      await waitText('Few indicators');
    }
    await page.getByRole('button', { name: 'Screenshot', exact: true }).click();
    await page.locator('input[type=file]').setInputFiles({ name: 'invalid.png', mimeType: 'image/png', buffer: Buffer.from('not a PNG') });
    await waitText('Choose a PNG, JPEG or WebP image.');
    await page.getByRole('button', { name: 'Try a synthetic example' }).click();
    await page.getByLabel('Review extracted content').waitFor({ timeout: 60_000 });
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await waitText('Synthetic demo');
    const fixture = await context.newPage();
    await fixture.setContent('<body style="margin:0;width:950px;height:145px;background:#fff;color:#000;font:42px Arial;padding:20px">Share your OTP: 427891 immediately.<br>Your account will be blocked.</body>');
    const png = await fixture.locator('body').screenshot();
    await fixture.close();
    await page.locator('input[type=file]').setInputFiles({ name: 'synthetic.png', mimeType: 'image/png', buffer: png });
    const review = page.getByLabel('Review extracted content');
    await review.waitFor({ timeout: 60_000 });
    assert.match(await review.inputValue(), /Share your OTP/i);
    assert(!(await review.inputValue()).includes('427891'));
    const submit = page.getByRole('button', { name: 'Analyse for scams' });
    assert.equal(await submit.isEnabled(), false);
    await page.getByRole('checkbox').check();
    await submit.click();
    await waitText('Request for a secret code');
    await page.getByRole('checkbox').uncheck();
    await waitText('Ready for your first scan');
    assert.equal(await submit.isEnabled(), false);
    const hindiFixture = await context.newPage();
    await hindiFixture.setContent('<body lang="hi" style="margin:0;width:850px;height:180px;background:white;color:black;font:54px Nirmala UI, sans-serif;padding:20px">नमस्ते। अपना ओटीपी दर्ज करें।</body>');
    const hindiPng = await hindiFixture.locator('body').screenshot();
    await hindiFixture.close();
    await page.locator('input[type=file]').setInputFiles({ name: 'hindi.png', mimeType: 'image/png', buffer: hindiPng });
    await review.waitFor({ timeout: 60_000 });
    assert.match(await review.inputValue(), /नमस्ते|अपना|ओटीपी|दर्ज/u);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await waitText('Threat scanner');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    assert.deepEqual(await audit(), []);
    assert.equal(await page.getByRole('link', { name: 'Call 1930' }).getAttribute('href'), 'tel:1930');
    assert.equal(await page.getByRole('link', { name: 'Official reporting portal' }).getAttribute('href'), 'https://cybercrime.gov.in/');
    await page.setViewportSize({ width: 320, height: 700 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await verifyResultScrolling(page);
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).sort()), ['scamshield-language', 'scamshield-theme']);
    assert.deepEqual(outbound, []);
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, []);
    if (!existing) await verifyOffline(browser);
    console.log('Browser smoke passed: scanner modes, OCR, QR, reporting, responsive layout, result scrolling, accessibility and network privacy' + (existing ? '.' : ', plus cold-start offline scans.'));
  } finally {
    await browser.close();
  }
}

async function verifyResultScrolling(page) {
  const results = page.getByRole('region', { name: 'Analysis results' });
  const submit = page.getByRole('button', { name: 'Analyse for scams' });
  const score = results.getByRole('img', { name: /Heuristic score/ });

  async function observeScroll() {
    await page.evaluate(() => {
      const scrollTo = window.scrollTo.bind(window);
      window.resultScrolls = [];
      window.scrollTo = options => {
        window.resultScrolls.push({ behavior: options.behavior, rendered: Boolean(document.querySelector('.score-card')) });
        scrollTo(options);
      };
    });
  }

  async function submitOnMobile(behavior, pinnedHeader) {
    // Put the submit button near the bottom as when a reader scrolls just far enough to tap it.
    await submit.evaluate(button => {
      window.scrollTo({ top: window.scrollY + button.getBoundingClientRect().bottom - window.innerHeight + 20, behavior: 'instant' });
      window.resultScrolls.length = 0;
    });
    await submit.click();
    await score.waitFor();
    await page.waitForFunction(pinned => {
      const panel = document.querySelector('.results');
      const card = panel?.querySelector('.score-card');
      const inset = pinned ? document.querySelector('.topbar').getBoundingClientRect().bottom : 0;
      const gap = panel?.getBoundingClientRect().top - inset;
      return document.activeElement === panel && card && Math.abs(gap - 12) <= 1
        && card.getBoundingClientRect().bottom <= window.innerHeight;
    }, pinnedHeader);
    assert.deepEqual(await page.evaluate(() => window.resultScrolls), [{ behavior, rendered: true }]);
  }

  for (const { width, height, reducedMotion } of [
    { width: 390, height: 844, reducedMotion: 'no-preference' },
    { width: 320, height: 700, reducedMotion: 'reduce' },
  ]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion });
    await page.reload();
    // The current topbar is in flow. Exercise the offset branch with a pinned header at 320px.
    const pinnedHeader = width === 320;
    if (pinnedHeader) await page.addStyleTag({ content: '.topbar { position: sticky; top: 0; z-index: 2; }' });
    await observeScroll();
    const behavior = reducedMotion === 'reduce' ? 'instant' : 'smooth';

    await page.getByLabel('Suspicious message').fill('Please send your OTP immediately.');
    await submitOnMobile(behavior, pinnedHeader);
    await submitOnMobile(behavior, pinnedHeader);

    await page.getByRole('button', { name: 'URL', exact: true }).click();
    await page.getByLabel('Suspicious URL').fill('https://sbi.co.in.attacker.example/secure');
    await submitOnMobile(behavior, pinnedHeader);

    for (const name of ['QR code', 'Screenshot']) {
      await page.getByRole('button', { name, exact: true }).click();
      await page.getByRole('button', { name: 'Try a synthetic example' }).click();
      await page.getByLabel('Review extracted content').waitFor({ timeout: 60_000 });
      if (name === 'Screenshot') await page.getByRole('checkbox').check();
      await submitOnMobile(behavior, pinnedHeader);
    }
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(root);
  await page.getByLabel('Suspicious message').fill('Please send your OTP immediately.');
  await results.evaluate(panel => window.scrollTo({ top: window.scrollY + panel.getBoundingClientRect().top - 40, behavior: 'instant' }));
  const before = await page.evaluate(() => window.scrollY);
  await observeScroll();
  await submit.click();
  await score.waitFor();
  await page.waitForFunction(() => document.activeElement === document.querySelector('.results'));
  assert.deepEqual(await page.evaluate(() => window.resultScrolls), []);
  assert.equal(await page.evaluate(() => window.scrollY), before);
}

async function verifyOffline(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const requests = [];
  context.on('request', request => requests.push({ url: request.url(), body: request.postData(), method: request.method() }));
  try {
    await page.goto(root);
    const manifest = await (await page.request.get(root + '/manifest.webmanifest')).json();
    assert.equal(manifest.display, 'standalone');
    assert(manifest.icons.some(icon => icon.sizes === '512x512'));
    await page.getByText('Ready for offline scans', { exact: true }).waitFor({ timeout: 90_000 });
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('region', { name: 'Detection benchmark' }).waitFor();
    await page.getByLabel('Suspicious message').fill('Send your OTP: 427891 immediately.');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await page.locator('.result-header').getByText('Rules + local ML', { exact: true }).waitFor();
    await page.getByRole('region', { name: 'How this could unfold' }).waitFor();
    const downloadEvent = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download safety report' }).click();
    const offlineReport = await downloadEvent;
    assert(!(await readFile(await offlineReport.path(), 'utf-8')).includes('427891'));
    await page.getByRole('button', { name: 'URL', exact: true }).click();
    await page.getByLabel('Suspicious URL').fill('https://phonpe.example');
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await page.getByText('Rule-based analysis', { exact: true }).waitFor();
    await page.getByText('Possible brand lookalike', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'QR code', exact: true }).click();
    await page.getByRole('button', { name: 'Try a synthetic example' }).click();
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await page.getByText('UPI payment instruction', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Screenshot', exact: true }).click();
    await page.getByRole('button', { name: 'Try a synthetic example' }).click();
    const reviewed = page.getByLabel('Review extracted content');
    await reviewed.waitFor({ timeout: 60_000 });
    assert.match(await reviewed.inputValue(), /OTP/i);
    const fixture = await context.newPage();
    await fixture.setContent('<body lang="hi" style="width:850px;height:180px;font:54px Nirmala UI,sans-serif">नमस्ते। अपना ओटीपी दर्ज करें।</body>');
    const image = await fixture.locator('body').screenshot();
    await fixture.close();
    await page.locator('input[type=file]').setInputFiles({ name: 'offline.png', mimeType: 'image/png', buffer: image });
    await page.waitForFunction(() => /[\u0900-\u097F]{2,}/u.test(document.querySelector('#artifact')?.value ?? ''), undefined, { timeout: 60000 });
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Analyse for scams' }).click();
    await page.locator('.result-header').getByText('Rules + local ML', { exact: true }).waitFor();
    // Blob downloads and about:blank do not make a network request.
    const network = requests.filter(request => /^https?:/u.test(request.url));
    assert(network.length > 0);
    assert.deepEqual(network.filter(request => new URL(request.url).origin !== root || request.method !== 'GET' || request.body || /427891|demo%40upi|training%40invalid/i.test(request.url))
      .map(request => ({ origin: new URL(request.url).origin, method: request.method })), []);
    const storage = await page.evaluate(async () => ({
      preferences: Object.keys(localStorage),
      keys: (await Promise.all((await caches.keys()).map(async name => (await (await caches.open(name)).keys()).map(request => request.url)))).flat(),
    }));
    assert.deepEqual(storage.preferences, []);
    assert(storage.keys.every(key => !key.includes('427891') && !key.includes('/api/')));
  } finally {
    await context.close();
  }
}

async function start() {
  const server = spawn(process.execPath, ['--import', './scripts/no-telemetry.mjs', 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '3101'], {
    stdio: 'inherit', windowsHide: true,
  });
  try {
    for (let i = 0; i < 60; i++) {
      if (await fetch(root).then(response => response.ok).catch(() => false)) return await run();
      await delay(250);
    }
    throw new Error('Production server did not accept connections');
  } finally {
    server.kill();
  }
}

(existing || target ? run() : start()).catch(error => { console.error(error); process.exitCode = 1; });
