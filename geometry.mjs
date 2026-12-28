export const frames = [
  { id: "desktop", name: "Desktop", w: 1280, h: 720 },
  { id: "square", name: "Square", w: 800, h: 800 },
  { id: "mobile", name: "Mobile", w: 400, h: 500 },
];
export const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export const percent = (v) => +(v * 100).toFixed(5) + "%";
// Work in output pixels. Crop offsets range from 0 to the excess scaled size.
// Reserve [left,right] for the subject. Its entire interval must fit.
function axis(size, frame, start, extent, left, right) {
  const extra = Math.max(0, size - frame);
  const a = start * size,
    b = (start + extent) * size;
  const lo = Math.max(0, b - right),
    hi = Math.min(extra, a - left);
  const target = (a + b - left - right) / 2;
  const valid = lo <= hi + 1e-7;
  const offset = valid ? clamp(target, lo, hi) : clamp(target, 0, extra);
  return {
    valid,
    position: extra < 1e-7 ? 0.5 : offset / extra,
    short: valid ? 0 : Math.ceil(lo - hi - 1e-7),
  };
}
export function solve(image, box, frame, zone = 0.4, placement = "left") {
  const { w, h } = frame,
    scale = Math.max(w / image.w, h / image.h);
  const sw = image.w * scale,
    sh = image.h * scale;
  const y = axis(sh, h, box.y, box.h, 0, h);
  const full = axis(sw, w, box.x, box.w, 0, w);
  const below = placement === "below" || placement === "contain" || !zone;
  const x = below
    ? full
    : axis(
        sw,
        w,
        box.x,
        box.w,
        placement === "left" ? w * zone : 0,
        placement === "right" ? w * (1 - zone) : w,
      );
  const crop = !y.valid || !full.valid;
  const problem =
    placement === "contain"
      ? null
      : crop
        ? "crop"
        : !x.valid
          ? "overlap"
          : null;
  const pos =
    placement === "contain"
      ? "50% 50%"
      : percent((x.valid ? x : full).position) + " " + percent(y.position);
  return {
    problem,
    pos,
    placement,
    below,
    short: crop ? Math.max(full.short, y.short) : x.short,
    fit: placement === "contain" ? "contain" : "cover",
  };
}
