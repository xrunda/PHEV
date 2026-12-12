import "./style.css";
import { build } from "./model";
import { init, read, request, tick } from "./sim";
import {
  createIcons,
  RotateCcw,
  CircleHelp,
  Focus,
  Layers,
  Tags,
  Route,
  Pause,
  Play,
  Power,
  ArrowRight,
  ChevronRight,
  Magnet,
  Settings2,
  Move3d,
  Plus,
  Minus,
  Box,
  Check,
  Split,
  ZoomIn,
  ZoomOut,
  Eye,
  Undo2,
  ScanLine,
  Rotate3d,
  PlugZap,
  Cog,
  Waypoints,
} from "lucide";
const $ = (sel) => document.querySelector(sel),
  icons = () =>
    createIcons({
      icons: {
        RotateCcw,
        CircleHelp,
        Focus,
        Layers,
        Tags,
        Route,
        Pause,
        Play,
        Power,
        ArrowRight,
        ChevronRight,
        Magnet,
        Settings2,
        Move3d,
        Plus,
        Minus,
        Box,
        Check,
        Split,
        ZoomIn,
        ZoomOut,
        Eye,
        Undo2,
        ScanLine,
        Rotate3d,
        PlugZap,
        Cog,
        Waypoints,
      },
    });
const icon = (n) => '<i data-lucide="' + n + '"></i>';
let states = [0, 1, 2].map(init),
  s = states[0],
  u = { flow: true, tags: true, install: -1 },
  selected = -1,
  timer,
  backup;
const titles = ["增程驱动", "加装直驱", "同步接合"],
  parts = ["主动齿轮", "空套齿轮", "花键毂", "拨叉与滑套"];
