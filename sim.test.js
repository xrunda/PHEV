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
