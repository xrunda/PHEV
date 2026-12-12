import { catalogue, createBreakdown } from "./exploded.js";
import { directionRing, wheelInput } from "./interaction.js";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { read } from "./sim";
export function build(stage, select, turnWheel) {
  let scene = new T.Scene(),
    cam = new T.PerspectiveCamera(31, 1, 2, 9000),
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  stage.prepend(renderer.domElement);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(
    new RoomEnvironment(),
    0.035,
  ).texture;
  scene.environmentIntensity = 0.68;
  let sun = new T.DirectionalLight(0xfff9ef, 1.45);
  sun.position.set(350, 800, 450);
  scene.add(sun, new T.HemisphereLight(0xffffff, 0x87939a, 0.52));
  let controls = new OrbitControls(cam, renderer.domElement);
  controls.minDistance = 135;
  controls.maxDistance = 4800;
  controls.enableDamping = true;
  controls.zoomToCursor = true;
  const V = (...a) => new T.Vector3(...a),
    pi = Math.PI,
    tau = pi * 2;
  function add(p, o, x = 0, y = 0, z = 0) {
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  const group = (p, ...a) => add(p, new T.Group(), ...a),
    mat = (color, metalness = 0.68, roughness = 0.34) =>
      new T.MeshStandardMaterial({ color, metalness, roughness });
  let alu = mat(0xaebbc7),
    shine = mat(0xc6d0da, 0.85, 0.26),
    steel = mat(0x657281),
    black = mat(0x26303a),
    rubber = mat(0x1e2329, 0.06, 0.85),
    tread = mat(0x292e34, 0.09, 0.72),
    orange = mat(0xf65714, 0.33),
    copper = mat(0xe27b34, 0.64, 0.25),
    blue = mat(0x1578aa, 0.42),
    teal = mat(0x0c9697, 0.38),
    gold = mat(0xffb235, 0.48);
  function mesh(p, g, m, ...a) {
    return add(p, new T.Mesh(g, m), ...a);
  }
  function box(p, m, x, y, z, w, h, d, r = 0) {
    return mesh(
      p,
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    );
  }
  function cyl(p, m, x, y, z, r, l, n = 48) {
    let o = mesh(p, new T.CylinderGeometry(r, r, l, n), m, x, y, z);
    o.rotation.z = pi / 2;
    return o;
  }
  function ring(p, m, x, r, t) {
    let o = mesh(p, new T.TorusGeometry(r, t, 10, 64), m, x, 0, 0);
    o.rotation.y = pi / 2;
    return o;
  }
  function radial(n, f) {
    for (let i = 0; i < n; i++) {
      let a = (i * tau) / n;
      f(Math.cos(a), Math.sin(a), a, i);
    }
  }
  function bolts(p, x, r, n = 8) {
    radial(n, (c, s) => {
      cyl(p, black, x, r * c, r * s, 5, 5, 6);
      cyl(p, shine, x + 2, r * c, r * s, 3, 6, 6);
    });
  }
  function wire(p, m, pts, r = 5) {
    let path = new T.CatmullRomCurve3(pts.map((a) => V(...a)));
    mesh(p, new T.TubeGeometry(path, 48, r, 10), m);
    return path;
  }
  function part(name, ...pos) {
    let g = group(scene, ...pos);
    g.userData.id = name;
    return g;
  }
  function shaft(p, x, l, r = 17) {
    cyl(p, shine, x, 0, 0, r, l);
    box(p, gold, x, r, 0, l, 1, 3);
  }
  function gear(p, n, w) {
    let r = n * 3.5,
      sh = new T.Shape();
    for (let i = 0; i < n; i++)
      for (let [u, h] of [
        [-0.5, -8],
        [-0.32, -8],
        [-0.28, -3],
        [-0.25, 0],
        [-0.16, 5],
        [-0.11, 7],
        [0.11, 7],
        [0.16, 5],
        [0.25, 0],
        [0.28, -3],
        [0.32, -8],
      ]) {
        let a = ((i + u) * tau) / n;
        sh.lineTo(Math.cos(a) * (r + h), Math.sin(a) * (r + h));
      }
    sh.closePath();
    function hole(x, y, l) {
      let h = new T.Path();
      h.absarc(x, y, l, 0, tau, true);
      sh.holes.push(h);
    }
    hole(0, 0, 19);
    if (n === 40) radial(8, (c, s) => hole(94 * c, 94 * s, 19));
    let geo = new T.ExtrudeGeometry(sh, {
      depth: w,
      bevelThickness: 1,
      bevelSize: 0.75,
      bevelSegments: 1,
      curveSegments: 10,
    });
    geo.translate(0, 0, -w / 2);
    geo.rotateY(pi / 2);
    geo.rotateX(pi / 2);
    mesh(p, geo, alu);
    for (let i of [-1, 1]) ring(p, shine, (i * w) / 2, r - 13, 2);
    cyl(p, steel, 0, 0, 0, 27, w + 6);
  }
  let engine = part("发动机", -300, 0, -210),
    crank = group(engine),
    rods = [],
    covers = [];
  shaft(crank, 0, 310, 20);
  box(engine, steel, 0, -58, 0, 276, 44, 122, 10);
  box(engine, black, 0, -84, 0, 252, 15, 106, 5);
  box(engine, alu, 0, 72, -49, 279, 189, 22, 9);
  for (let i = 0; i < 4; i++) {
    let x = i * 67 - 101;
    let pin = group(crank, x);
    pin.rotation.x = i === 1 || i === 2 ? pi : 0;
    for (let dx of [-21, 21]) box(pin, steel, dx, 0, 0, 14, 87, 40, 7);
    cyl(pin, shine, 0, 30, 0, 13, 39);
    let piston = group(engine, x),
      rod = group(engine, x);
    for (let [y, r, h, m] of [
      [0, 29, 49, alu],
      [23, 29.15, 6, shine],
      [14, 29.5, 3, black],
      [7, 29.5, 3, black],
    ])
      cyl(piston, m, 0, y, 0, r, h).rotation.z = 0;
    cyl(piston, steel, 0, -7, 0, 7, 62).rotation.y = pi / 2;
    box(rod, alu, 0, 47, 0, 15, 94, 13, 3);
    box(rod, steel, 0, 45, 6, 7, 70, 2);
    cyl(rod, alu, 0, 0, 0, 19, 23);
    rods.push({ rod, piston, offset: pin.rotation.x });
    box(engine, black, x, 207, 0, 45, 15, 65, 4);
    box(engine, orange, x, 216, 0, 21, 8, 24, 3);
    wire(
      engine,
      steel,
      [
        [x, 180, -50],
        [x, 175, -112],
        [x, 50, -117],
      ],
      14,
    );
  }
  for (let i = 0; i < 5; i++)
    box(engine, alu, i * 67 - 134, 60, 0, 7, 206, 93, 2);
  box(engine, alu, 0, 175, 0, 285, 29, 131, 5);
  box(engine, orange, 0, 195, 0, 281, 19, 128, 6);
  for (let x = -128; x <= 128; x += 64)
    for (let z of [-50, 50])
      cyl(engine, black, x, 206, z, 5, 7, 6).rotation.z = 0;
  for (let i = 0; i < 3; i++)
    cyl(crank, i % 2 ? steel : black, -152 - i * 7, 0, 0, 55, 7);
  covers.push(box(engine, steel, 0, 63, 53, 279, 207, 12, 4));
  for (let j = 0; j < 4; j++)
    for (let k of [-1, 1])
      cyl(engine, black, j * 67 - 101, 175, k * 66, 6, 5, 6).rotation.y =
        pi / 2;
  function machine(name, x, z, len, color) {
    let p = part(name, x, 0, z),
      rotor = group(p),
      shell = group(p);
    covers.push(shell);
    cyl(rotor, steel, 0, 0, 0, 52, len);
    shaft(rotor, 0, len + 50);
    radial(24, (c, s, a, i) => {
      box(p, copper, 0, c * 66, s * 66, len - 9, 17, 13, 5).rotation.x = a;
      if (c < -0.15 || s < -0.5)
        box(p, black, 0, c * 78, s * 78, len - 21, 9, 17).rotation.x = a;
      else
        for (let k = -3; k <= 3; k++)
          box(
            p,
            copper,
            (k * (len - 18)) / 7,
            c * 75,
            s * 75,
            (len - 20) / 7 - 1,
            4,
            14,
            1,
          ).rotation.x = a;
      if (c < -0.35 || s < -0.5)
        box(p, color, 0, c * 86, s * 86, len, 9, 23, 2).rotation.x = a;
      box(shell, color, 0, c * 84, s * 84, len - 4, 7, 23).rotation.x = a;
    });
    for (let k of [-1, 1]) {
      let x = (k * len) / 2;
      cyl(p, alu, x, 0, 0, 89, 10);
      cyl(p, steel, x + k * 6, 0, 0, 64, 4);
      cyl(rotor, shine, x + k * 10, 0, 0, 38, 6);
      bolts(p, x + k * 5, 78, 12);
      ring(p, color, x, 86, 5);
      ring(rotor, black, x + k * 14, 26, 3);
      box(rotor, gold, x + k * 14, 27, 0, 3, 16, 6);
    }
    for (let i = -2; i <= 2; i++) ring(p, alu, (i * len) / 7, 83, 3);
    return rotor;
  }
  let gen = machine("发电机", -73, -210, 118, orange),
    motor = machine("驱动电机", -172, 0, 190, blue);
  shaft(gen, 75, 159);
  shaft(motor, 97, 155);
  let trans = part("输出轴", 0, 0, 0),
    b = group(trans),
    final = group(b, 270),
    diff = part("差速器", 270, 0, 210),
    wheel = group(diff);
  let full = group(b);
  shaft(full, 125, 348);
  gear(final, 20, 34);
  gear(wheel, 40, 36);
  shaft(wheel, -270, 866, 19);
  for (let i of [-1, 1]) {
    cyl(wheel, steel, i * 39, 0, 0, 58, 34);
    bolts(wheel, i * 56, 46);
    let tire = part("车轮", i * 452, 0, 210),
      rim = group(tire);
    tire.userData.rim = rim;
    sleeve(rim, rubber, 0, 146, 87, 101);
    sleeve(rim, steel, 0, 100, 86, 94);
    radial(52, (c, s, a, j) => {
      for (let k of [-1, 0, 1]) {
        let block = box(rim, tread, 30 * k, c * 147, s * 147, 28, 9, 14);
        block.rotation.order = "XYZ";
        block.rotation.x = a;
        block.rotation.y = k * 0.24;
      }
    });
    for (let k of [-1, 1]) {
      ring(rim, rubber, k * 39, 128, 12);
      ring(rim, steel, k * 44, 101, 5);
      cyl(rim, black, k * 44, 0, 0, 99, 3);
      cyl(rim, steel, k * 46, 0, 0, 69, 3);
      radial(
        10,
        (c, s, a) =>
          (box(rim, alu, k * 50, c * 58, s * 58, 9, 84, 12, 3).rotation.x = a),
      );
      cyl(rim, alu, k * 51, 0, 0, 33, 16);
      bolts(rim, k * 60, 24, 5);
      cyl(rim, black, k * 60, 0, 0, 15, 6);
    }
    let joint = group(wheel, i * 367 - 270);
    for (let j = -3; j <= 3; j++)
      cyl(joint, rubber, j * 9, 0, 0, 36 - j * i * 2, 8);
  }
  let battery = part("动力电池", 337, 0, -254),
    power = part("电机控制器", -350, 51, -34);
  box(battery, black, 0, -12, 0, 302, 128, 188, 13);
  for (let i = -6; i <= 6; i++) {
    box(battery, teal, i * 21, 24, 0, 19, 87, 159, 4);
    for (let z of [-56, 56]) box(battery, copper, i * 21, 68, z, 16, 6, 17, 2);
  }
  for (let z of [-89, 89])
    for (let y of [-46, 25]) box(battery, alu, 0, y, z, 310, 14, 10, 3);
  for (let x of [-105, 105]) box(battery, steel, x, 68, 0, 12, 9, 180, 2);
  covers.push(box(battery, alu, 0, 78, 0, 309, 14, 190, 6));
  // Low-profile inverter cutaway. Keep plugs inboard of the left tyre.
  box(power, alu, 0, -21, 0, 106, 70, 122, 8);
  for (let i = -4; i <= 4; i++)
    box(power, steel, i * 11, -61, 0, 5, 13, 112, 1);
  box(power, black, 0, 14, 0, 104, 9, 120, 5);
  const board = mat(0x086045, 0.1),
    silk = mat(0x9dd2ae, 0.15);
  box(power, board, 0, 20, 0, 98, 5, 113, 3);
  for (let x of [-42, 42])
    for (let z of [-49, 49])
      cyl(power, shine, x, 24, z, 4, 6, 6).rotation.z = 0;
  box(power, black, -9, 26, 0, 34, 7, 34, 2);
  for (let i = -4; i <= 4; i++)
    for (let sign of [-1, 1]) {
      box(power, shine, -9 + i * 3.2, 24, sign * 19, 1.6, 2, 6);
      box(power, shine, -9 + sign * 19, 24, i * 3.2, 6, 2, 1.6);
      box(power, silk, -9 + i * 3.2, 22.7, sign * 26, 1, 0.6, 8);
    }
  for (let z of [-29, 0, 29]) {
    cyl(power, black, 29, 34, z, 11, 24, 24).rotation.z = 0;
    cyl(power, shine, 29, 46, z, 9, 2, 24).rotation.z = 0;
    box(power, steel, 29, 47.5, z, 11, 1, 1);
  }
  for (let z of [-39, 39])
    for (let x of [-24, -9, 6]) {
      box(power, shine, x, 25, z, 10, 6, 14, 1);
      box(power, black, x, 26, z, 10, 6, 9, 1);
    }
  for (let [x, d] of [
    [-20, 1],
    [20, 1],
    [0, -1],
  ]) {
    box(power, orange, x, -6, d * 64, 27, 27, 18, 4);
    box(power, black, x, -6, d * 75, 19, 19, 7, 3);
  }
  covers.push(box(power, alu, 0, 53, 0, 109, 12, 125, 6));
  let lines = [],
    wires = group(scene);
  // Arc-length UVs keep each band the same physical length around bends.
  function flow(p, points, type) {
    const electrical = type < 3;
    const path = electrical
      ? wire(p, black, points, 6)
      : new T.CatmullRomCurve3(points.map((a) => V(...a)));
    const length = path.getLength();
    const map = new T.DataTexture(
      new Uint8Array([
        255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 255, 255, 255,
        0,
      ]),
      4,
      1,
    );
    map.wrapS = T.RepeatWrapping;
    map.repeat.x = length / (electrical ? 42 : 52);
    map.needsUpdate = true;
    const stripe = mesh(
      p,
      new T.TubeGeometry(path, 96, electrical ? 6.65 : 4.4, 12),
      new T.MeshBasicMaterial({
        color: electrical ? 0x00baff : 0xff751d,
        map,
        alphaTest: 0.5,
        depthTest: electrical,
        depthWrite: false,
      }),
    );
    stripe.renderOrder = 4;
    lines.push({ stripe, map, type, offset: 0 });
  }
  flow(
    wires,
    [
      [-73, 48, -150],
      [-84, 116, -98],
      [-286, 112, -89],
      [-348, 79, -118],
      [-350, 45, -110],
    ],
    0,
  );
  flow(
    wires,
    [
      [-330, 45, 42],
      [-298, 35, 120],
      [-173, 22, 105],
      [-172, 19, 76],
    ],
    1,
  );
  flow(
    wires,
    [
      [-370, 45, 42],
      [-354, -21, 91],
      [-323, -38, 127],
      [-28, -60, 144],
      [163, -103, 66],
      [185, -34, -159],
      [226, -16, -169],
    ],
    2,
  );
  flow(
    wires,
    [
      [-286, 0, -210],
      [-134, 0, -210],
      [-73, 0, -210],
    ],
    3,
  );
  flow(
    wires,
    [
      [-160, 40, 70],
      [-54, 22, 26],
      [159, 13, 14],
      [258, 34, 30],
      [270, 31, 76],
      [270, 20, 210],
      [343, 40, 220],
      [393, 28, 220],
    ],
    4,
  );
  flow(
    wires,
    [
      [-41, 26, -200],
      [50, 45, -210],
      [50, 63, -60],
      [53, 53, 34],
      [210, 22, 15],
    ],
    5,
  );
  let drive = part("主动齿轮", 50, 0, -210),
    loose = part("空套齿轮", 50, 0, 0),
    hub = part("花键毂", 159, 0, 0),
    forkPart = part("拨叉与滑套", 159, 0, 0),
    slider = group(forkPart),
    fork = group(forkPart);
  gear(drive, 20, 30);
  gear(loose, 40, 30);
  cyl(loose, steel, 27, 0, 0, 68, 22);
  ring(loose, orange, 39, 64, 3);
  bolts(loose, 39, 33, 6);
  cyl(hub, steel, 0, 0, 0, 31, 103);
  radial(
    18,
    (c, s, a) =>
      (box(hub, shine, 0, 32 * c, 32 * s, 102, 5, 5, 1).rotation.x = a),
  );
  function sleeve(p, m, x, r, l, bore) {
    const shape = new T.Shape();
    shape.absarc(0, 0, r, 0, tau);
    let h = new T.Path();
    h.absarc(0, 0, bore, 0, tau, true);
    shape.holes.push(h);
    let g = new T.ExtrudeGeometry(shape, {
      depth: l,
      bevelSize: 0.65,
      bevelThickness: 0.6,
      bevelSegments: 1,
      curveSegments: 36,
    });
    g.rotateY(pi / 2);
    mesh(p, g, m, x - l / 2, 0, 0);
  }
  sleeve(slider, blue, 0, 58, 59, 35);
  for (let k of [-21, 21]) sleeve(slider, shine, k, 68, 12, 57);
  for (let j = 0; j < 18; j++) {
    let a = (j * tau) / 18 + pi / 18;
    box(
      slider,
      steel,
      0,
      33 * Math.cos(a),
      33 * Math.sin(a),
      58,
      5,
      4,
      0.8,
    ).rotation.x = a;
  }
  for (let [p, x, m, offset] of [
    [loose, 49, orange, 0],
    [slider, -42, blue, pi / 6],
  ]) {
    radial(6, (c, s, a) => {
      let sh = new T.Shape();
      sh.absarc(0, 0, 65, -0.195, 0.195);
      sh.absarc(0, 0, 43, 0.195, -0.195, true);
      sh.closePath();
      let g = new T.ExtrudeGeometry(sh, {
        depth: 20,
        bevelThickness: 1.3,
        bevelSize: 1,
        bevelSegments: 2,
      });
      g.translate(0, 0, -10);
      g.rotateY(pi / 2);
      g.rotateX(pi / 2 + a + offset);
      mesh(p, g, m, x, 0, 0);
    });
  }
  mesh(fork, new T.TorusGeometry(72, 10, 12, 48, pi), gold).rotation.y = pi / 2;
  box(fork, gold, 0, 96, 0, 22, 62, 24, 5);
  cyl(fork, steel, 0, 132, 0, 19, 33);
  cyl(forkPart, shine, -14, 132, 0, 8, 148);
  let stub = group(b);
  shaft(stub, 127, 200);
  let parts = [drive, loose, hub, forkPart],
    tires = scene.children.filter((p) => p.userData.rim);
  let ground = group(scene),
    shadows = group(scene);
  for (let [x, z, w, d] of [
    [-185, -113, 550, 306],
    [347, -254, 322, 208],
  ]) {
    box(ground, steel, x, -151, z, w, 17, d, 6);
    box(ground, alu, x, -140, z, w - 4, 8, d - 4, 3);
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        cyl(
          ground,
          black,
          x + i * (w / 2 - 22),
          -133,
          z + j * (d / 2 - 20),
          7,
          9,
          6,
        ).rotation.z = 0;
      }
  }
  for (let x of [-384, -316]) box(ground, steel, x, -75, -34, 14, 127, 92, 3);
  for (let [x, z] of [
    [-375, -210],
    [-244, -210],
    [-70, -210],
    [-175, 0],

    [336, -252],
    [301, 0],
    [-305, 210],
    [340, 210],
  ]) {
    box(ground, steel, x, -100, z, 41, 104, 62, 4);
    if (z === 210 || x === 301) {
      box(ground, black, x, -153, z, 75, 14, 102, 4);
      cyl(ground, steel, x, 0, z, 35, 22);
      box(ground, steel, x, -43, z, 22, 83, 61, 5);
    }
  }
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  let ctx = canvas.getContext("2d"),
    gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(25,35,48,.39)");
  gr.addColorStop(1, "rgba(25,35,48,0)");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  let shadow = new T.MeshBasicMaterial({
    transparent: true,
    map: new T.CanvasTexture(canvas),
    depthWrite: false,
  });
  for (let [x, z, w, h] of [
    [0, 0, 1400, 1150],
    [-191, -94, 900, 630],
    [343, -254, 490, 355],
    [-452, 210, 240, 406],
    [452, 210, 240, 406],
    [250, 158, 426, 402],
  ])
    mesh(shadows, new T.PlaneGeometry(w, h), shadow, x, -161, z).rotation.x =
      -pi / 2;
  // Batch fixed geometry within each moving subassembly.
  function batch(g) {
    let buckets = new Map();
    for (let o of [...g.children]) {
      if (o.isGroup) {
        batch(o);
        continue;
      }
      if (!o.isMesh || covers.includes(o) || o.material.isMeshBasicMaterial)
        continue;
      let list = buckets.get(o.material) || [];
      list.push(o);
      buckets.set(o.material, list);
    }
    for (let [m, list] of buckets)
      if (list.length > 1) {
        let pieces = list.map((o) => {
          o.updateMatrix();
          g.remove(o);
          let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
          geo.clearGroups();
          return geo.applyMatrix4(o.matrix);
        });
        mesh(g, mergeGeometries(pieces), m);
      }
  }
  const specs = catalogue({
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
  });
  batch(scene);
  const breakdown = createBreakdown(specs, scene, cam, controls, renderer);
  let ghostMat = new T.MeshBasicMaterial({
    color: 0xf77519,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  let ghosts = parts.map((o) => {
    let g = o.clone();
    g.traverse((obj) => {
      if (obj.isMesh) obj.material = ghostMat;
    });
    scene.add(g);
    return g;
  });
  let anchors = {
    发动机: [-318, 205, -210],
    发电机: [-80, 89, -210],
    驱动电机: [-164, 74, 0],
    动力电池: [365, 70, -254],
    差速器: [270, 132, 210],
    电机控制器: [-350, 96, -34],
    输出轴: [99, 0, 0],
    车轮: [452, 100, 210],
    主动齿轮: [50, 0, -210],
    空套齿轮: [50, 0, 0],
    花键毂: [159, 0, 0],
    拨叉与滑套: [146, 40, 0],
  };
  let focus = "",
    goal,
    aim,
    follow = false,
    lastB = 0;
  function view(name = "") {
    focus = name;
    follow = false;
    let aspect = cam.aspect;
    let pos = anchors[name] || [0, 15, 0],
      dist = 790,
      dir = [0.65, 0.84, 1.45];
    if (!name) dist = Math.max(1860, 2670 / aspect);
    if (name === "装配") {
      pos = [75, 15, -32];
      dist = Math.max(1290, 1220 / aspect);
      dir = [0.88, 1.4, 0.5];
    }
    if (name === "碰撞") {
      pos = [118, 4, 0];
      dist = Math.max(420, 455 / aspect);
      dir = [0.055, 0.21, 1];
    }
    if (name === "接合") {
      pos = [116, 10, 0];
      dist = Math.max(680, 680 / aspect);
      dir = [0.12, 0.48, 1.2];
    }
    if (anchors[name]) {
      pos = [pos[0], 0, pos[2]];
      dist = Math.max(1000, 1190 / aspect);
      dir = [0.66, 1.55, 1];
    }
    if (name === "沿轴") {
      pos = [-151, 25, -140];
      dist = Math.max(1190, 1440 / aspect);
      dir = [0.08, 2, 0.36];
    }
    aim = V(...pos);
    goal = V(...dir)
      .setLength(dist)
      .add(aim);
    cam.up.set(0, 1, 0);
  }
  function resize() {
    cam.aspect = stage.clientWidth / stage.clientHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight);
    if (breakdown.active) breakdown.fit();
    else view(focus);
  }
  resize();
  cam.position.copy(goal);
  controls.target.copy(aim);
  new ResizeObserver(resize).observe(stage);
  controls.addEventListener("start", () => (goal = null));
  const rotateWheel = directionRing(scene, -76, 210, 58);
  const rotateMotor = directionRing(scene, -49, 0, 62);
  const rotateEngine = directionRing(scene, -79, -210, 74);
  const tyreMarks = tires.map((p) =>
    directionRing(scene, p.position.x, 210, 116),
  );
  wheelInput(renderer.domElement, scene, cam, (angle) => {
    goal = null;
    turnWheel(angle);
  });
  let start,
    ray = new T.Raycaster();
  const viewport = renderer.domElement;
  // Measure distance along the cursor ray, so zooming stops before a foreground wheel.
  viewport.addEventListener(
    "wheel",
    (event) => {
      const rect = viewport.getBoundingClientRect();
      ray.setFromCamera(
        {
          x: (2 * (event.clientX - rect.left)) / rect.width - 1,
          y: 1 - (2 * (event.clientY - rect.top)) / rect.height,
        },
        cam,
      );
      const hit = ray
        .intersectObjects(
          breakdown.active ? breakdown.display.children : scene.children,
        )
        .find(({ object }) => {
          for (let node = object; node; node = node.parent) {
            if (!node.visible) return false;
            if (node.userData.id) return true;
          }
          return false;
        });
      if (hit) {
        const distance = T.MathUtils.clamp(
          hit.distance,
          controls.minDistance,
          controls.maxDistance,
        );
        controls.target
          .copy(cam.position)
          .addScaledVector(cam.getWorldDirection(V()), distance);
      }
    },
    { capture: true, passive: true },
  );
  // Labels float above the viewport and must not block the wheel.
  stage.addEventListener(
    "wheel",
    (event) => {
      if (event.target === viewport || event.target.closest("#tools, #play"))
        return;
      event.preventDefault();
      viewport.dispatchEvent(
        new WheelEvent("wheel", {
          clientX: event.clientX,
          clientY: event.clientY,
          deltaY: event.deltaY,
          deltaMode: event.deltaMode,
          ctrlKey: event.ctrlKey,
          cancelable: true,
        }),
      );
    },
    { passive: false },
  );
  stage.addEventListener(
    "pointerdown",
    (e) => (start = [e.clientX, e.clientY]),
  );
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5)
      return;
    let rect = stage.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: (e.offsetX / rect.width) * 2 - 1,
        y: 1 - (e.offsetY / rect.height) * 2,
      },
      cam,
    );
    for (let h of ray.intersectObjects(
      breakdown.active ? breakdown.display.children : scene.children,
    )) {
      if (breakdown.active) {
        const item = h.object.userData.item;
        if (item?.node.visible) return breakdown.choose(item);
        continue;
      }
      let obj = h.object,
        ok = true;
      while (obj) {
        if (!obj.visible) ok = false;
        if (obj.userData.id && ok) return select(obj.userData.id);
        obj = obj.parent;
      }
    }
  });
  function screen(point) {
    let q = V(...point).project(cam);
    return [
      ((q.x + 1) * stage.clientWidth) / 2,
      ((1 - q.y) * stage.clientHeight) / 2,
    ];
  }
  function draw(s, u, dt) {
    let a = -s.a * 2 + pi / 20;
    crank.rotation.x = gen.rotation.x = drive.rotation.x = a;
    motor.rotation.x = b.rotation.x = hub.rotation.x = slider.rotation.x = s.b;
    loose.rotation.x = s.a;
    wheel.rotation.x = -s.b / 2 + pi / 40;
    for (let p of tires) p.userData.rim.rotation.x = wheel.rotation.x;
    for (let { rod, piston, offset } of rods) {
      let z = 30 * Math.sin(a + offset),
        y = 30 * Math.cos(a + offset);
      rod.position.setY(y);
      rod.position.setZ(z);
      rod.rotation.x = -Math.asin(z / 94);
      piston.position.y = y + Math.sqrt(94 ** 2 - z ** 2) + 7;
    }
    covers.forEach((p) => (p.visible = u.shell));
    let near = focus === "碰撞" || focus === "接合" || focus === "装配";
    for (let p of [engine, battery, power, ...tires, ground, wires, shadows])
      p.visible = !near;
    const arrows =
      !near && !u.explode && (u.hand ? !u.hideHandArrows : u.arrows);
    const spin = u.hand
      ? u.direction
      : s.paused
        ? 0
        : s.speed || (u.turn > 0 && s.lock)
          ? -1
          : 0;
    const engineSpin = u.hand
      ? s.lock
        ? spin
        : 0
      : s.paused
        ? 0
        : s.rpm || u.turn > 0
          ? -1
          : 0;
    rotateWheel(arrows, wheel.rotation.x, spin);
    rotateMotor(arrows, s.b, -spin);
    rotateEngine(arrows, a, engineSpin);
    tyreMarks.forEach((update) => update(arrows, wheel.rotation.x, spin));
    let cut = focus === "碰撞" || focus === "接合",
      assem = focus === "装配" && (s.parts < 4 || u.install >= 0 || u.explode);
    full.visible = !cut;
    stub.visible = cut;
    final.visible = diff.visible = !cut && !assem;
    for (let p of [motor.parent, gen.parent]) p.visible = !cut;
    ghosts.forEach((p, i) => (p.visible = u.selected === i));
    parts.forEach((p, i) => {
      p.visible = i < s.parts && !(i === 0 && cut);
      let offset = u.explode
        ? [120, 30, 110, 250][i]
        : u.install === i
          ? u.amount * (i === 0 ? 140 : i === 1 ? 190 : 115)
          : 0;
      p.position.x = [50, 50, 159, 159][i] + offset;
      p.position.y = 0;
    });
    fork.position.x = slider.position.x = 20 - 33 * s.travel;
    if (!cut) u.follow = false;
    if (follow !== u.follow) {
      follow = u.follow;
      lastB = u.alignment ? 0 : s.b;
    }
    if (follow) {
      for (let part of [b, hub, slider, loose]) part.rotation.x -= s.b - lastB;
    }
    fork.visible = !follow;
    forkPart.children
      .filter((o) => o.isMesh)
      .forEach((o) => (o.visible = !follow));
    let r = read(s);
    for (let line of lines) {
      const { stripe, map, type } = line;
      let power = [
        r.gen,
        r.motor,
        r.toBattery,
        r.gen || s.share,
        r.demand,
        s.share,
      ][type];
      stripe.visible = !u.hand && u.flow && !near && !!power;
      if (!s.paused)
        line.offset = (line.offset - dt * s.slow * 1.65 * Math.sign(power)) % 1;
      map.offset.x = line.offset;
    }
    if (goal) {
      let f = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : 1 - Math.exp(-dt * 8);
      cam.position.lerp(goal, f);
      controls.target.lerp(aim, f);
      if (cam.position.distanceTo(goal) < 0.1) goal = null;
    }
    controls.update();
    renderer.render(scene, cam);
  }
  return {
    breakdown,
    view,
    draw,
    screen,
    anchors,
    controls,
    get focus() {
      return focus;
    },
  };
}
