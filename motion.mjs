import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } }),
    errors = [];
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.setDefaultTimeout(8500);
  await p.goto("file://" + process.cwd() + "/dist/index.html");
  const click = (id) =>
      p
        .locator('[data-id="' + id + '"]')
        .first()
        .click(),
    wait = (t) => p.waitForTimeout(t),
    shot = (id) => p.screenshot({ path: "outputs/" + id + ".png" });
  await wait(800);
  await p.locator("#sound").click();
  await p.waitForSelector("#sound[aria-pressed=true]");
  await p.mouse.move(680, 516);
  await wait(250);
  await shot("hover");
  await p.waitForSelector("#wheelTip", { timeout: 2000 });
  await p.mouse.down();
  await p.mouse.move(680, 410, { steps: 5 });
  await p.mouse.up();
  await wait(300);
  await shot("hand");
  assert.equal(await p.innerText("#engineTurns"), "0.00");
  assert.notEqual(await p.innerText("#wheelTurns"), "0.00");
  await click("leave");
  await click("tab2");
  await click("wrong");
  await p.getByText("蓝色滑套被弹开了", { exact: false }).waitFor();
  await shot("wrong");
  await click("correct");
  await p.getByText("现在两边一起转", { exact: false }).waitFor();
  await click("leave");
  await click("manual");
  await click("handLock");
  await click("reverse");
  await wait(900);
  assert.equal(await p.innerText("#engineTurns"), "0.17");
  await shot("coupled");
  await click("leave");
  await p.locator("#sound").click();
  await p.waitForSelector("#sound[aria-pressed=false]");
  assert.deepEqual(errors, []);
  console.log("Motion pass");
} finally {
  await browser.close();
}
