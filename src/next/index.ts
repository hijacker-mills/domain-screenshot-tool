/**
 * Drop-in Next.js App Router route handlers.
 *
 * Usage — create app/api/screenshot/route.ts in your Next.js project:
 *
 *   export { GET, POST, DELETE } from "domain-screenshot-tool/next";
 *
 * Requires these env vars:
 *   SCREENSHOT_API_KEY   — bearer token callers must send (or use next-auth session)
 *
 * Endpoints:
 *   GET  /api/screenshot?url=https://example.com  — returns cached base64 JPEG
 *   POST /api/screenshot  { url: "https://example.com" }  — captures + returns
 *   DELETE /api/screenshot?url=https://example.com  — clears cache entry
 *
 * The handler uses an in-memory cache keyed by URL.
 * Swap `cache` for a database/Redis store for persistence across deployments.
 */

import type { NextRequest } from "next/server";
import { screenshotUrl } from "../screenshot";
import { assertSafeUrl, SSRFError } from "../ssrf-guard";

// Simple in-memory cache — replace with MongoDB/Redis for persistence
const cache = new Map<string, string>();

function isAuthorized(request: NextRequest): boolean {
  const apiKey = process.env.SCREENSHOT_API_KEY;
  if (!apiKey) return true; // no key configured → open (set a key in production!)
  const auth = request.headers.get("authorization") ?? "";
  return auth === `Bearer ${apiKey}`;
}

function ok(data: unknown, status = 200): Response {
  return Response.json({ success: true, data }, { status });
}

function err(message: string, status: number): Response {
  return Response.json({ success: false, error: message }, { status });
}

export async function GET(request: NextRequest): Promise<Response> {
  if (!isAuthorized(request)) return err("Unauthorized", 401);

  const url = request.nextUrl.searchParams.get("url");
  if (!url) return err("Missing url query param", 400);

  const cached = cache.get(url);
  if (!cached) return err("Not found — POST this URL first to generate a screenshot", 404);

  return ok({ imageData: cached, url });
}

export async function POST(request: NextRequest): Promise<Response> {
  if (!isAuthorized(request)) return err("Unauthorized", 401);

  let body: { url?: string; options?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return err("Invalid JSON", 400);
  }

  const { url, options } = body;
  if (!url) return err("Missing url in body", 400);

  const targetUrl = url.startsWith("http") ? url : `https://${url}`;

  try {
    await assertSafeUrl(targetUrl);
  } catch (e) {
    return err(e instanceof SSRFError ? e.message : "Invalid URL", 422);
  }

  let imageData: string;
  try {
    imageData = await screenshotUrl(targetUrl, options as never ?? {});
  } catch {
    return err("Screenshot failed — domain may be unreachable", 500);
  }

  cache.set(targetUrl, imageData);
  return ok({ imageData, url: targetUrl });
}

export async function DELETE(request: NextRequest): Promise<Response> {
  if (!isAuthorized(request)) return err("Unauthorized", 401);

  const url = request.nextUrl.searchParams.get("url");
  if (!url) return err("Missing url query param", 400);

  cache.delete(url);
  return ok({ deleted: true });
}
