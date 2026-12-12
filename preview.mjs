import { chromium } from "playwright";
let b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
let p = await b.newPage({ viewport: { width: 1280, height: 800 } });
p.on("pageerror", (e) => console.log(e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text());
});
await p.goto("file://" + process.cwd() + "/dist/index.html");
const wait = (n) => p.waitForTimeout(n),
  shot = async (n) => {
    await wait(1200);
    await p.screenshot({ path: "outputs/" + n + ".png" });
  },
  click = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .click({ timeout: 3500 });
try {
  await shot("A");
  await click("tab1");
  await wait(900);
  for (let i = 0; i < 4; i++) {
    await click("part" + i);
    await click("fit");
    await wait(930);
  }
  await shot("B");
  await click("tab2");
  await shot("C");
  await click("preset");
  await click("join");
  await p.locator('[data-id="nudge"]').waitFor();
  await shot("align");
  await click("nudge");
  await click("join");
  await p
    .getByText("接上了！", { exact: false })
    .first()
    .waitFor({ timeout: 6000 });
  await shot("joined");
  await click("leave");
  await click("auto");
  await wait(4000);
  await shot("D");
  console.log(await p.locator("#note").textContent());
  await click("tab0");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("phone");
} finally {
  await b.close();
}
