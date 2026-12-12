import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }),
    errors = [];
  p.on("console", (m) => {
    if (m.text().includes("Empty unit") || m.type() === "error") {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.setDefaultTimeout(10000);
  await p.goto("file://" + process.cwd() + "/dist/index.html");
  const wait = (n) => p.waitForTimeout(n),
    click = (id) =>
      p
        .locator('[data-id="' + id + '"]')
        .first()
        .click(),
    shot = async (name) => {
      await wait(700);
      await p.screenshot({ path: "outputs/" + name + ".png" });
    };
  await shot("base");
  await click("breakdown");
  await p.getByText("100%", { exact: true }).first().waitFor();
  await shot("expanded");
  await click("parallel");
  await shot("hybrid");
  await p.mouse.click(135, 540);
  await p.locator(".partCard").waitFor({ timeout: 1500 });
  await click("deselect");
  await click("highlight");
  await shot("highlight");
  await click("insert");
  await p.getByText("0%", { exact: true }).first().waitFor();
  await shot("inserted");
  await click("insert");
  await p.getByText("100%", { exact: true }).first().waitFor();
  await p.selectOption("#partList", { label: "发动机 · 活塞 1" });
  await click("solo");
  await shot("solo");
  await click("mount");
  await p.getByText("0%", { exact: true }).first().waitFor();
  await shot("mount");
  await click("restore");
  await p.locator("#pedal").waitFor();
  await shot("restored");
  await p.setViewportSize({ width: 390, height: 844 });
  await click("breakdown");
  await p.locator("#amount").fill("100");
  await shot("parts-phone");
  await click("tab1");
  await click("demo");
  await wait(1000);
  await click("breakdown");
  await click("parallel");
  await click("restore");
  await p.getByText("1 / 4").first().waitFor();
  assert.deepEqual(errors, []);
  console.log("breakdown passed");
} finally {
  await browser.close();
}
