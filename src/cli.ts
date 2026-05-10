#!/usr/bin/env node
/**
 * CLI usage:
 *   npx screenshot-domain example.com
 *   npx screenshot-domain https://example.com --output ./out.jpg
 *   npx screenshot-domain example.com --width 1440 --height 900 --quality 90
 */

import * as fs from "fs";
import * as path from "path";
import { screenshotUrl } from "./screenshot";
import { assertSafeUrl, SSRFError } from "./ssrf-guard";

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    console.log(`
Usage: screenshot-domain <domain> [options]

Options:
  --output <path>     Output file path (default: <domain>.jpg)
  --width  <px>       Viewport width  (default: 1280)
  --height <px>       Viewport height (default: 800)
  --quality <0-100>   JPEG quality    (default: 75)
  --timeout <ms>      Page timeout    (default: 8000)
`);
    process.exit(0);
  }

  const domain = args[0];
  const get = (flag: string) => {
    const i = args.indexOf(flag);
    return i !== -1 ? args[i + 1] : undefined;
  };

  const targetUrl = domain.startsWith("http") ? domain : `https://${domain}`;
  const outputPath = get("--output") ?? `${domain.replace(/[^a-z0-9]/gi, "_")}.jpg`;
  const width = parseInt(get("--width") ?? "1280", 10);
  const height = parseInt(get("--height") ?? "800", 10);
  const quality = parseInt(get("--quality") ?? "75", 10);
  const timeout = parseInt(get("--timeout") ?? "8000", 10);

  console.log(`Capturing ${targetUrl}…`);

  try {
    await assertSafeUrl(targetUrl);
  } catch (e) {
    console.error(`Error: ${e instanceof SSRFError ? e.message : String(e)}`);
    process.exit(1);
  }

  try {
    const dataUri = await screenshotUrl(targetUrl, { width, height, quality, timeout });
    const base64 = dataUri.replace(/^data:image\/jpeg;base64,/, "");
    const absPath = path.resolve(outputPath);
    fs.writeFileSync(absPath, Buffer.from(base64, "base64"));
    console.log(`Saved to ${absPath}`);
  } catch (e) {
    console.error(`Screenshot failed: ${String(e)}`);
    process.exit(1);
  }
}

main();
