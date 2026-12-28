import assert from "node:assert/strict";
import { solve, frames } from "./geometry.mjs";
const img = { w: 1600, h: 1000 },
  box = { x: 700 / 1600, y: 0.2, w: 600 / 1600, h: 0.6 },
  phone = frames[2];
assert.equal(solve(img, box, phone).short, 60);
assert.equal(solve(img, box, phone, "0.4", "below").problem, null);
assert.equal(solve(img, { ...box, w: 0.3 }, phone).problem, null);
assert.equal(solve(img, { ...box, w: 0.5, x: 0 }, phone).problem, "overlap");
assert.equal(solve({ w: 500, h: 1200 }, box, phone).problem, "crop");
assert.equal(
  solve(img, { x: 0, y: 0, w: 1, h: 1 }, phone, 0.4, "contain").problem,
  null,
);
let count = 0;
for (const image of [img, { w: 600, h: 1400 }, { w: 800, h: 800 }])
  for (const frame of frames)
    for (const placement of ["left", "right", "below"])
      for (const x of [0, 0.1, 0.4, 0.7])
        for (const y of [0, 0.2, 0.6])
          for (const w of [0.1, 0.3])
            for (const h of [0.1, 0.4]) {
              const r = solve(image, { x, y, w, h }, frame, 0.4, placement);
              const [px, py] = r.pos.split(" ").map((v) => parseFloat(v) / 100);
              const s = Math.max(frame.w / image.w, frame.h / image.h),
                W = image.w * s,
                H = image.h * s;
              const left = placement === "left" ? frame.w * 0.4 : 0,
                right = placement === "right" ? frame.w * 0.6 : frame.w;
              const X = x * W - (W - frame.w) * px,
                Y = y * H - (H - frame.h) * py;
              const fits =
                X >= left - 0.001 &&
                X + w * W <= right + 0.001 &&
                Y >= -0.001 &&
                Y + h * H <= frame.h + 0.001;
              assert.equal(fits, !r.problem);
              count++;
            }
console.log(count, "geometry cases passed");
// Independent oracle: all possible integer top-left positions for these scaled
// images. Chosen dimensions give exact integer bounds in each test.
let oracle = 0;
for (const [w, h] of [
  [200, 100],
  [100, 200],
  [100, 100],
])
  for (const side of ["left", "right", "below"])
    for (let x = 0; x <= 8; x++)
      for (let y = 0; y <= 8; y++)
        for (const size of [2, 5, 8]) {
          if (x + size > 10 || y + size > 10) continue;
          const area = { x: x / 10, y: y / 10, w: size / 10, h: size / 10 };
          const result = solve({ w, h }, area, { w: 100, h: 100 }, 0.4, side);
          const fits = (start, extent, dim, a, b) =>
            Array.from({ length: dim - 99 }, (_, i) => i).some(
              (i) =>
                (start * dim) / 10 - i >= a &&
                ((start + extent) * dim) / 10 - i <= b,
            );
          const possible =
            fits(
              x,
              size,
              w,
              side === "left" ? 40 : 0,
              side === "right" ? 60 : 100,
            ) && fits(y, size, h, 0, 100);
          assert.equal(!result.problem, possible);
          oracle++;
        }
console.log(oracle, "exhaustive crop comparisons passed");
