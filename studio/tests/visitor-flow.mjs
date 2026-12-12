// Start a local static preview, then run node tests/visitor-flow.mjs [baseURL].
import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = new URL(process.argv[2] ?? "http://127.0.0.1:4173/");
if (!["127.0.0.1", "localhost"].includes(url.hostname)) throw new Error("Use the local preview.");
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader"] });
try {
  for (const [width, height, hasTouch] of [
    [1366, 768, false],
    [390, 844, true],
    [667, 375, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch,
      isMobile: hasTouch,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const el = (s) => page.locator(s);
    const tap = (s) => (hasTouch ? el(s).tap() : el(s).click());
    const box = async (s) => {
      await el(s).waitFor();
      await page.waitForFunction(
        (selector) => {
          const control = document.querySelector(selector);
          if (!control) return false;
          const bounds = control.getBoundingClientRect();
          return (
            bounds.left >= -1 &&
            bounds.right <= innerWidth + 1 &&
            bounds.top >= -1 &&
            bounds.bottom <= innerHeight + 1
          );
        },
        s,
        { timeout: 5000 },
      );
      const b = await el(s).boundingBox();
      assert.ok(
        b && b.x >= -1 && b.y >= -1 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1,
        s + " outside screen",
      );
    };
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    await el("#start-world").waitFor({ timeout: 90000 });
    await box(".intro-actions");
    await tap(".map-toggle");
    if (hasTouch) {
      await tap(".view-switch");
      await box(".map-pin:nth-of-type(2)");
      await tap(".view-switch");
    }
    await tap(".quick-project");
    await box(".showcase-nav");
    const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
    const car = (await state()).car;
    await tap(".related");
    await box(".career-reader-footer");
    await box('[aria-current="step"]');
    await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).career.reading === 8);
    assert.equal((await state()).career.reading, 8);
    await tap(".career-return");
    assert.match(await el(".showcase-title").innerText(), /大圣/);
    await tap(".showcase-exit");
    await tap('[data-place="works"] .direct-read');
    assert.match(await el(".showcase-title").innerText(), /大圣/);
    await tap('[aria-label="回到片场"]');
    await el(".studio-progress").waitFor();
    const after = (await state()).car;
    assert.ok(Math.hypot(after.x - car.x, after.z - car.z) < 0.1);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, height, "pass");
  }
} finally {
  await browser.close();
}
