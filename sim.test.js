import test from "node:test";
import assert from "node:assert/strict";
import { init, read, tick, request } from "./sim.js";
function run(s, n) {
  for (let i = 0; i < n * 60; i++) tick(s, 1 / 60);
}
test("停车发电、纯电行驶、差额供电", () => {
  let s = init(0);
  run(s, 2);
  assert.equal(s.speed, 0);
  assert.equal(read(s).battery, -20);
  s.engine = false;
  s.pedal = 50;
  run(s, 4);
  assert.equal(s.speed, 60);
  assert.equal(s.rpm, 0);
  assert.equal(read(s).battery, 30);
  s.engine = true;
  s.load = 30;
  run(s, 4);
  assert.equal(read(s).battery, 0);
});
for (let speed of [30, 60, 90])
  test("巡航与自动接合 " + speed, () => {
    let s = init(2);
    s.speed = speed;
    assert.equal(read(s).b, (speed / 3) * 50);
    assert.ok(request(s));
    s.auto = true;
    run(s, 8);
    assert.equal(s.rpm, (speed / 3) * 100);
    assert.equal(s.travel, 1);
    assert.equal(s.share, 0.7);
    let phase = read(s).err;
    s.speed = 45;
    run(s, 1);
    assert.ok(Math.abs(read(s).err - phase) < 1e-9);
    request(s);
    run(s, 4);
    assert.equal(s.share, 0);
    assert.equal(s.lock, false);
    assert.equal(s.travel, 0);
  });
test("差速、顶齿、微调、扭矩交接", () => {
  let s = init(2);
  s.engine = true;
  s.rpm = 1200;
  assert.equal(read(s).delta, -400);
  s.rpm = 2000;
  s.a = Math.PI / 6;
  assert.ok(request(s));
  s.a = 0;
  assert.equal(request(s), "");
  run(s, 0.5);
  assert.equal(s.share, 0);
  run(s, 4);
  assert.equal(read(s).motor.toFixed(1), "9.0");
});
test("装配约束及暂停", () => {
  let s = init(1);
  s.parts = 2;
  assert.ok(request(s));
  s.parts = 4;
  assert.equal(request(s), "");
  s.paused = true;
  run(s, 1);
  assert.equal(s.travel, 0);
});

import { roll, contactFrame } from "./sim.js";
test("手拨一圈，中间轴反转两圈，接合后曲轴同向四圈", () => {
  const s = init(2);
  roll(s, 2 * Math.PI);
  assert.equal(s.b, -4 * Math.PI);
  assert.equal(s.a, 0);
  s.lock = true;
  s.travel = 1;
  roll(s, -2 * Math.PI);
  assert.equal(s.b, 0);
  assert.equal(-2 * s.a, -8 * Math.PI);
  roll(s, 2 * Math.PI);
  assert.equal(s.a, 0);
});
test("错误接合只到碰撞面，正确接合先对齐再推进", () => {
  for (let i = 0; i <= 340; i++) {
    const wrong = contactFrame(i / 100, false),
      right = contactFrame(i / 100, true);
    assert.ok(125.7 - 33 * wrong.travel >= 110.3 - 1e-8);
    if (right.travel > 0) assert.equal(right.a, right.b);
  }
  assert.ok(Math.abs(contactFrame(1.8, false).travel * 33 - 15.4) < 1e-6);
  assert.equal(contactFrame(3.4, false).travel, 0);
  assert.equal(contactFrame(3.4, true).travel, 1);
});

test("电池线从控制器指向电池，放电时条纹反向，供需平衡时停止", () => {
  const s = init(0);
  s.pedal = 35;
  run(s, 2);
  assert.equal(s.speed, 42);
  assert.equal(read(s).motor, 21);
  for (const [load, expected] of [[20, -1], [21, 0], [22, 1]]) {
    s.load = load;
    assert.equal(read(s).toBattery, expected);
    assert.equal(read(s).gen - read(s).toBattery, read(s).motor);
  }
});
