#!/usr/bin/env node
// Opens one URL in a headless browser, waits for fonts, checks layout at
// desktop and mobile viewports, and writes screenshots plus report.json.
// Usage: node check-ui-browser.mjs --url <url> --out <dir>
// Missing Playwright or a browser: prints a clear message and exits 2.

import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DEFAULT_VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "390x844", width: 390, height: 844 },
  { name: "375x812", width: 375, height: 812 },
  { name: "360x640", width: 360, height: 640 },
];

const HELP = `Usage: node check-ui-browser.mjs --url <url> --out <dir>
       node check-ui-browser.mjs <url> <dir>

Opens the URL, waits for document.fonts.ready, and checks each viewport:
  1440x900, 390x844, 375x812, 360x640

Checks horizontal overflow (scrollWidth <= clientWidth), broken images,
console errors, failed network requests (4xx/5xx), overlapping elements,
clipped text, and unsafe javascript: or protocol-relative URLs.

Writes one PNG per viewport and report.json into the output folder.
The output folder must sit outside the git repo.

Options:
  --url <url>         Page to open (http, https, or file)
  --out <dir>         Scratch folder for screenshots and report.json
  --viewport <WxH>    Extra or replacement viewport. Repeatable.
                      When given, only the named viewports run.
  --help              Show this help

Exit codes:
  0  checks ran (report.json may still list layout problems)
  1  usage error, the output folder is inside the git repo, or the page failed to open
  2  Playwright or a browser is not available
`;

function printHelp() {
  process.stdout.write(HELP);
}

function parseViewport(text) {
  const match = /^(\d+)x(\d+)$/.exec(text);
  if (!match) {
    throw new Error(`viewport must look like 1440x900, got ${text}`);
  }
  const width = Number(match[1]);
  const height = Number(match[2]);
  return { name: `${width}x${height}`, width, height };
}

function parseArgs(argv) {
  const options = { url: null, outDir: null, viewports: [], help: false };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--url") {
      options.url = argv[++i];
      continue;
    }
    if (arg === "--out") {
      options.outDir = argv[++i];
      continue;
    }
    if (arg === "--viewport") {
      options.viewports.push(parseViewport(argv[++i] ?? ""));
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`unknown option ${arg}`);
    }
    positional.push(arg);
  }
  if (!options.url && positional[0]) options.url = positional[0];
  if (!options.outDir && positional[1]) options.outDir = positional[1];
  if (positional.length > 2) {
    throw new Error("too many arguments");
  }
  return options;
}

