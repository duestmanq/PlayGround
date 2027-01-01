#!/usr/bin/env bash
# Capture final desktop/mobile PNGs of CAPTURE_URL into CAPTURE_DIR.
#
# Exit codes: 0 success, 75 temporary navigation/browser infrastructure failure
# (safe to retry), 1 script or rendering defect.
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"

if [[ -z "${CAPTURE_URL:-}" ]]; then
  printf '[capture] CAPTURE_URL is required\n' >&2
  exit 1
fi
if [[ -z "${CAPTURE_DIR:-}" ]]; then
  printf '[capture] CAPTURE_DIR is required\n' >&2
  exit 1
fi

# Prefix every command with its name and report per-command wall-clock times.
# Bash's built-in time works even where /usr/bin/time is only a no-op wrapper.
TIMEFORMAT=$'  real %3R s | user %3U s | sys %3S s'
timed() {
  printf '\n[capture][timing] %s\n' "$*" >&2
  local status=0
  time "$@" || status=$?
  return "$status"
}

# The controller normally creates this directory, but capture.sh also works
# when invoked by hand. Never leave screenshots from an earlier run behind.
timed mkdir -p "$CAPTURE_DIR"
timed rm -f "$CAPTURE_DIR/final-desktop.png" "$CAPTURE_DIR/final-mobile.png"

status=0
timed node --input-type=module - "$SCRIPT_DIR" <<'NODE' || status=$?
import { createRequire } from 'node:module'
import { readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, resolve } from 'node:path'

const EXIT_RENDERING = 1
const EXIT_TRANSIENT = 75
const projectRoot = realpathSync(resolve(process.argv[2] || process.cwd()))
const captureUrl = process.env.CAPTURE_URL || ''
const captureDirInput = process.env.CAPTURE_DIR || ''
const captureDir = captureDirInput ? resolve(captureDirInput) : ''

const VIEWS = [
  { name: 'desktop', width: 1280, height: 900, isMobile: false, hasTouch: false },
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true }
]

class CaptureFailure extends Error {
  constructor(message, exitCode) {
    super(message)
    this.name = 'CaptureFailure'
    this.exitCode = exitCode
  }
}

const fail = (message, exitCode) => { throw new CaptureFailure(message, exitCode) }

function isTransientError(error) {
  if (error instanceof CaptureFailure) return error.exitCode === EXIT_TRANSIENT
  if (error?.name === 'TimeoutError') return true
  const message = String(error?.message || error || '')
  return /net::ERR_|ERR_CONNECTION|ERR_NAME_NOT_RESOLVED|ERR_TIMED_OUT|ERR_INTERNET_DISCONNECTED|ERR_SSL|ERR_HTTP2|ERR_EMPTY_RESPONSE|Timeout \d+ms exceeded|Target page, context or browser has been closed|Target closed|Browser has been closed|browser has disconnected|socket hang up|ECONNRESET|ECONNREFUSED|ENOTFOUND|ETIMEDOUT/i.test(message)
}

