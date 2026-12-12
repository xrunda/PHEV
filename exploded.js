import * as T from "three";
const v = (...a) => new T.Vector3(...a);
const ease = (x) => {
  x = T.MathUtils.clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};

// Retain teaching units before material batching. Each mesh belongs to one unit.
export function catalogue({
  engine,
  crank,
  rods,
  gen,
  motor,
  trans,
  full,
  stub,
  final,
  diff,
  wheel,
  tires,
  battery,
  power,
  drive,
  loose,
  hub,
  slider,
  fork,
  forkPart,
  covers,
  ground,
  rubber,
  tread,
  copper,
}) {
  const specs = [];
  let family,
    shift,
    direct = false;
  function assembly(name, ...delta) {
    family = name;
    shift = v(...delta);
  }
  function unit(group, name, description, offset = [0, 0, 0], stage = 1) {
    specs.push({
      group,
      name,
      description,
      shift,
      offset: v(...offset),
      stage,
      family,
      direct,
    });
  }
  // Reparent only unanimated primitives. Rotating and sliding groups retain their axes.
  function split(parent, test, ...args) {
    const group = new T.Group();
    for (const child of [...parent.children])
      if (child.isMesh && test(child)) group.add(child);
    parent.add(group);
    unit(group, ...args);
  }
  const geo = (o, k) => o.geometry.parameters?.[k];
  const radius = (o) => geo(o, "radiusTop");
  assembly("发动机", -480, 30, -310);
  unit(engine, "气缸体", "给活塞提供上下运动的通道。", [0, 0, -149]);
  unit(
    crank,
    "曲轴",
    "把四个活塞的往复运动变成旋转，带动发电机。",
    [0, -78, 0],
  );
  split(
    crank,
    (o) => o.position.x < -145,
    "曲轴带轮",
    "跟随曲轴转动，可以带动附件。",
    [-76, -78, 0],
    2,
  );
  split(
    engine,
    (o) => covers.includes(o),
    "剖切盖板",
    "教学模型的可移除面板，取下就能看见活塞。",
    [0, 0, 174],
  );
  split(
    engine,
    (o) => o.position.y === 206,
    "缸盖螺栓",
    "把上盖固定在发动机上。",
    [0, 284, 0],
    3,
  );
  split(
    engine,
    (o) => o.position.y > 203,
    "点火线圈组",
    "为火花塞点火提供高电压。",
    [0, 214, 0],
    2,
  );
  split(
    engine,
    (o) => o.position.y === 195,
    "气缸盖罩",
    "盖住发动机顶部，减少机油飞溅。",
    [0, 179, 0],
  );
  split(
    engine,
    (o) => o.position.y === 175,
    "气缸盖",
    "封住气缸上方，与活塞围成燃烧室。",
    [0, 131, 0],
  );
  split(
    engine,
    (o) => o.position.y < 0,
    "油底壳",
    "收集流回发动机底部的润滑油。",
    [0, -158, 0],
    2,
  );
  rods.forEach(({ rod, piston }, i) => {
    unit(
      rod,
      "连杆 " + (i + 1),
      "连接活塞和曲轴，把活塞的推力传给曲轴。",
      [(i - 1.5) * 19, 14, 0],
      2,
    );
    unit(
      piston,
      "活塞 " + (i + 1),
      "燃烧时气体推动它向下运动。",
      [(i - 1.5) * 19, 108, 0],
      2,
    );
    split(
      piston,
      (o) => radius(o) === 7,
      "活塞销 " + (i + 1),
      "穿过活塞和连杆小头，让连杆可以摆动。",
      [(i - 1.5) * 19, 108, 84],
      3,
    );
  });
  for (const [rotor, dx, dy, dz] of [
    [gen, 111, 110, -391],
    [motor, -111, 0, 45],
  ]) {
    const p = rotor.parent;
    assembly(p.userData.id, dx, dy, dz);
    unit(p, "定子铁芯", "固定在外壳里，为磁场提供通路。");
    unit(
      rotor,
      "转子与轴",
      rotor === gen
        ? "发动机带它转动，线圈里就能产生电。"
        : "在磁场作用下旋转，带动车轮侧的齿轮。",
      [rotor === gen ? -170 : -227, 0, 0],
      2,
    );
    unit(
      p.children.find((o) => covers.includes(o)),
      "电机外罩",
      "保护线圈和转子。",
      [0, 165, 0],
    );
    split(
      p,
      (o) => o.material === copper,
      "铜线绕组",
      "导线绕成一圈圈线圈，让电和旋转运动可以相互转换。",
      [rotor === gen ? 155 : 225, 0, 0],
      2,
    );
    for (let d of [-1, 1]) {
      const side = d < 0 ? "左" : "右",
        span = rotor === gen ? 291 : 363;
      split(
        p,
        (o) => radius(o) <= 5 && Math.sign(o.position.x) === d,
        side + "端盖螺栓",
        "沿轴向固定端盖。",
        [d * (span + 48), 0, 0],
        3,
      );
      split(
        p,
        (o) =>
          Math.sign(o.position.x) === d &&
          (radius(o) >= 64 || geo(o, "radius") === 86),
        side + "端盖",
        "支撑转轴并封住电机端部。",
        [d * span, 0, 0],
      );
      split(
        rotor,
        (o) =>
          Math.sign(o.position.x) === d &&
          (radius(o) === 38 || geo(o, "radius") === 26 || o.position.y === 27),
        side + "轴承座",
        "支承转轴，帮助它保持居中。",
        [d * (span - 37), 0, 0],
        2,
      );
    }
  }
  assembly("动力电池", 540, 232, -550);
  unit(battery, "电池托盘", "支撑电池模组，保护内部连接。", [0, -70, 0]);
  split(
    battery,
    (o) => covers.includes(o),
    "电池上盖",
    "保护模组，隔开外部环境。",
    [0, 260, 0],
  );
  split(
    battery,
    (o) => o.position.y === 68 && !o.position.z,
    "固定压条",
    "把模组固定在托盘上。",
    [0, 191, 0],
    2,
  );
  for (let i = -6; i <= 6; i++)
    split(
      battery,
      (o) => o.position.x === 21 * i && [24, 68].includes(o.position.y),
      "电池单元 " + (i + 7),
      "储存电能，在需要时向驱动电机供电。",
      [i * 13, 81, 0],
      2,
    );
  assembly("电机控制器", -575, 0, 119);
  unit(
    power,
    "控制器底座",
    "支撑电路板，并把工作时产生的热量散出去。",
    [0, -64, 0],
  );
  split(
    power,
    (o) => covers.includes(o),
    "控制器上盖",
    "保护内部电路。",
    [0, 186, 0],
  );
  split(
    power,
    (o) => Math.abs(o.position.z) >= 64,
    "高压接头",
    "连接电池、发电机和驱动电机的线缆。",
    [0, 0, 123],
    2,
  );
  split(
    power,
    (o) => radius(o) === 4,
    "电路板螺钉",
    "把电路板固定在底座上。",
    [0, 139, 0],
    3,
  );
  split(
    power,
    (o) => o.position.y >= 20,
    "控制电路板",
    "控制电能怎样在发电机、电池和驱动电机之间传递。",
    [0, 71, 0],
    2,
  );
  assembly("车轮与差速器", 0, -115, 474);
  unit(diff, "差速器壳体", "把动力分给左右半轴，允许两个车轮转速不同。");
  unit(full, "输出轴", "把驱动电机的转动传给主减速齿轮。", [247, 60, -288]);
  unit(
    final,
    "主减速小齿轮",
    "它带动下方更大的齿轮，降低车轮转速。",
    [325, 60, -288],
  );
  split(
    wheel,
    (o) => radius(o) === 19 || o.position.x === -270,
    "半轴",
    "把差速器的动力传给车轮。教学台架用同轴杆简化展示。",
    [0, -99, 0],
    2,
  );
  split(
    wheel,
    (o) =>
      o.geometry.type === "ExtrudeGeometry" ||
      geo(o, "radius") === 127 ||
      radius(o) === 27,
    "主减速大齿轮",
    "它每转一圈，主减速小齿轮转两圈。",
    [-173, 0, 0],
  );
  for (const tire of tires) {
    const d = Math.sign(tire.position.x),
      side = d < 0 ? "左" : "右",
      rim = tire.userData.rim;
    assembly(side + "车轮", d * 242, -115, 474);
    unit(rim, "轮毂", "通过螺栓与轮端连接，支撑轮胎。");
    split(
      rim,
      (o) => o.material === rubber || o.material === tread,
      "轮胎",
      "通过与地面的摩擦推动汽车。",
      [d * 176, 0, 0],
    );
    split(
      rim,
      (o) => radius(o) <= 5,
      "轮毂螺栓",
      "把轮毂紧固在轮端。",
      [d * 252, 0, 0],
      3,
    );
    unit(
      wheel.children.find((o) => o.isGroup && o.position.x === d * 367 - 270),
      "半轴防尘套",
      "保护半轴接头，挡住灰尘。",
      [-d * 64, 0, 0],
      2,
    );
  }
  direct = true;
  assembly("直驱机构", 430, 56, 59);
  unit(
    drive,
    "主动齿轮",
    "装在发动机侧，把发动机的转动传给大齿轮。",
    [0, 33, -45],
  );
  unit(
    loose,
    "空套齿轮",
    "它能绕轴自由旋转。滑套接上后，才能带着轴一起转。",
    [-127, 0, 0],
  );
  unit(
    hub,
    "花键毂",
    "它和轴一起转，外面的槽让滑套可以左右移动。",
    [-50, 0, 0],
    2,
  );
  unit(
    slider,
    "滑套",
    "蓝色凸齿插进橙色空隙，两边就连在一起了。",
    [111, 0, 0],
    2,
  );
  unit(fork, "拨叉", "推动滑套，控制发动机能不能直接带动车轮。", [110, 137, 0]);
  unit(forkPart, "拨叉导杆", "引导拨叉沿轴向滑动。", [225, 155, 0], 3);
  return specs;
}

