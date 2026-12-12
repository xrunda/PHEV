import { chromium } from "playwright";
import assert from "node:assert/strict";
let b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
let p = await b.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
p.setDefaultTimeout(10000);
let errors = [];
p.on("pageerror", (e) => errors.push(e.message));
await p.goto("file://" + process.cwd() + "/dist/index.html");
let el = (id) => p.locator('[data-id="' + id + '"]').first(),
  tap = async (id) => {
    await el(id).tap();
  },
  expect = async (t) => p.getByText(t, { exact: false }).first().waitFor();
try {
  await tap("engine");
  await p.locator("#pedal").tap();
  await expect("电池正在放电");
  await tap("tab1");
  await tap("part2");
  await expect("先安装主动齿轮");
  await tap("part0");
  await tap("fit");
  await p.waitForTimeout(1150);
  await tap("tab2");
  await tap("join");
  await expect("橙色这边还没动");
  await tap("tab1");
  await expect("1 / 4");
  await tap("undo");
  await expect("0 / 4");
  await tap("tab2");
  await tap("preset");
  await tap("join");
  await expect("两边的齿碰在一起了");
  await tap("fixed");
  await tap("follow");
  await tap("nudge");
  await expect("齿已对准空隙");
  await tap("join");
  await expect("接上了！");
  await tap("leave");
  await expect("发动机还没转");
  await tap("auto");
  await expect("发动机提供 70%");
  await tap("compare");
  await tap("snap0");
  await expect("典型增程");
  await tap("snap2");
  await expect("发动机也在带动车轮");
  await tap("back");
  await tap("join");
  await expect("发动机还没转");
  assert.deepEqual(errors, []);
  console.log("mobile pass");
} finally {
  await b.close();
}