function isInside(parent, child) {
  const rel = relative(parent, child)
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

function validateInputs() {
  if (!captureUrl) fail('CAPTURE_URL is required', EXIT_RENDERING)
  if (!captureDirInput) fail('CAPTURE_DIR is required', EXIT_RENDERING)

  let parsed
  try {
    parsed = new URL(captureUrl)
  } catch {
    fail(`CAPTURE_URL is not a valid URL: ${captureUrl}`, EXIT_RENDERING)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    fail(`CAPTURE_URL must use http or https: ${captureUrl}`, EXIT_RENDERING)
  }

  let captureDirReal
  try {
    captureDirReal = realpathSync(captureDir)
  } catch (error) {
    fail(`CAPTURE_DIR is not accessible (${captureDir}): ${error.message}`, EXIT_RENDERING)
  }
  if (isInside(projectRoot, captureDirReal)) {
    fail(`CAPTURE_DIR must be outside the project source (${projectRoot}): ${captureDir}`, EXIT_RENDERING)
  }
}

function loadPlaywright() {
  const runtimeDir = join(homedir(), '.local/share/omgithub-playwright')
  try {
    const require = createRequire(join(runtimeDir, 'package.json'))
    const { chromium } = require('playwright')
    return { chromium, runtimeDir }
  } catch (error) {
    fail(`cannot load Playwright from ${runtimeDir}: ${error.message}`, EXIT_RENDERING)
  }
}

function browserOptions(runtimeDir) {
  let options = {}
  try {
    const configName = process.platform === 'darwin' ? 'metal.json' : 'linux.json'
    const config = JSON.parse(readFileSync(join(runtimeDir, configName), 'utf8'))
    options = { ...(config?.browser?.launchOptions || {}) }
  } catch (error) {
    console.error(`[capture] note: using Chromium defaults (${error.message})`)
  }

  if (process.platform === 'linux') {
    if (!process.env.DISPLAY) {
      try { process.env.DISPLAY = ':' + readFileSync(join(runtimeDir, 'display'), 'utf8').trim() } catch {}
    }
    // The same software-rendered settings the runtime uses for static captures.
    options.args = [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-gpu-compositing',
      '--disable-gpu-rasterization',
      '--enable-unsafe-webgpu'
    ]
  }

  options.headless = options.headless ?? true
  options.timeout = 30000
  return options
}

async function waitForRendered(page, view, pageErrors) {
  try {
    await page.waitForLoadState('load', { timeout: 20000 })
  } catch (error) {
    if (error?.name === 'TimeoutError') {
      fail(`${view.name}: load event did not fire within 20s`, EXIT_TRANSIENT)
    }
    throw error
  }

  for (const selector of ['#task-form', '#hero-title', '.list-card', '#task-input', '.tabs']) {
    try {
      await page.locator(selector).first().waitFor({ state: 'visible', timeout: 15000 })
    } catch (error) {
      if (error?.name === 'TimeoutError') {
        let title = ''
        try { title = await page.title() } catch {}
        fail(`${view.name}: app did not render (${selector} was not visible within 15s; page title: ${JSON.stringify(title)})`, EXIT_RENDERING)
      }
      throw error
    }
  }

  // Let web fonts and the first paint settle before checking the layout.
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 2500))])
    }
    await Promise.race([
      new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      new Promise(resolve => setTimeout(resolve, 500))
    ])
  })

  const snapshot = await page.evaluate(() => {
    const inspect = selector => {
      const element = document.querySelector(selector)
      if (!element) return { found: false, visible: false, text: '' }
      const style = getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      return {
        found: true,
        visible: style.display !== 'none' && style.visibility !== 'hidden' &&
          Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0,
        text: (element.innerText || element.textContent || '').replace(/\s+/g, ' ').trim()
      }
    }
    const input = document.querySelector('#task-input')
    return {
      title: document.title,
      readyState: document.readyState,
      bodyTextLength: (document.body?.innerText || '').replace(/\s+/g, ' ').trim().length,
      form: inspect('#task-form'),
      input: inspect('#task-input'),
      heading: inspect('#hero-title'),
      card: inspect('.list-card'),
      tabs: inspect('.tabs'),
      inputEditable: Boolean(input && !input.disabled && !input.readOnly),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      scrollWidth: document.documentElement.scrollWidth
    }
  })

  const problems = []
  if (!/daylist/i.test(snapshot.title)) problems.push(`unexpected title ${JSON.stringify(snapshot.title)}`)
  if (snapshot.readyState !== 'complete') problems.push(`document is ${snapshot.readyState}`)
  if (snapshot.bodyTextLength < 40) problems.push('too little rendered text')
  if (!snapshot.form.visible) problems.push('task form is missing or hidden')
  if (!snapshot.input.visible || !snapshot.inputEditable) problems.push('task input is missing, hidden, or not editable')
  if (!snapshot.heading.visible || !/make space for/i.test(snapshot.heading.text)) problems.push('hero heading is missing')
  if (!snapshot.card.visible) problems.push('todo card is missing or hidden')
  if (!snapshot.tabs.visible) problems.push('filter tabs are missing or hidden')
  if (snapshot.viewport.width !== view.width || snapshot.viewport.height !== view.height) {
    problems.push(`viewport is ${snapshot.viewport.width}x${snapshot.viewport.height}, expected ${view.width}x${view.height}`)
  }
  if (snapshot.scrollWidth > snapshot.viewport.width + 1) {
    problems.push(`horizontal overflow (${snapshot.scrollWidth}px > ${snapshot.viewport.width}px)`)
  }
  if (pageErrors.length) problems.push(`page error: ${pageErrors[0]}`)
  if (problems.length) fail(`${view.name}: rendering defect: ${problems.join('; ')}`, EXIT_RENDERING)
}