// A frozen display copy shares mesh buffers; the running rig stays untouched.
export function createBreakdown(specs, scene, cam, controls, renderer) {
  const display = new T.Scene();
  display.environment = scene.environment;
  display.environmentIntensity = scene.environmentIntensity;
  for (const obj of scene.children) if (obj.isLight) display.add(obj.clone());
  const lookup = new Map(specs.map((o) => [o.group, o]));
  const muted = new T.MeshStandardMaterial({
    color: 0x9aa7b1,
    transparent: true,
    opacity: 0.145,
    depthWrite: false,
  });
  const guide = new T.Line(
    new T.BufferGeometry().setFromPoints([v(), v()]),
    new T.LineDashedMaterial({
      color: 0xe05a20,
      dashSize: 13,
      gapSize: 10,
      depthTest: false,
    }),
  );
  guide.renderOrder = 10;
  display.add(guide);
  let state, home;
  const api = {
    specs,
    display,
    get active() {
      return !!state;
    },
    open,
    close,
    frame,
    choose,
    fit,
  };
  function open(data) {
    state = data;
    home = {
      position: cam.position.clone(),
      target: controls.target.clone(),
      up: cam.up.clone(),
      max: controls.maxDistance,
      min: controls.minDistance,
    };
    controls.maxDistance = 7800;
    controls.minDistance = 30;
    scene.updateMatrixWorld(true);
    for (const item of specs) {
      const node = (item.node = new T.Group());
      node.userData.id = item.name;
      display.add(node);
      function collect(o) {
        if (o !== item.group && lookup.has(o)) return;
        if (o.isMesh) {
          const mesh = new T.Mesh(o.geometry, o.material);
          mesh.userData.base = o.material;
          mesh.userData.item = item;
          mesh.matrixAutoUpdate = false;
          mesh.matrix.copy(o.matrixWorld);
          node.add(mesh);
        }
        for (const c of o.children) collect(c);
      }
      collect(item.group);
      // Frozen meshes use world matrices, including their original parent transforms.
      node.updateMatrixWorld(true);
      item.box = new T.Box3().setFromObject(node);
      if (item.box.isEmpty())
        console.warn("Empty unit", item.family, item.name);
      item.center = item.box.getCenter(v());
    }
    data.fit = true;
    data.position = 0;
    data.assemble = false;
    cam.up.set(0, 1, 0);
  }
  function close() {
    if (!state) return;
    for (const item of specs) {
      display.remove(item.node);
      delete item.node;
    }
    controls.maxDistance = home.max;
    controls.minDistance = home.min;
    cam.position.copy(home.position);
    cam.up.copy(home.up);
    controls.target.copy(home.target);
    controls.update();
    state = null;
  }
  function fit() {
    state.assemble = false;
    state.fit = true;
    state.isolate = false;
    state.position = 0;
  }
  controls.addEventListener("start", () => {
    if (state) state.fit = false;
  });
  function choose(item) {
    state.closing = false;
    state.assemble = false;
    state.selected = item;
    state.isolate = false;
    state.fit = true;
    state.position = 0;
    state.resume = 0;
    state.play = 0;
    if (item && !item.direct) state.highlight = false;
    state.refresh();
  }
  function frame(dt) {
    const d = state,
      t = d.progress;
    const box = new T.Box3();
    const selection = d.selected;
    for (const item of specs) {
      const { node } = item;
      node.visible =
        (!item.direct || d.hybrid) && (!d.isolate || item === selection);
      if (!node.visible) continue;
      const local = item.direct ? Math.min(1, t * 1.55) : t;
      node.position.copy(item.shift).multiplyScalar(ease(local / 0.44));

      node.position.addScaledVector(
        item.offset,
        ease(
          (local - [0, 0.23, 0.4, 0.62][item.stage]) /
            (1 - [0, 0.23, 0.4, 0.62][item.stage]),
        ),
      );
      if (item === selection) {
        const assembled = item.center.clone();
        const expanded = assembled.clone().add(item.shift).add(item.offset);
        guide.geometry.attributes.position
          .setXYZ(0, ...assembled.toArray())
          .setXYZ(1, ...expanded.toArray());
        guide.geometry.attributes.position.needsUpdate = true;
        guide.frustumCulled = false;
        guide.computeLineDistances();
      }
      const dim = selection ? item !== selection : d.highlight && !item.direct;
      for (const o of node.children) o.material = dim ? muted : o.userData.base;
      box.union(item.box.clone().translate(node.position));
    }
    guide.visible = !!selection && d.guides && !d.isolate && t > 0.02;
    if (d.fit) {
      const radius = box.getSize(v()),
        center = box.getCenter(v());
      const dir = d.isolate ? v(0.92, 0.62, 1) : v(0.28, 0.75, 1.46);
      const distance = Math.max(
        95,
        Math.max(
          (radius.x + 0.22 * radius.z) / cam.aspect,
          radius.y + 0.5 * radius.z,
        ) *
          (d.isolate ? 2.08 : 1.85) +
          0.38 * radius.z,
      );
      const dest = center.clone().addScaledVector(dir.normalize(), distance);
      const f = 1 - Math.exp(-dt * 8);
      cam.position.lerp(dest, f);
      controls.target.lerp(center, f);
    }
    if (d.closing && t < 0.18) {
      const amount = 1 - ease(t / 0.18);
      cam.position.lerp(home.position, amount);
      controls.target.lerp(home.target, amount);
    }
    controls.update();
    renderer.render(display, cam);
  }
  return api;
}
