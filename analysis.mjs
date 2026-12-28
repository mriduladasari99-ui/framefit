import { compose, percent } from "./geometry.mjs";
export const typefaces = {
  Georgia: "Georgia, serif",
  Inter: "Inter, Arial, sans-serif",
  Manrope: "Manrope, Arial, sans-serif",
  "System Sans": "system-ui, sans-serif",
};
export const positions = [
  "Top left",
  "Top center",
  "Top right",
  "Middle left",
  "Middle center",
  "Middle right",
  "Bottom left",
  "Bottom center",
  "Bottom right",
];
export const palette = {
  Dark: "#2c1b14",
  White: "#ffffff",
  Yellow: "#ffdf58",
  Black: "#000000",
};
const linear = Array.from({ length: 256 }, (_, i) => {
  const v = i / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
const light = (r, g, b) =>
  0.2126 * linear[r] + 0.7152 * linear[g] + 0.0722 * linear[b];
const luminance = (c) =>
  light(
    ...c
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16)),
  );
const ratio = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
const canvas = () =>
  document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
const mask = canvas(),
  photo = canvas();
function layout(f, o) {
  const font = (o.size * f.w) / 100,
    step = font * 1.06,
    limit = (f.w * o.width) / 100;
  const face = o.weight + " " + font + "px " + typefaces[o.typeface];
  mask.font = face;
  mask.letterSpacing = -0.045 * font + "px";
  const measure = (s) => mask.measureText(s).width;
  const lines = [];
  let line = "";
  for (const word of o.title.split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (measure(next) <= limit) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (line && measure(line + ch) > limit) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  lines.push(line);
  const w = Math.max(...lines.map(measure)),
    h = step * lines.length;
  const x = [0.05 * f.w, (f.w - w) / 2, 0.95 * f.w - w][o.anchor % 3];
  const y = [0.06 * f.h, (f.h - h) / 2, 0.94 * f.h - h][
    Math.floor(o.anchor / 3)
  ];
  return { x, y, w, h, lines, face, font, step };
}
function sample(r, image) {
  const { t, w, h, color, shade } = r;
  const ink = luminance(color),
    tint = ink > 0.179 ? 0 : 255;
  const alpha = shade / 100;
  const start = percent(Math.max(0, t.x / w - 0.22)),
    end = percent(Math.min(1, (t.x + t.w) / w + 0.22));
  const solid = "rgba(" + [tint, tint, tint, alpha].join(",") + ")";
  const stops = [
    t.x > 0.1 * w ? "transparent " + start : null,
    solid + " " + percent(t.x / w),
    solid + " " + percent((t.x + t.w) / w),
    t.x + t.w < 0.9 * w ? "transparent " + end : null,
  ];
  if (alpha)
    r.gradient =
      "linear-gradient(to right, " + stops.filter(Boolean).join(", ") + ")";
  if (!image.bitmap || r.tall) return null;
  const k = 480 / w,
    scale = Math.max(w / image.w, h / image.h);
  const [px, py] = r.pos.split(" ").map((v) => parseFloat(v) / 100);
  const W = image.w * scale,
    H = image.h * scale;
  for (const ctx of [photo, mask]) {
    ctx.canvas.width = 480;
    ctx.canvas.height = Math.ceil(k * h);
    ctx.scale(k, k);
  }
  photo.fillStyle = "#f2efe9";
  photo.fillRect(0, 0, w, h);
  photo.drawImage(image.bitmap, (w - W) * px, (h - H) * py, W, H);
  if (alpha) {
    photo.fillStyle = solid;
    photo.fillRect(0, 0, w, h);
  }
  mask.font = t.face;
  mask.letterSpacing = -0.045 * t.font + "px";
  mask.textBaseline = "middle";
  mask.textAlign = r.align;
  t.lines.forEach((line, i) =>
    mask.fillText(
      line,
      t.x + { left: 0, center: 0.5, right: 1 }[r.align] * t.w,
      t.y + (i + 0.5) * t.step,
    ),
  );
  const read = (ctx) => ctx.getImageData(0, 0, 480, ctx.canvas.height).data;
  const pixels = read(photo),
    letters = read(mask);
  let min = Infinity,
    total = 0,
    weak = 0;
  for (let i = 0; i < pixels.length; i += 4)
    if (letters[i + 3] > 32) {
      const value = ratio(ink, light(pixels[i], pixels[i + 1], pixels[i + 2]));
      total++;
      if (value < r.target) weak++;
      min = Math.min(min, value);
    }
  return total ? { min, fraction: weak / total } : null;
}
export function check(f, image, box, o) {
  const t = layout(f, o);
  const r = {
    ...f,
    ...o,
    box,
    t,
    ...compose(image, box, f, o.title ? t : null, o.mode),
  };
  r.text = r.below ? o.title : t.lines.join("\n");
  r.tall = !r.below && t.h > f.h * 0.88;
  // Evaluate at the named frame width, independent of the editor's zoom.
  r.fontPx = r.below ? f.w * 0.06 : t.font;
  r.target = r.fontPx >= (o.weight >= 700 ? (14 * 96) / 72 : 24) ? 3 : 4.5;
  const stats = !o.title
    ? null
    : r.below
      ? { min: ratio(luminance("#202020"), luminance("#f2efe9")), fraction: 0 }
      : sample(r, image);
  r.contrast = stats?.min ?? null;
  r.weak = stats?.fraction ?? 0;
  // This distinction only changes the explanation. Even one weak sample warrants review.
  r.localized = r.weak > 0 && r.weak < 0.05;
  r.issue = [
    r.problem === "crop" && "Subject cropped",
    r.overlap && "Text overlaps subject",
    r.tall && "Text too tall",
    o.title &&
      !r.tall &&
      (r.contrast === null
        ? "Contrast unavailable"
        : r.localized
          ? "Low contrast in spots"
          : r.weak > 0 && "Low contrast"),
  ]
    .filter(Boolean)
    .join(" · ");
  return r;
}
export function suggest(f, image, box, o) {
  const fixes = [];
  const attempt = (label, patch) => {
    const result = check(f, image, box, { ...o, ...patch });
    if (result.issue) return false;
    fixes.push({ label, patch, result });
    return true;
  };
  if (check(f, image, box, o).problem === "crop") {
    attempt("Show full image", { mode: "contain" });
    return fixes;
  }
  const colors = Object.entries(palette).filter(([, v]) => v !== o.color);
  for (const [name, color] of colors) attempt(name + " text", { color });
  const anchors = positions.map((_, i) => i).filter((a) => a !== o.anchor);
  for (const anchor of anchors) {
    const label = "Move to " + positions[anchor].toLowerCase();
    if (!attempt(label, { anchor })) {
      for (const [name, color] of colors)
        if (
          attempt(label + " · " + name.toLowerCase() + " text", {
            anchor,
            color,
          })
        )
          break;
    }
  }
  const soften = (patch, label) => {
    for (const shade of [20, 35, 50, 65, 80])
      if (attempt(label + shade + "% gradient", { ...patch, shade }))
        return true;
  };
  if (!soften({}, "")) {
    for (const anchor of anchors)
      if (soften({ anchor }, positions[anchor] + " · ")) break;
  }
  for (let size = o.size - 0.5; size >= 4; size -= 0.5) {
    if (
      attempt("Reduce size to " + size + "%", { size }) ||
      soften({ size }, "Size " + size + "% · ")
    )
      break;
  }
  attempt("Move text below image", { mode: "below" });
  return fixes;
}
