export const pitch = Math.PI / 3;
export function init(mode) {
  return {
    mode,
    parts: mode === 2 ? 4 : 0,
    engine: mode === 0,
    load: 20,
    pedal: 0,
    speed: mode === 2 ? 60 : 0,
    rpm: mode === 0 ? 1800 : 0,
    target: 900,
    a: 0,
    b: 0,
    travel: 0,
    share: 0,
    lock: false,
    auto: false,
    release: false,
    paused: false,
    slow: 1,
  };
}
export function read(s) {
  let b = (s.speed * 100) / 6,
    a = s.rpm / 2,
    err = Math.atan2(Math.sin((s.a - s.b) * 6), Math.cos((s.a - s.b) * 6)) / 6;
  const demand = s.mode === 0 ? s.pedal * 0.6 : s.speed * 0.5,
    gen = s.demo < 2 ? demand : s.mode === 0 && s.engine ? s.load : 0;
  const motor = demand * (1 - s.share);
  const battery = motor - gen;
  return {
    a,
    b,
    err,
    delta: a - b,
    aligned: Math.abs(err) < 0.095,
    gen,
    demand,
    motor,
    battery,
    // The cable runs from controller to battery. Positive battery power is discharge.
    toBattery: battery === 0 ? 0 : -battery,
  };
}
export function request(s) {
  if (s.paused) return "请先恢复运行";
  if (s.lock) {
    s.release = true;
    return "";
  }
  let r = read(s);
  if (s.parts < 4) return "先把四组零件装好";
  if (Math.abs(r.delta) > 5)
    return s.engine
      ? "两边转得不一样快。把发动机调到 " +
          Math.round(2 * r.b) +
          " rpm，再试一次。"
      : "蓝色这边在转，橙色这边还没动。先点「启动发动机」。";
  if (!r.aligned)
    return "两边的齿碰在一起了。先对准空隙，再推一次。";
  s.auto = false;
  s.lock = true;
  s.target = 2 * r.b;
  s.rpm = s.target;
  return "";
}
export function tick(s, dt) {
  if (s.paused) return;
  let approach = (v, t, k) => v + Math.min(k * dt, Math.max(-k * dt, t - v));
  if (s.mode === 0) s.speed = approach(s.speed, s.pedal * 1.2, 24);
  let r = read(s);
  if (s.auto && !s.lock) {
    s.engine = true;
    s.target = r.b * 2;
    if (Math.abs(r.delta) < 0.01) {
      if (r.aligned) request(s);
      else s.a -= Math.sign(r.err) * Math.min(0.55 * dt, Math.abs(r.err));
    }
  }
  if (s.lock) {
    s.rpm = r.b * 2;
    s.share = approach(
      s.share,
      s.release || s.travel < 1 || s.mode === 1 ? 0 : 0.7,
      0.45,
    );
    s.travel = approach(s.travel, s.release && !s.share ? 0 : 1, 1.6);
    if (s.release && !s.travel) {
      s.lock = s.release = s.engine = false;
      s.target = 900;
    }
  } else
    s.rpm = approach(
      s.rpm,
      !s.engine ? 0 : s.mode === 0 ? 1000 + s.load * 40 : s.target,
      1050,
    );
  let k = (dt * Math.PI) / 30 / 24;
  s.b += r.b * k;
  s.a += (s.rpm / 2) * k;
}

// Both wheels turn together on the stand. Two external gear pairs reverse twice.
export function roll(state, radians) {
  state.b -= 2 * radians;
  if (state.parts === 4 && state.lock && state.travel === 1)
    state.a -= 2 * radians;
}

// Absolute poses for an isolated slow-motion illustration. Contact occurs at
// x=110.3 (orange tip) and x=125.7 minus the slider's 33 mm stroke.
export function contactFrame(seconds, correct) {
  const t = Math.min(3.4, seconds),
    impact = 1.8;
  const smooth = (x) => {
    x = Math.max(0, Math.min(x, 1));
    return x * x * (3 - 2 * x);
  };
  const motion = correct ? t : t - Math.min(0.56, Math.max(0, t - impact));
  const b = motion * 1.2;
  const a = correct
    ? b + 0.42 * (1 - smooth(t / 1.45))
    : b + pitch / 2 + (impact - motion) * 0.84;
  const travel = correct
    ? smooth((t - 1.5) / 1.4)
    : (15.4 / 33) *
      smooth((motion - 0.55) / 1.25) *
      (1 - smooth((motion - impact) / 0.26));
  return { a, b, travel, hit: t >= impact, done: t >= 3.4 };
}
