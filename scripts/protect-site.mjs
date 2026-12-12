import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const marker = "<!-- portfolio-policy -->";
export function inlineDigest(body) {
  return (
    "'sha256-" +
    createHash("sha256").update(body.replace(/\r\n?/g, "\n"), "utf8").digest("base64") +
    "'"
  );
}

// Only process our trusted build outputs. Recompute hashes after the classic
// redirect and Vinext hydration code have been written, never from a request.
export function protectHTML(source, page) {
  const parts = source.split(marker);
  if (parts.length !== 1 && parts.length !== 3) throw new Error("Invalid policy markers: " + page);
  const html = parts.length === 3 ? parts[0] + parts[2] : source;
  if (!/<head\s*>/i.test(html)) throw new Error("Missing head: " + page);
  if (/http-equiv\s*=\s*["']?content-security-policy/i.test(html))
    throw new Error("Conflicting CSP on " + page);
  const scripts = Array.from(html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi));
  const hashes = new Set();
  for (const [, props, body] of scripts) {
    const url = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(props)?.[1];
    if (url) {
      const src = new URL(url, "https://piguannan.com/");
      if (src.origin !== "https://piguannan.com")
        throw new Error("Unexpected script host in " + page);
    } else if (body.trim()) hashes.add(inlineDigest(body));
  }
  const studio = page === "index.html" || page === "404.html";
  const classic = page === "classic/index.html";
  const directives = [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "form-action " + (page === "radar/index.html" ? "'self'" : "'none'"),
    ["script-src", "'self'", ...(studio ? ["'wasm-unsafe-eval'"] : []), ...hashes].join(" "),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'" + (classic ? " https://fonts.googleapis.com" : ""),
    "font-src 'self' data:" + (classic ? " https://fonts.gstatic.com" : ""),
    "img-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    "connect-src 'self'" + (studio ? " data: blob:" : ""),
    "worker-src 'self' blob:",
    "upgrade-insecure-requests",
  ];
  const charset = html.match(/<meta\s+charset\s*=\s*["']?utf-8["']?\s*\/?>/i)?.[0];
  if (!charset) throw new Error("Expected utf-8: " + page);
  // Keep the encoding within the first 1024 bytes, before the long CSP.
  const policy =
    marker +
    '<meta http-equiv="Content-Security-Policy" content="' +
    directives.join("; ") +
    '"/>' +
    '<meta name="referrer" content="strict-origin-when-cross-origin"/>' +
    marker;
  return html
    .replace(charset, "")
    .replace(/(<head\s*>)\s*\n\s*\n/i, "$1\n")
    .replace(/<head\s*>/i, (head) => head + charset + policy);
}

export const pages = ["index.html", "404.html", "classic/index.html", "radar/index.html"];
export function protectPortfolio(folder) {
  for (const page of pages) {
    const file = join(folder, page);
    if (!existsSync(file) && page.includes("/")) continue;
    const source = readFileSync(file, "utf8");
    const html = protectHTML(source, page);
    if (html !== source) writeFileSync(file, html);
  }
}
