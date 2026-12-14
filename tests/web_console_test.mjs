// Exercise the packaged site on loopback using a disposable, headless browser.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const archive = fileURLToPath(new URL("../build/arcade-web.zip", import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "arcade-browser-"));
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json"
};
const files = new Set();
const server = createServer((request, response) => {
  const path =
    new URL(request.url, "http://localhost").pathname.slice(1) || "index.html";
  if (!files.has(path)) {
    response.writeHead(404).end();
    return;
  }
  response.setHeader(
    "Content-Type",
    types[extname(path)] || "application/octet-stream"
  );
  response.end(readFileSync(join(folder, path)));
});

function painting(game, width, height) {
  const wide = width > height;
  const ratio = wide ? 16 / 9 : 2 / 3;
  const scale = Math.min(1.4, width / 375, height / 600);
  const card = Math.min(width * (wide ? 0.58 : 0.7), (height - 220 * scale) * ratio);
  const crop = ["-resize", "40x40!", "-depth", "8", "rgb:-"];
  const art = `${game}-${wide ? "landscape" : "portrait"}.webp`;
  const file = fileURLToPath(
    new URL(`../assets/arcade/library/${art}`, import.meta.url)
  );
  const expected = execFileSync("convert", [file, ...crop]);
  const rect = `${Math.round(card)}x${Math.round(card / ratio)}+${Math.round((width - card) / 2)}+${Math.round((height - card / ratio) / 2 - 2 * scale)}`;
  return (pixels) => {
    const actual = execFileSync(
      "convert",
      ["png:-", "-crop", rect, "+repage", ...crop],
      { input: pixels }
    );
    let error = 0;
    for (let i = 0; i < expected.length; i++) {
      error += Math.abs(expected[i] - actual[i]);
    }
    return error / expected.length < 12;
  };
}

let browser;
try {
  execFileSync("unzip", ["-q", archive, "-d", folder]);
  for (const file of readdirSync(folder)) {
    files.add(file);
  }
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    headless: true
  });
  const page = await browser.newPage({ viewport: { width: 1100, height: 680 } });
  await page.route(/^https:/, (route) => route.fulfill({ status: 204 }));
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      console.error(message.text().slice(0, 300));
    }
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  assert.equal(await page.title(), "Arcade");
  async function screenshot(name) {
    const image = await page.screenshot();
    if (process.env.ARCADE_CAPTURES) {
      writeFileSync(join(process.env.ARCADE_CAPTURES, name + ".png"), image);
    }
    assert.deepEqual(errors, []);
    return image;
  }
  async function waitFor(name, predicate) {
    for (let i = 0; i < 60; i++) {
      await page.waitForTimeout(350);
      const pixels = await screenshot(name);
      if (predicate(pixels)) {
        return pixels;
      }
    }
    throw new Error("Timed out waiting for " + name);
  }
  await waitFor("web-consent", (image) => image.length > 100000);
  await page.keyboard.press("Enter");
  await waitFor("web-home", painting("shovey", 1100, 680));
  await page.keyboard.press("ArrowRight");
  await waitFor("web-wurm", painting("wurm", 1100, 680));
  await page.keyboard.press("ArrowLeft");
  await page.setViewportSize({ width: 480, height: 820 });
  const phone = painting("shovey", 480, 820);
  await waitFor("web-phone", phone);
  await page.keyboard.press("Enter");
  await waitFor("web-title", (image) => image.length > 100000 && !phone(image));
  await page.keyboard.press("F1");
  await waitFor("web-back", phone);
  console.log(
    "Arcade browser launcher, navigation, rotation and Shovey round trip passed"
  );
} finally {
  await browser?.close();
  server.close();
  rmSync(folder, { recursive: true, force: true });
}