function findGitRoot(startDir) {
  let dir = path.resolve(startDir);
  while (true) {
    if (fs.existsSync(path.join(dir, ".git"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function isInside(parent, child) {
  const relative = path.relative(path.resolve(parent), path.resolve(child));
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function unavailable(reason) {
  const payload = { ok: false, reason };
  process.stderr.write(`check-ui-browser: ${reason}\n`);
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exit(2);
}

async function importIfPresent(specifier) {
  try {
    return await import(specifier);
  } catch (error) {
    if (error && (error.code === "ERR_MODULE_NOT_FOUND" || error.code === "MODULE_NOT_FOUND")) {
      return null;
    }
    throw error;
  }
}

function playwrightApi(loaded) {
  if (!loaded) return null;
  if (loaded.chromium) return loaded;
  if (loaded.default && loaded.default.chromium) return loaded.default;
  return loaded;
}

async function loadPlaywright() {
  for (const name of ["playwright", "playwright-core"]) {
    const loaded = playwrightApi(await importIfPresent(name));
    if (loaded) return loaded;
  }

  const searchRoots = [process.cwd(), path.dirname(fileURLToPath(import.meta.url))];
  for (const root of searchRoots) {
    const requireFromRoot = createRequire(path.join(root, "package.json"));
    for (const name of ["playwright", "playwright-core"]) {
      try {
        const resolved = requireFromRoot.resolve(name);
        const loaded = playwrightApi(await importIfPresent(pathToFileURL(resolved).href));
        if (loaded) return loaded;
      } catch (error) {
        if (error && error.code !== "MODULE_NOT_FOUND" && error.code !== "ERR_MODULE_NOT_FOUND") {
          throw error;
        }
      }
    }
  }
  return null;
}

async function launchBrowser(chromium) {
  const attempts = [
    { headless: true },
    { headless: true, channel: "chrome" },
    { headless: true, channel: "chromium" },
  ];
  if (process.platform === "win32") {
    attempts.push({ headless: true, channel: "msedge" });
  }
  let lastError = null;
  for (const options of attempts) {
    try {
      return await chromium.launch(options);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error("Could not launch Chromium, Chrome, or Edge");
}

function collectPageIssues() {
  const isVisible = (element) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  const overlaps = [];
  const candidates = Array.from(document.querySelectorAll("body *")).filter((element) => {
    if (!isVisible(element)) return false;
    const tag = element.tagName.toLowerCase();
    if (["script", "style", "link", "meta", "noscript", "br", "source"].includes(tag)) {
      return false;
    }
    const text = (element.innerText || "").trim();
    const interactive = element.matches("a, button, input, select, textarea, [role='button'], img, svg");
    return text.length > 0 || interactive;
  });

  for (let i = 0; i < candidates.length; i += 1) {
    for (let j = i + 1; j < candidates.length; j += 1) {
      const a = candidates[i];
      const b = candidates[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const overlapX = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const overlapY = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (overlapX > 2 && overlapY > 2) {
        overlaps.push({
          a: describe(a),
          b: describe(b),
          overlapX: Math.round(overlapX),
          overlapY: Math.round(overlapY),
        });
      }
      if (overlaps.length >= 25) break;
    }
    if (overlaps.length >= 25) break;
  }

  const clippedText = [];
  for (const element of document.querySelectorAll("body *")) {
    if (!isVisible(element)) continue;
    const text = (element.innerText || "").trim();
    if (!text) continue;
    const style = getComputedStyle(element);
    const clipsX = ["hidden", "clip"].includes(style.overflowX) || ["hidden", "clip"].includes(style.overflow);
    const clipsY = ["hidden", "clip"].includes(style.overflowY) || ["hidden", "clip"].includes(style.overflow);
    const overflowX = element.scrollWidth > element.clientWidth + 1;
    const overflowY = element.scrollHeight > element.clientHeight + 1;
    if ((clipsX && overflowX) || (clipsY && overflowY)) {
      clippedText.push({
        element: describe(element),
        text: text.slice(0, 80),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        scrollHeight: element.scrollHeight,
        clientHeight: element.clientHeight,
      });
    }
    if (clippedText.length >= 25) break;
  }

  const brokenImages = Array.from(document.images)
    .filter((image) => image.complete && image.naturalWidth === 0)
    .map((image) => ({ src: image.currentSrc || image.src || "", alt: image.alt || "" }));

  const unsafeUrls = [];
  for (const element of document.querySelectorAll("[href], [src], [action]")) {
    for (const attr of ["href", "src", "action"]) {
      const value = element.getAttribute(attr);
      if (!value) continue;
      const trimmed = value.trim();
      if (/^javascript:/i.test(trimmed) || trimmed.startsWith("//")) {
        unsafeUrls.push({ element: describe(element), attr, value: trimmed });
      }
    }
  }

  const root = document.documentElement;
  return {
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
    horizontalOverflow: root.scrollWidth > root.clientWidth,
    brokenImages,
    overlaps,
    clippedText,
    unsafeUrls,
  };

  function describe(element) {
    const id = element.id ? `#${element.id}` : "";
    const cls = element.classList.length ? `.${Array.from(element.classList).slice(0, 2).join(".")}` : "";
    return `${element.tagName.toLowerCase()}${id}${cls}`;
  }
}

async function checkViewport(browser, url, viewport, outDir) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const failedRequests = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    consoleErrors.push(error.message);
  });
  page.on("response", (response) => {
    const status = response.status();
    if (status >= 400) {
      failedRequests.push({ url: response.url(), status });
    }
  });
  page.on("requestfailed", (request) => {
    failedRequests.push({
      url: request.url(),
      status: 0,
      error: request.failure()?.errorText || "request failed",
    });
  });

  try {
    try {
      await page.goto(url, { waitUntil: "load", timeout: 30000 });
    } catch (error) {
      throw new Error(`page failed to open: ${error.message}`);
    }
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    });
    const issues = await page.evaluate(collectPageIssues);
    const screenshot = path.join(outDir, `${viewport.name}.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
    return {
      viewport: viewport.name,
      width: viewport.width,
      height: viewport.height,
      screenshot,
      consoleErrors,
      failedRequests,
      ...issues,
    };
  } finally {
    await context.close();
  }
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`check-ui-browser: ${error.message}\n`);
    printHelp();
    process.exit(1);
  }

  if (options.help) {
    printHelp();
    return;
  }

  if (!options.url || !options.outDir) {
    process.stderr.write("check-ui-browser: --url and --out are required\n");
    printHelp();
    process.exit(1);
  }

  const outDir = path.resolve(options.outDir);
  const gitRoot = findGitRoot(process.cwd());
  if (gitRoot && isInside(gitRoot, outDir)) {
    process.stderr.write(
      `check-ui-browser: output folder ${outDir} is inside the git repo ${gitRoot}. Use a scratch folder outside the repo.\n`,
    );
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });

  const playwright = await loadPlaywright();
  if (!playwright) {
    unavailable(
      "Playwright is not installed. Live browser checks cannot run. Install playwright, or put these checks under Not checked and continue with the static checks.",
    );
  }

  const chromium = playwright.chromium;
  if (!chromium) {
    unavailable("Playwright loaded but chromium is missing. Live browser checks cannot run.");
  }

  let browser;
  try {
    browser = await launchBrowser(chromium);
  } catch (error) {
    unavailable(
      `No browser could be launched (${error.message}). Live browser checks cannot run. Put these checks under Not checked and continue with the static checks.`,
    );
  }

  const viewports = options.viewports.length > 0 ? options.viewports : DEFAULT_VIEWPORTS;
  const results = [];
  try {
    for (const viewport of viewports) {
      results.push(await checkViewport(browser, options.url, viewport, outDir));
    }
  } catch (error) {
    await browser.close();
    process.stderr.write(`check-ui-browser: ${error.message}\n`);
    process.exit(1);
  }
  await browser.close();

  const report = {
    ok: true,
    url: options.url,
    outDir,
    viewports: results,
  };
  const reportPath = path.join(outDir, "report.json");
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

const isDirectRun = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isDirectRun) {
  main().catch((error) => {
    process.stderr.write(`check-ui-browser: ${error.message}\n`);
    process.exit(1);
  });
}
