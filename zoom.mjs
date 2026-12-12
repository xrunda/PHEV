import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("pageerror", (e) => console.error(e));
  await p.goto("file://" + process.cwd() + "/dist/index.html");
  await p.waitForTimeout(900);
  const anchor = () =>
    p
      .locator(".tag")
      .filter({ hasText: "差速器" })
      .locator("i")
      .evaluate((line) => {
        let box = line.parentElement.getBoundingClientRect(),
          m = new DOMMatrix(getComputedStyle(line).transform),
          w = parseFloat(line.style.width);
        return [
          box.x + box.width / 2 + m.a * w,
          box.y + box.height / 2 + m.b * w,
        ];
      });
  const zoom = async (d) => {
    await p.mouse.wheel(0, d);
    await p.waitForTimeout(450);
  };
  const a = await anchor();
  await p.mouse.move(...a);
  for (let d of [-400, -500, 500, 400]) {
    await zoom(d);
    const b = await anchor();
    let drift = Math.hypot(a[0] - b[0], a[1] - b[1]);
    console.log("drift", drift);
    assert.ok(drift < 2);
  }
  await p.mouse.move(727, 511);
  for (let i = 0; i < 5; i++) await zoom(-550);
  await p.screenshot({ path: "outputs/zoom.png" });
} finally {
  await browser.close();
}