if (!document.createElement("canvas").getContext("webgl2")) {
  $("#stage").innerHTML =
    '<p style="margin:40px">当前浏览器无法启动 WebGL 2。请启用图形加速，或换用支持 WebGL 2 的浏览器重新打开。</p>';
  throw Error("WebGL 2 unavailable");
}
let model = build($("#stage"), (name) => {
  if (selected >= 0) return msg("请将零件放到橙色安装位");
  go(name);
});
function msg(t) {
  clearTimeout(timer);
  $("#msg").textContent = t;
  timer = setTimeout(() => ($("#msg").textContent = ""), 3300);
}
function go(name = "") {
  u.follow = false;
  model.view(name);
  toolbar();
  let el = $("[data-id=follow]");
  if (el) el.classList.remove("on");
}
function enter(i) {
  backup = null;
  s = states[i];
  selected = -1;
  u.install = -1;
  u.explode = false;
  u.turn = 0;
  u.nudge = false;
  u.shell = false;
  msg("");
  go(["", "装配", "接合"][i]);
  render();
}
$("#help").innerHTML = icon("circle-help") + "操作指南";
$("#reset").innerHTML = icon("rotate-ccw");
$("#help").onclick = () => $("dialog").showModal();
$("#close").onclick = () => $("dialog").close();
$("#reset").onclick = () => {
  states[s.mode] = init(s.mode);
  enter(s.mode);
};
function btn(id, t, cls = "", title = "") {
  return (
    '<button class="' +
    cls +
    '" data-id="' +
    id +
    '" title="' +
    title +
    '">' +
    t +
    "</button>"
  );
}
function toolbar() {
  $("#tools").innerHTML = [
    ["home", "focus", "整机视角"],
    ["shell", "layers", "开合外壳"],
    ["tags", "tags", "零件标签"],
    ["flow", "route", "能量路径"],
    ["in", "zoom-in", "放大"],
    ["out", "zoom-out", "缩小"],
  ]
    .map(([id, i, t]) => btn(id, icon(i), u[id] ? "on" : "", t))
    .join("");
  $("#play").innerHTML =
    btn("pause", icon(s.paused ? "play" : "pause"), "", "暂停或继续") +
    btn("slow", s.slow + "×", "", "切换慢放") +
    (model.focus ? btn("home", "返回整机") : "");
  $("#legend").style.visibility = u.flow ? "visible" : "hidden";
  icons();
}
const span = (id) => '<span id="' + id + '"></span>';
function range(name, label, min, max, unit, step = 1, disabled = false) {
  return (
    "<label>" +
    label +
    "<b>" +
    span(name + "Val") +
    " " +
    unit +
    '</b></label><input aria-label="' +
    label +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" id="' +
    name +
    '" value="' +
    s[name] +
    '" ' +
    (disabled ? "disabled" : "") +
    ">"
  );
}
function stats(items) {
  return (
    '<div class="stats">' +
    items
      .map(
        ([name, id, unit]) =>
          "<div>" +
          name +
          "<strong>" +
          span(id) +
          " <small>" +
          unit +
          "</small></strong></div>",
      )
      .join("") +
    "</div>"
  );
}
function render() {
  let i = s.mode;
  $("nav").innerHTML = titles
    .map((t, j) =>
      btn(
        "tab" + j,
        '<canvas width="190" height="120"></canvas><div><small>实验 0' +
          (j + 1) +
          "</small><b>" +
          t +
          "</b></div>" +
          icon("chevron-right"),
        i === j ? "active" : "",
      ),
    )
    .join("");
  document.querySelectorAll("nav canvas").forEach((el, j) => thumb(el, j));
  let body =
    '<div class="eyebrow">实验 0' +
    (i + 1) +
    "<em></em>" +
    titles[i] +
    "</div><h1>" +
    [
      "发动机转了，<br>车轮为什么没转？",
      "怎样让发动机<br>直接驱动车轮？",
      "车轮已经在转，<br>发动机怎么接上？",
    ][i] +
    "</h1>";
  if (!i)
    body +=
      "<p>调高发电功率，看看车轮会不会转。再踩下加速踏板，观察哪台电机带动车轮。</p>" +
      stats([
        ["发动机", "rpm", "rpm"],
        ["车速", "velocity", "km/h"],
        ["电池", "bat", "kW"],
      ]) +
      '<div class="switch">发动机' +
      btn(
        "engine",
        icon("power") + (s.engine ? "运行中" : "已关闭"),
        s.engine ? "running" : "",
      ) +
      "</div>" +
      range("load", "发电功率", 0, 40, "kW", 1, !s.engine) +
      range("pedal", "加速踏板", 0, 100, "%") +
      '<div class="note">' +
      icon("plug-zap") +
      span("note") +
      "</div>" +
      btn("trace", icon("route") + "看看发动机连着谁", "outline");
  if (i === 1) {
    body +=
      "<p>" +
      [
        "先选「主动齿轮」，再点橙色安装位。发动机一转，这个小齿轮就会跟着转。",
        "把大齿轮套到另一根轴上，让它的齿和小齿轮咬在一起。它能绕着轴自由转，所以叫空套齿轮。",
        "点「试转曲轴」，看大齿轮转时，轴上的黄线动不动。再装上带一圈凹槽的花键毂。",
        "装上最后一组零件。黄色的拨叉能推动蓝色的滑套，让它沿着凹槽滑动。",
        "先点「试转曲轴」，再点「接合」并试转一次。哪一次车轮会跟着转？",
      ][s.parts] +
      "</p><label>装配托盘 <b>" +
      s.parts +
      ' / 4</b></label><div class="tray">' +
      parts
        .map((p, j) =>
          btn(
            "part" + j,
            icon(j < s.parts ? "check" : j === 3 ? "split" : "cog") + p,
            j < s.parts ? "done" : selected === j ? "on" : "",
          ),
        )
        .join("") +
      '</div><div class="row">' +
      btn("undo", icon("undo-2") + "拆一步") +
      btn("demo", s.parts === 4 ? "重新装配" : "单步演示") +
      "</div>";
    if (s.parts >= 2)
      body += btn("turn", icon("rotate-3d") + "试转曲轴", "outline");
    if (s.parts === 4)
      body +=
        '<div class="row">' +
        btn("explode", u.explode ? "复原" : "分解视图") +
        btn("join", s.lock ? "断开" : "接合", "primary") +
        "</div>";
    body += '<div class="note">' + icon("settings-2") + span("note") + "</div>";
  }
  if (i === 2)
    body +=
      (s.lock
        ? "<p>两边已经连在一起。拖动车速滑块，看发动机转速怎样跟着变。</p>"
        : "<p>蓝色这边跟车轮一起转。调节发动机，让橙色这边转得一样快，再让凸齿对准空隙。</p>") +
      stats([
        ["橙色齿轮", "loose", "rpm"],
        ["蓝色滑套", "sleeve", "rpm"],
        ["转速差", "delta", "rpm"],
      ]) +
      range("speed", "车速", 30, 90, "km/h", 3) +
      range(
        "target",
        "发动机目标转速",
        800,
        3300,
        "rpm",
        10,
        s.lock || s.auto,
      ) +
      '<div class="row">' +
      btn(
        "engine",
        s.lock ? "接合特写" : s.engine ? "关闭发动机" : "启动发动机",
      ) +
      btn("join", s.lock ? "断开" : "试着接上", "primary") +
      '</div><div class="row">' +
      btn("preset", "模拟卡住") +
      btn("nudge", "转一点") +
      btn("follow", "跟着轴看", u.follow ? "on" : "") +
      '</div><div class="note">' +
      icon("settings-2") +
      span("note") +
      "</div>";
  if (i === 2) body += btn("compare", "同样的车速，谁在带动车轮？", "outline");
  if (backup) {
    $("aside").innerHTML =
      '<div class="eyebrow">同速对比 · 60 km/h</div><h1>' +
      ["典型增程", "装了齿轮，还没接上", "发动机也在带动车轮"][s.demo] +
      "</h1><p>" +
      [
        "发动机带着发电机发电，电机控制器把电送到驱动电机，由它带动车轮。",
        "橙色齿轮在转，但还没和蓝色滑套接上。现在仍然只有驱动电机带动车轮。",
        "两边接上了。这个例子里，发动机通过齿轮提供 70% 的动力，驱动电机提供其余 30%。",
      ][s.demo] +
      "</p>" +
      stats([
        ["发动机", "rpm", "rpm"],
        ["车速", "velocity", "km/h"],
        ["电池", "bat", "kW"],
      ]) +
      ["原始增程", "已装但断开", "两者一起驱动"]
        .map((t, j) => btn("snap" + j, t, s.demo === j ? "on" : ""))
        .join("") +
      "<footer>" +
      btn("back", "返回同步实验", "cta") +
      "</footer>";
    toolbar();
    return;
  }
  $("aside").innerHTML =
    body +
    "<footer>" +
    btn(
      i === 2 ? "auto" : "tab" + (i + 1),
      ["加装直驱", "同步接合", s.lock ? "重做同步实验" : "自动同步"][i] +
        icon("arrow-right"),
      "cta",
    ) +
    "</footer>";
  toolbar();
  update();
}

