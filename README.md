# domain-screenshot-tool

Capture screenshots of any public domain. Works as a standalone utility, a Next.js drop-in route handler, or a CLI.

## Install

```bash
npm install domain-screenshot-tool
```

---

## Usage

### 1. Next.js route handler (drop-in)

Create `app/api/screenshot/route.ts` in your Next.js project:

```ts
export { GET, POST, DELETE } from "domain-screenshot-tool/next";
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

Add to `vercel.json` (needed for Vercel's timeout limit):

```json
{
  "functions": {
    "app/api/screenshot/route.ts": { "maxDuration": 60 }
  }
}
```

**API:**

```bash
# Capture
curl -X POST https://your-app.com/api/screenshot \
  -H "Authorization: Bearer your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com"}'

# Get cached
curl "https://your-app.com/api/screenshot?url=https://example.com" \
  -H "Authorization: Bearer your-secret-key"

# Delete cache
curl -X DELETE "https://your-app.com/api/screenshot?url=https://example.com" \
  -H "Authorization: Bearer your-secret-key"
```

---

### 2. Utility functions

```ts
import { screenshotUrl, assertSafeUrl, SSRFError } from "domain-screenshot-tool";

// SSRF check before screenshotting untrusted input
await assertSafeUrl("https://example.com");

const dataUri = await screenshotUrl("https://example.com", {
  width: 1280,
  height: 800,
  quality: 75,   // JPEG quality
  timeout: 8000, // ms
});
// → "data:image/jpeg;base64,..."
```

---

### 3. CLI

```bash
npx screenshot-domain example.com
npx screenshot-domain example.com --output ./shot.jpg --width 1440 --quality 90
```

---

## Security

- All URLs are validated against private IP ranges (RFC-1918, loopback, link-local, AWS metadata) before any browser is launched.
- Fonts and media are blocked to reduce capture time.
- The Next.js handler requires a bearer token (`SCREENSHOT_API_KEY`) — set it, or your endpoint is public.
