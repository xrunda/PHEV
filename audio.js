// Synthesized teaching cues, generated locally and silent until enabled.
let ctx,
  bus,
  voices = [];
export async function toggleSound(enabled) {
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(ctx.destination);
    for (const type of ["sine", "triangle", "sine", "sine"]) {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain();
      osc.type = type;
      amp.gain.value = 0;
      osc.connect(amp).connect(bus);
      osc.start();
      voices.push({ osc, amp });
    }
  }
  if (enabled) await ctx.resume();
  bus.gain.setTargetAtTime(enabled ? 0.6 : 0, ctx.currentTime, 0.015);
}
export function strike(kind) {
  if (!ctx || document.hidden) return;
  const time = ctx.currentTime;
  const [hz, volume, tail] = {
    impact: [470, 0.19, 0.22],
    click: [900, 0.095, 0.085],
    fit: [1450, 0.05, 0.065],
  }[kind];
  for (const scale of [1, 1.61, 2.78]) {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain();
    osc.frequency.value = hz * scale;
    amp.gain.setValueAtTime(volume / scale, time);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + tail);
    osc.connect(amp).connect(bus);
    osc.start();
    osc.stop(time + tail + 0.01);
  }
}
export function soundFrame(s, velocity = 0) {
  if (!ctx) return;
  const rpm = s?.rpm || 0,
    speed = s?.speed || 0;
  const hz = rpm / 30,
    rolling = speed / 100 + Math.min(1, Math.abs(velocity) * 0.15);
  const tones = [
    [hz, 0.09],
    [hz * 2, 0.031],
    [155 + rolling * 305, Math.min(0.027, rolling * 0.033)],
    [300 + rpm * 0.12, rpm > 0 && rpm < 800 ? 0.016 : 0],
  ];
  voices.forEach(({ osc, amp }, i) => {
    const [f, v] = tones[i];
    osc.frequency.setTargetAtTime(Math.max(28, f), ctx.currentTime, 0.04);
    amp.gain.setTargetAtTime(
      f && !document.hidden ? v : 0,
      ctx.currentTime,
      0.045,
    );
  });
}
document.addEventListener("visibilitychange", () => soundFrame(null));
