import { promises as dns } from "dns";
import { isIP } from "net";

// RFC-1918, loopback, link-local, and other non-routable ranges
const PRIVATE_RANGES: Array<(a: number, b: number) => boolean> = [
  (a) => a === 10,                          // 10.0.0.0/8
  (a, b) => a === 172 && b >= 16 && b <= 31, // 172.16.0.0/12
  (a, b) => a === 192 && b === 168,          // 192.168.0.0/16
  (a) => a === 127,                          // 127.0.0.0/8  loopback
  (a, b) => a === 169 && b === 254,          // 169.254.0.0/16  link-local / AWS metadata
  (a) => a === 0,                            // 0.0.0.0/8
  (a, b) => a === 100 && b >= 64 && b <= 127, // 100.64.0.0/10 shared space
];

function isPrivateIPv4(ip: string): boolean {
  const [a, b] = ip.split(".").map(Number);
  return PRIVATE_RANGES.some((check) => check(a, b));
}

export class SSRFError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SSRFError";
  }
}

export async function assertSafeUrl(rawUrl: string): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new SSRFError("Invalid URL");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new SSRFError("Only http/https URLs are allowed");
  }

  const { hostname } = parsed;

  if (isIP(hostname) === 4) {
    if (isPrivateIPv4(hostname)) throw new SSRFError("Private IP addresses are not allowed");
    return;
  }

  let addresses: string[];
  try {
    addresses = await dns.resolve4(hostname);
  } catch {
    throw new SSRFError(`Could not resolve hostname: ${hostname}`);
  }

  for (const addr of addresses) {
    if (isPrivateIPv4(addr)) {
      throw new SSRFError(`Domain resolves to a private IP (${addr})`);
    }
  }
}