function verifyPng(file, bytes, view) {
  let fileBytes
  try {
    fileBytes = readFileSync(file)
  } catch (error) {
    fail(`${view.name}: screenshot was not written (${file}): ${error.message}`, EXIT_RENDERING)
  }
  if (!bytes?.length || fileBytes.length < 1024 || fileBytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    fail(`${view.name}: screenshot is empty or not a PNG (${file})`, EXIT_RENDERING)
  }
  const width = fileBytes.readUInt32BE(16)
  const height = fileBytes.readUInt32BE(20)
  if (width !== view.width || height !== view.height) {
    fail(`${view.name}: screenshot is ${width}x${height}, expected ${view.width}x${view.height}`, EXIT_RENDERING)
  }
  return fileBytes.length
}

async function captureView(browser, view) {
  const context = await browser.newContext({
    viewport: { width: view.width, height: view.height },
    screen: { width: view.width, height: view.height },
    deviceScaleFactor: 1,
    isMobile: view.isMobile,
    hasTouch: view.hasTouch,
    locale: 'en-US',
    colorScheme: 'light'
  })

  try {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    page.setDefaultNavigationTimeout(45000)

    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error?.message || String(error)))

    let response
    try {
      // Open the exact URL requested, without middleware, routing, or retries.
      response = await page.goto(captureUrl, { waitUntil: 'domcontentloaded', timeout: 45000 })
    } catch (error) {
      fail(`${view.name}: navigation failed: ${error.message}`, isTransientError(error) ? EXIT_TRANSIENT : EXIT_RENDERING)
    }
    if (!response) fail(`${view.name}: navigation returned no HTTP response`, EXIT_TRANSIENT)

    const httpStatus = response.status()
    if (httpStatus < 200 || httpStatus >= 300) {
      const transient = httpStatus === 408 || httpStatus === 425 || httpStatus === 429 || httpStatus >= 500
      fail(`${view.name}: HTTP ${httpStatus} from ${captureUrl}`, transient ? EXIT_TRANSIENT : EXIT_RENDERING)
    }

    await waitForRendered(page, view, pageErrors)
    await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {})
    await page.waitForTimeout(350)

    if (pageErrors.length) {
      fail(`${view.name}: rendering defect: page error: ${pageErrors[0]}`, EXIT_RENDERING)
    }

    const outputFile = join(captureDir, `final-${view.name}.png`)
    let bytes
    try {
      bytes = await page.screenshot({
        path: outputFile,
        type: 'png',
        fullPage: false,
        animations: 'disabled',
        timeout: 30000
      })
    } catch (error) {
      fail(`${view.name}: screenshot failed: ${error.message}`, isTransientError(error) ? EXIT_TRANSIENT : EXIT_RENDERING)
    }

    const size = verifyPng(outputFile, bytes, view)
    console.log(`[capture] ${view.name}: ${view.width}x${view.height} -> ${outputFile} (${size} bytes, HTTP ${httpStatus})`)
  } finally {
    await context.close().catch(error => {
      console.error(`[capture] note: context close failed: ${error.message}`)
    })
  }
}

let browser = null
let exitCode = 0
try {
  validateInputs()
  const { chromium, runtimeDir } = loadPlaywright()

  try {
    browser = await chromium.launch(browserOptions(runtimeDir))
  } catch (error) {
    fail(`browser launch failed: ${error.message}`, EXIT_TRANSIENT)
  }

  for (const view of VIEWS) await captureView(browser, view)
} catch (error) {
  exitCode = isTransientError(error) ? EXIT_TRANSIENT : EXIT_RENDERING
  if (error instanceof CaptureFailure) exitCode = error.exitCode
  const label = exitCode === EXIT_TRANSIENT ? 'temporary failure (retryable)' : 'failed'
  console.error(`[capture] ${label}: ${error?.message || error}`)
} finally {
  if (browser) {
    try {
      await browser.close()
    } catch (error) {
      console.error(`[capture] note: browser close failed: ${error.message}`)
    }
  }
}
process.exitCode = exitCode
NODE

if (( status != 0 )); then
  printf '[capture] exiting with status %d\n' "$status" >&2
fi
exit "$status"