function update() {
  let r = read(s);
  function put(id, v) {
    let el = $("#" + id);
    if (el && el.textContent !== String(v)) el.textContent = v;
  }
  for (let id of ["speed", "target", "pedal", "load"]) {
    let el = $("#" + id);
    if (!el) continue;
    let value =
      id === "load" && !s.engine
        ? 0
        : id === "target" && s.lock
          ? 2 * r.b
          : s[id];
    el.value = value;
    put(id + "Val", Math.round(value));
    el.style.setProperty(
      "--fill",
      (100 * (el.value - el.min)) / (el.max - el.min) + "%",
    );
  }
  put("rpm", Math.round(s.rpm));
  put("velocity", Math.round(s.speed));
  put("bat", Math.abs(r.battery).toFixed(1));
  const label = $("#bat")?.parentElement.parentElement.firstChild;
  if (label)
    label.textContent =
      r.battery < 0 ? "电池充电" : r.battery > 0 ? "电池放电" : "电池功率";
  put("loose", Math.round(r.a));
  put("sleeve", Math.round(r.b));
  put("delta", Math.round(Math.abs(r.delta)));
  put(
    "note",
    !s.mode
      ? r.battery < 0
        ? "电池正在充电。发电机多发的电存进了电池。"
        : r.battery > 0
          ? "电池正在放电，把电送给驱动电机。"
          : r.gen
            ? "发电刚好够驱动电机使用。"
            : "试试启动发动机或踩下加速踏板。"
      : s.mode === 1
        ? u.explode
          ? "分解暂停中，复原后可继续操作。"
          : s.lock
            ? "齿轮和轴连在一起了。点「试转曲轴」看看车轮。"
            : s.parts >= 2
              ? "空套齿轮可以绕轴转动，轴仍然静止。"
              : "拖动零件到安装位，或点选后再点安装位。"
        : s.release
          ? "驱动电机接过全部动力，等发动机不再带动车轮，两边就会分开。"
          : s.lock
            ? s.travel < 1
              ? "黄色拨叉正在把蓝色的齿推入橙色的空隙。"
              : "发动机提供 " +
                Math.round(s.share * 100) +
                "% 的动力，电机提供其余 " +
                Math.round(100 - s.share * 100) +
                "%。"
            : !s.engine
              ? "发动机还没转。点「试着接上」，看看能不能接上。"
              : "发动机 " +
                Math.round(s.rpm) +
                " rpm · " +
                (Math.abs(r.delta) > 5
                  ? "把发动机调到 " + Math.round(r.b * 2) + " rpm"
                  : r.aligned
                    ? "齿已对准空隙，点「试着接上」就能接上。"
                    : "两边的齿顶住了，点「转一点」让齿对准空隙。"),
  );
}
function fit() {
  if (s.mode !== 1 || selected !== s.parts || u.explode || u.install >= 0)
    return;
  u.install = s.parts++;
  selected = -1;
  u.amount = 1;
  render();
}
function act(id) {
  if (id.startsWith("tab")) return enter(+id.at(-1));
  if (id.startsWith("part")) {
    if (u.install >= 0) return msg("零件正在就位");
    let j = +id.at(-1);
    if (j < s.parts) return go(parts[j]);
    if (j !== s.parts) return msg("先安装" + parts[s.parts]);
    selected = j;
    go("装配");
    render();
    return;
  }
  if (id === "home") return go();
  if (id === "compare") {
    backup = s;
    go();
    return act("snap1");
  }
  if (id === "back") {
    s = backup;
    backup = null;
    go("接合");
    render();
    return;
  }
  if (id.startsWith("snap")) {
    let j = +id.at(-1);
    s = init(2);
    s.parts = j ? 4 : 0;
    s.engine = true;
    s.rpm = s.target = j === 2 ? 2000 : 1500;
    s.demo = j;
    if (j === 2) {
      s.lock = true;
      s.travel = 1;
      s.share = 0.7;
    }
    render();
    return;
  }
  if (["in", "out"].includes(id)) {
    model.controls.object.position
      .sub(model.controls.target)
      .multiplyScalar(id === "in" ? 0.8 : 1.25)
      .add(model.controls.target);
    return;
  }
  if (["shell", "flow", "tags"].includes(id)) {
    u[id] = !u[id];
    toolbar();
    return;
  }
  if (id === "pause") {
    s.paused = !s.paused;
    toolbar();
    return;
  }
  if (id === "slow") {
    s.slow = s.slow === 1 ? 0.25 : 1;
    toolbar();
    return;
  }
  if (id === "trace") {
    go("沿轴");
    msg("发动机只连着发电机。带动车轮的是前面那台驱动电机。");
  }
  if (id === "engine" && s.lock) return go("接合");
  if (id === "engine" && !s.lock) {
    s.engine = !s.engine;
    s.auto = false;
    s.paused = false;
  }
  if (id === "fit") fit();
  if (u.explode && ["turn", "join"].includes(id)) return msg("请先复原模型");
  if (id === "undo" || id === "demo") {
    if (u.install >= 0) return msg("零件正在就位");
    if (s.lock || s.travel) return msg("请先点「断开」，让两边分开");
    u.explode = false;
    go("装配");
    selected = -1;
    if (id === "undo") s.parts = Math.max(0, s.parts - 1);
    else if (s.parts === 4) s.parts = 0;
    else {
      selected = s.parts;
      fit();
    }
  }
  if (id === "turn" && !u.explode) {
    if (s.lock) go();
    if (s.travel > 0 && s.travel < 1) return msg("请等黄色拨叉停下来");
    s.paused = false;
    u.turn = 1.3;
  }
  if (id === "explode") {
    if (s.lock) return msg("请先点「断开」，让两边分开");
    u.explode = !u.explode;
    go("装配");
  }
  if (id === "join" && !u.explode) {
    if (s.lock && s.mode === 2) go("接合");
    if (u.install >= 0) return msg("零件正在就位");
    if (s.mode === 1 && !s.lock) {
      u.turn = 0;
      s.a = s.b + (Math.round(((s.a - s.b) * 3) / Math.PI) * Math.PI) / 3;
    }
    let t = request(s);
    if (t) msg(t);
  }
  if (id === "follow") {
    if (model.focus !== "接合") go("接合");
    u.follow = !u.follow;
  }
  if (id === "preset") {
    u.nudge = false;
    msg("");
    s = states[2] = init(2);
    s.rpm = s.target = 2000;
    s.a = Math.PI / 6;
    s.engine = true;
    go("接合");
  }
  if (id === "auto" && s.lock) {
    states[2] = init(2);
    return enter(2);
  }
  if (id === "auto" || id === "nudge") {
    if (s.lock) return msg("两边已经连上了，请先点「断开」");
    if (id === "nudge" && Math.abs(read(s).delta) > 5)
      return msg("先调节发动机，让橙色和蓝色的转速一样。");
    s.paused = false;
    s.auto = id === "auto";
    u.nudge = !s.auto;
    msg("");
  }
  render();
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-id]");
  if (b) act(b.dataset.id);
});
$("aside").oninput = (e) => {
  s[e.target.id] = +e.target.value;
  if (e.target.id === "target") s.engine = true;
  s.paused = false;
  update();
};
document.onkeydown = (e) => {
  if ($("dialog").open) return;
  if ("123".includes(e.key)) enter(+e.key - 1);
  if (e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    act("pause");
  }
};
let drag;
$("aside").addEventListener("pointerdown", (e) => {
  let id = e.target.closest("button")?.dataset.id;
  if (id?.startsWith("part") && +id.at(-1) === s.parts)
    drag = [e.clientX, e.clientY];
});
document.addEventListener("pointermove", (e) => {
  if (
    drag &&
    Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 6 &&
    selected !== s.parts
  )
    act("part" + s.parts);
});
document.addEventListener("pointerup", (e) => {
  if (
    drag &&
    selected >= 0 &&
    Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 6
  ) {
    if (document.elementFromPoint(e.clientX, e.clientY)?.closest(".target"))
      fit();
    else msg("还没对准，请点橙色安装位");
  }
  drag = null;
});
function labels() {
  let data =
    selected >= 0
      ? [[parts[selected], 0, 0]]
      : !u.tags
        ? []
        : model.focus === "装配"
          ? [
              ["主动齿轮", -76, -45],
              ["空套齿轮", -80, 66],
              ["花键毂", 70, 64],
              ["拨叉与滑套", 90, -72],
            ].slice(0, s.parts)
          : model.focus === "接合"
            ? [
                ["空套齿轮", -85, -58],
                ["拨叉与滑套", 92, 60],
              ]
            : model.focus
              ? []
              : [
                  ["发动机", -42, -38],
                  ["电机控制器", -65, -46],
                  ["发电机", 36, -49],
                  ["动力电池", 38, -42],
                  ["驱动电机", -44, 62],
                  ["差速器", 58, 76],
                ];
  let wrap = $("#labels"),
    key = JSON.stringify([data, selected]);
  if (wrap.dataset.key !== key) {
    wrap.dataset.key = key;
    wrap.innerHTML = data
      .map(
        ([name, x, y]) =>
          '<button class="' +
          (selected >= 0 ? "target" : "tag") +
          '" data-id="' +
          (selected >= 0 ? "fit" : "label") +
          '" style="--c:' +
          (["发动机", "差速器", "主动齿轮"].includes(name)
            ? "#fc6027"
            : "#148aba") +
          '">' +
          (selected >= 0 ? "＋ 安装" : name) +
          "<i></i></button>",
      )
      .join("");
    Array.from(wrap.children).forEach((el, j) => {
      if (selected < 0) el.onclick = () => go(data[j][0]);
    });
  }
  let used = [];
  data.forEach(([name, x, y], j) => {
    let [a, b] = model.screen(model.anchors[name]),
      el = wrap.children[j],
      k = wrap.clientWidth < 570 ? 0.58 : 1;
    let l = Math.max(
        38,
        Math.min(wrap.clientWidth - (b < 286 ? 87 : 42), a + x * k),
      ),
      t = b + y * k;
    el.hidden =
      t < 18 ||
      t > wrap.clientHeight - 22 ||
      used.some(([p, q]) => Math.abs(l - p) < 78 && Math.abs(t - q) < 31);
    if (!el.hidden) used.push([l, t]);
    el.style.left = l + "px";
    el.style.top = t + "px";
    let line = el.firstElementChild;
    line.style.width = Math.hypot(l - a, t - b) + "px";
    line.style.transform = "rotate(" + Math.atan2(b - t, a - l) + "rad)";
  });
}
function thumb(el, j) {
  let c = el.getContext("2d");
  c.translate(95, 60);
  c.rotate(-0.36);
  c.scale(0.85, 1);
  function disc(x, y, r, l, color, n = 0) {
    c.save();
    c.translate(x, y);
    c.scale(0.7, 1);
    for (let i = l; i >= 0; i -= 2) {
      c.beginPath();
      for (let a = 0; a < 120; a++) {
        let v = (a * Math.PI) / 60,
          h = n && Math.floor((a * n) / 60) % 2 ? r * 0.84 : r;
        c.lineTo(Math.cos(v) * h + i, Math.sin(v) * h);
      }
      c.closePath();
      c.fillStyle = i
        ? ["#49596a", "#adbdc9", "#708196"][Math.floor(l / 6) % 3]
        : color;
      c.fill();
    }
    c.fillStyle = "#364554";
    c.beginPath();
    c.arc(0, 0, r * 0.31, 0, 7);
    c.fill();
    c.restore();
  }
  if (j === 0) {
    disc(20, 0, 35, 44, "#627382");
    disc(-10, 0, 37, 29, "#fb813a");
    disc(-24, 0, 38, 14, "#ccd5dc");
    disc(-50, 0, 14, 42, "#879bad");
  }
  if (j === 1) {
    disc(0, -19, 34, 18, "#788998", 12);
    disc(-36, 20, 24, 19, "#ee7732", 10);
  }
  if (j === 2) {
    disc(16, 0, 35, 36, "#3285ae", 6);
    disc(-48, 0, 36, 42, "#fa782e", 6);
    disc(-70, 0, 13, 36, "#788998");
  }
}
enter(0);
let last = performance.now();
function loop(now) {
  let dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (u.install >= 0) {
    u.amount = Math.max(0, u.amount - dt * 1.6);
    if (!u.amount) u.install = -1;
  }
  if (s.mode === 1 && u.turn > 0 && !s.paused && !u.explode) {
    u.turn -= dt;
    s.a += dt * 2.6 * s.slow;
    if (s.lock) s.b += dt * 2.6 * s.slow;
  }
  if (s.mode === 2 && u.nudge && !s.paused && !s.lock) {
    let e = read(s).err;
    s.a -= Math.sign(e) * Math.min(Math.abs(e), dt * 0.43 * s.slow);
    if (Math.abs(e) < 0.01) u.nudge = false;
  }
  let key = [s.lock, s.engine, s.auto].join();
  if (!u.explode) tick(s, dt * s.slow);
  if (s.mode === 2 && s.share === 0.7 && !s.release && !s.shown && !backup) {
    s.shown = true;
    go();
    msg("发动机和电机现在一起带动车轮。");
  }
  if (!s.lock) s.shown = false;
  if (key !== [s.lock, s.engine, s.auto].join()) render();
  u.selected = selected;
  model.draw(s, u, dt);
  labels();
  update();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
