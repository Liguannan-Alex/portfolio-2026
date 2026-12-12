import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { inlineDigest, pages, protectHTML } from "../scripts/protect-site.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("the deployed pages pin inline scripts and declare the policy before any script", () => {
  for (const page of pages) {
    const html = read("docs/" + page);
    assert.equal(protectHTML(html, page), html, page);
    const active = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
    assert.ok(active && active.index < html.indexOf("<script"), page);
    assert.match(html.slice(0, 1024), /<meta charset="utf-8"/i);
    const script = active[1].split("; ").find((d) => d.startsWith("script-src "));
    assert.ok(script.startsWith("script-src 'self'"));
    assert.doesNotMatch(script, /unsafe-inline|'unsafe-eval'|https?:|\*/);
    assert.match(active[1], /base-uri 'none'; object-src 'none'; frame-src 'none'/);
    assert.equal(script.includes("wasm-unsafe-eval"), !page.includes("/"));
    for (const [, body] of html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)) {
      if (body.trim()) assert.ok(script.includes(inlineDigest(body)), page);
    }
  }
});
test("a new build updates its script hashes and rejects unexpected script origins", () => {
  const raw = '<html><head><meta charset="utf-8"><script>const version = 1</script></head></html>';
  const first = protectHTML(raw, "index.html");
  const second = protectHTML(first.replace("version = 1", "version = 2"), "index.html");
  assert.ok(second.includes(inlineDigest("const version = 2")));
  assert.ok(!second.includes(inlineDigest("const version = 1")));
  assert.throws(() =>
    protectHTML(raw.replace("<script>", '<script src="https://example.org/app.js">'), "index.html"),
  );
});
test("the contact card publishes only its intended channels", () => {
  const content = read("studio/lib/world/content.ts");
  assert.doesNotMatch(content, /"id":\s*"wechat"/);
  assert.match(content, /"id":\s*"wechat-public-account"/);
  assert.match(content, /"id":\s*"github"/);
  assert.match(content, /"id":\s*"email"/);
  // A checkout may contain older local previews. Verify the tracked Pages
  // bundle plus the published files for any unstaged build, or the full extracted release.
  const root = new URL("../", import.meta.url);
  const chunks = "docs/_next/static/chunks/";
  const artifacts = "studio/dist/client/_next/static/chunks/";
  const files = existsSync(new URL(".git", root))
    ? execFileSync("git", ["ls-files", "-z", "--", chunks], { encoding: "utf8", cwd: root })
        .split("\0")
        .filter(Boolean)
    : readdirSync(new URL(chunks, root)).map((name) => chunks + name);
  assert.ok(files.length > 0);
  if (existsSync(new URL(artifacts, root))) {
    for (const name of readdirSync(new URL(artifacts, root))) {
      if (existsSync(new URL(chunks + name, root))) files.push(chunks + name);
    }
  }
  for (const f of new Set(files)) {
    if (!f.endsWith(".js")) continue;
    const text = read(f);
    assert.ok(
      !/id:[\x60"']wechat[\x60"'],label:[\x60"']WeChat[\x60"'],value:[\x60"'][^\x60"']/.test(text),
      f,
    );
  }
});
test("the publisher keeps the root crawler policy and the classic redirect", () => {
  const rules = read("studio/public/robots.txt");
  assert.equal(read("docs/robots.txt"), rules);
  assert.match(rules, /User-agent: python-requests/);
  assert.match(rules, /User-agent: Scrapy[\s\S]*Disallow: \/\n/);
  assert.ok(read("docs/index.html").includes('location.replace("/classic/"+location.hash)'));
});
