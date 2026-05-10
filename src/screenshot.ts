import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

export interface ScreenshotOptions {
  width?: number;
  height?: number;
  quality?: number;
  timeout?: number;
}

export async function screenshotUrl(
  url: string,
  options: ScreenshotOptions = {},
): Promise<string> {
  const { width = 1280, height = 800, quality = 75, timeout = 8_000 } = options;

  const browser = await puppeteer.launch({
    args: chromium.args,
    defaultViewport: { width, height },
    executablePath: await chromium.executablePath(),
    headless: chromium.headless,
  });

  try {
    const page = await browser.newPage();

    // Skip fonts and media — faster captures, no visual impact for thumbnails
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      if (["media", "font"].includes(req.resourceType())) req.abort();
      else req.continue();
    });

    await page.goto(url, { waitUntil: "domcontentloaded", timeout });
    const buffer = await page.screenshot({ type: "jpeg", quality });
    return `data:image/jpeg;base64,${Buffer.from(buffer).toString("base64")}`;
  } finally {
    await browser.close();
  }
}
