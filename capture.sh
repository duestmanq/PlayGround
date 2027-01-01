#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$PROJECT_DIR"

: "${CAPTURE_URL:?CAPTURE_URL is required}"
: "${CAPTURE_DIR:?CAPTURE_DIR is required}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node - "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
const { accessSync, constants, existsSync, readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { createRequire } = require('node:module');

const [url, output] = process.argv.slice(2);
const log = (label, started) => console.log(`[timing] ${label}: ${Date.now() - started} ms`);
const defect = (message, cause) => {
  const error = new Error(message);
  if (cause) error.cause = cause;
  error.exitCode = 1;
  return error;
};
const transient = (message, cause) => {
  const error = message instanceof Error ? message : new Error(message);
  if (cause) error.cause = cause;
  error.exitCode = 75;
  return error;
};

let origin;
try {
  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('CAPTURE_URL must use http or https');
  origin = parsed.origin;
} catch (error) {
  console.error(`Invalid CAPTURE_URL: ${error.message}`);
  process.exit(1);
}

let chromium, launchOptions;
try {
  const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
  const runtimeRequire = createRequire(join(runtime, 'package.json'));
  ({ chromium } = runtimeRequire('playwright'));
  const config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'));
  if (process.platform === 'linux' && !process.env.DISPLAY) {
    process.env.DISPLAY = ':' + readFileSync(join(runtime, 'display'), 'utf8').trim();
  }
  launchOptions = { ...config.browser.launchOptions, timeout: 30000 };
} catch (error) {
  console.error(`Browser runtime unavailable: ${error.message}`);
  process.exit(75);
}

// The preinstalled Chromium revision can be newer than the one the CLI bundle expects.
function findChromium(cache) {
  try {
    return readdirSync(cache)
      .filter(name => /^chromium-\d+$/.test(name))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
      .map(name => join(cache, name, 'chrome-linux64', 'chrome'))
      .find(path => {
        try { accessSync(path, constants.X_OK); return true; } catch { return false; }
      });
  } catch {
    return undefined;
  }
}

try {
  if (!launchOptions.executablePath) {
    const expected = chromium.executablePath();
    if (!existsSync(expected)) {
      const fallback = findChromium(process.env.PLAYWRIGHT_BROWSERS_PATH || join(process.env.HOME, '.cache/ms-playwright'));
      if (fallback) {
        launchOptions.executablePath = fallback;
        delete launchOptions.channel;
      }
    }
  }
} catch { /* Let chromium.launch report missing browser infrastructure. */ }

const views = [['desktop', 1440, 900], ['mobile', 390, 844]];
let browser;
let exitCode = 0;

async function capture(context, name, width, height) {
  const failures = [];
  let started = Date.now();
  let page;
  try {
    page = await context.newPage();
  } catch (error) {
    throw transient(`New page failed (${name}): ${error.message}`);
  }
  log(`new page ${name}`, started);
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => {
    console.error(`[pageerror ${name}] ${error.message}`);
    failures.push(`page error: ${error.message}`);
  });
  page.on('response', response => {
    if (response.status() < 400) return;
    try {
      if (new URL(response.url()).origin === origin) failures.push(`HTTP ${response.status()}: ${response.url()}`);
    } catch { /* Ignore non-HTTP responses such as data: URLs. */ }
  });

  let response;
  started = Date.now();
  try {
    response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  } catch (error) {
    throw transient(`Navigation failed (${name}): ${error.message}`);
  }
  log(`navigate ${name}`, started);
  if (!response) throw transient(`No response loading ${url} (${name})`);
  if (!response.ok()) {
    const status = response.status();
    const error = new Error(`HTTP ${status} loading ${url} (${name})`);
    error.exitCode = [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1;
    throw error;
  }

  started = Date.now();
  try {
    await page.locator('body').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('main').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('#roll').waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForFunction(
      () => document.readyState === 'complete' && document.fonts.status === 'loaded' && document.querySelectorAll('#die i').length > 0,
      null,
      { timeout: 15000 }
    );
    await page.waitForTimeout(500);
  } catch (error) {
    if (!browser.isConnected()) throw transient(`Browser disconnected while rendering (${name}): ${error.message}`);
    throw defect(`Rendered content not ready (${name}): ${error.message}`);
  }
  log(`render wait ${name}`, started);

  if (failures.length) throw defect(`Page reported errors (${name}): ${failures.join('; ')}`);

  const file = join(output, `final-${name}.png`);
  started = Date.now();
  try {
    await page.screenshot({ path: file, type: 'png', timeout: 30000 });
  } catch (error) {
    if (error.name === 'TimeoutError' || !browser.isConnected()) throw transient(`Screenshot failed (${name}): ${error.message}`);
    throw defect(`Screenshot failed (${name}): ${error.message}`);
  }
  log(`screenshot ${name}`, started);

  try {
    const data = readFileSync(file);
    if (data.length < 24 || data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error('file is not a PNG');
    console.log(`Captured ${name} ${width}x${height}: ${file} (${data.length} bytes)`);
  } catch (error) {
    throw defect(`Captured screenshot is invalid (${name}): ${error.message}`);
  }
}

(async () => {
  try {
    let started = Date.now();
    try {
      browser = await chromium.launch(launchOptions);
    } catch (error) {
      throw transient(`Browser launch failed: ${error.message}`);
    }
    log('browser launch', started);

    for (const [name, width, height] of views) {
      started = Date.now();
      let context;
      try {
        context = await browser.newContext({ viewport: { width, height } });
      } catch (error) {
        throw transient(`Browser context failed (${name}): ${error.message}`);
      }
      log(`new context ${name}`, started);
      try {
        await capture(context, name, width, height);
      } finally {
        started = Date.now();
        await context.close().catch(error => {
          console.error(`Context close failed (${name}): ${error.message}`);
          if (!exitCode) exitCode = 75;
        });
        log(`close context ${name}`, started);
      }
    }
  } catch (error) {
    console.error(error.message || String(error));
    exitCode = error.exitCode || 1;
  } finally {
    if (browser) {
      const started = Date.now();
      try {
        await browser.close();
        log('browser close', started);
      } catch (error) {
        console.error(`Browser close failed: ${error.message}`);
        if (!exitCode) exitCode = 75;
      }
    }
  }
  process.exit(exitCode);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
NODE
