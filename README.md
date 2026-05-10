# domain-screenshot-tool

Capture screenshots of any public domain. Works as a standalone utility, a Next.js drop-in route handler, or a CLI.

## Install

```bash
git clone https://github.com/hijacker-mills/domain-screenshot-tool.git
cd domain-screenshot-tool
npm install
npm run build
```

---

## Usage

### 1. Next.js route handler (drop-in)

Copy `src/next/index.ts` into your Next.js project or import directly after building:

```ts
// app/api/screenshot/route.ts
export { GET, POST, DELETE } from "./domain-screenshot-tool/src/next";
```

Add to `next.config.mjs`:

```js
const nextConfig = {
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
};
export default nextConfig;
```

Set in `.env.local`:

```
SCREENSHOT_API_KEY=your-secret-key
```

Add to `vercel.json` (required for Vercel — extends the default 10s function timeout):

```json
{
  "functions": {
    "app/api/screenshot/route.ts": { "maxDuration": 60 }
  }
}
```

**API:**

```bash
# Capture a screenshot
curl -X POST https://your-app.com/api/screenshot \
  -H "Authorization: Bearer your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'

# Get cached screenshot
curl "https://your-app.com/api/screenshot?url=https://example.com" \
  -H "Authorization: Bearer your-secret-key"

# Delete from cache
curl -X DELETE "https://your-app.com/api/screenshot?url=https://example.com" \
  -H "Authorization: Bearer your-secret-key"
```

---

### 2. Utility functions

```ts
import { screenshotUrl, assertSafeUrl, SSRFError } from "./src";

// Validate URL is safe before screenshotting untrusted input
await assertSafeUrl("https://example.com");

const dataUri = await screenshotUrl("https://example.com", {
  width: 1280,   // viewport width (default: 1280)
  height: 800,   // viewport height (default: 800)
  quality: 75,   // JPEG quality 0-100 (default: 75)
  timeout: 8000, // page load timeout in ms (default: 8000)
});
// returns "data:image/jpeg;base64,..."
```

---

### 3. CLI

```bash
node dist/cli.js example.com
node dist/cli.js example.com --output ./shot.jpg --width 1440 --quality 90
```

**Options:**

| Flag | Default | Description |
|---|---|---|
| `--output` | `<domain>.jpg` | Output file path |
| `--width` | `1280` | Viewport width in px |
| `--height` | `800` | Viewport height in px |
| `--quality` | `75` | JPEG quality (0–100) |
| `--timeout` | `8000` | Page load timeout in ms |

---

## Security

- All URLs are checked against private IP ranges (RFC-1918, loopback, link-local, AWS metadata endpoint) before any browser is launched — prevents SSRF attacks.
- Fonts and media are blocked during capture to reduce screenshot time.
- The Next.js handler requires a bearer token (`SCREENSHOT_API_KEY`) — always set this in production.
