import React, { useRef, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { clamp, percent, frames, solve } from "./geometry.mjs";
const sample = { src: window.photo, w: 1536, h: 1024, name: "Vermilion.png" };
const initial = { x: 0.49, y: 0.18, w: 0.38, h: 0.68 };
const icons = {
  upload: "M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6",
  reset: "M4 9a8.5 8.5 0 1 1 0 7M4 3v6h6",
  code: "M7 7 2 12l5 5M17 7l5 5-5 5M14 4l-4 16",
  desktop: "M2 4h20v13H2zM8 21h8M12 17v4",
  square: "M4 4h16v16H4z",
  mobile: "M6 2h12v20H6zM11 18h2",
  expand: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  check: "m4 12 5 5L20 6",
  warn: "M12 8v5m0 3v.2M12 3 2 21h20Z",
  close: "M5 5l14 14M5 19 19 5",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17v.2",
  copy: "M8 8h13v13H8zM4 16H3V3h13v1",
  box: "M3 3h4m10 0h4M3 3v4m18-4v4M3 17v4h4m10 0h4v-4M8 8h8v8H8z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  down: "m6 9 6 6 6-6",
  image: "M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1",
};
function I({ n }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[n]} />
    </svg>
  );
}
function Editor({ image, box, setBox }) {
  const drag = useRef(null);
  const unit = (e) => {
    let r = e.currentTarget.getBoundingClientRect();
    return [
      clamp((e.clientX - r.left) / r.width, 0, 1),
      clamp((e.clientY - r.top) / r.height, 0, 1),
    ];
  };
  function start(e) {
    if (e.button !== 0 || drag.current) return;
    const [x, y] = unit(e);
    drag.current = {
      x,
      y,
      b: box,
      kind: e.target.dataset.handle || "new",
      id: e.pointerId,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const [x, y] = unit(e),
      { b, kind: k } = d;
    if (k === "move")
      return setBox({
        ...b,
        x: clamp(b.x + x - d.x, 0, 1 - b.w),
        y: clamp(b.y + y - d.y, 0, 1 - b.h),
      });
    let l = b.x,
      r = l + b.w,
      t = b.y,
      u = t + b.h;
    if (k === "new") {
      if (Math.abs(x - d.x) < 0.02 || Math.abs(y - d.y) < 0.02) return;
      l = Math.min(x, d.x);
      r = Math.max(x, d.x);
      t = Math.min(y, d.y);
      u = Math.max(y, d.y);
    } else {
      if (k.includes("w")) l = Math.min(x, r - 0.02);
      if (k.includes("e")) r = Math.max(x, l + 0.02);
      if (k.includes("n")) t = Math.min(y, u - 0.02);
      if (k.includes("s")) u = Math.max(y, t + 0.02);
    }
    setBox({ x: l, y: t, w: r - l, h: u - t });
  }
  function keys(e) {
    const delta = e.shiftKey ? 0.05 : 0.01,
      dx = ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0) * delta,
      dy = ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0) * delta;
    if (!dx && !dy) return;
    e.preventDefault();
    if (e.altKey)
      return setBox({
        ...box,
        w: clamp(box.w + dx, 0.02, 1 - box.x),
        h: clamp(box.h + dy, 0.02, 1 - box.y),
      });
    setBox({
      ...box,
      x: clamp(box.x + dx, 0, 1 - box.w),
      y: clamp(box.y + dy, 0, 1 - box.h),
    });
  }
  return (
    <>
      <div className="artboard">
        <div
          className="source"
          style={{
            aspectRatio: image.w + "/" + image.h,
            width:
              image.w / image.h >= 1.4
                ? "100%"
                : "min(100%, " + (image.w / image.h) * 55 + "vh)",
          }}
          onPointerDown={start}
          onPointerMove={move}
          onLostPointerCapture={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <img
            draggable="false"
            src={image.src}
            alt={
              image === sample
                ? "Red ceramic vase with loop handles on a stone plinth"
                : image.name
            }
          />
          <div
            className="subject"
            data-handle="move"
            role="group"
            tabIndex={0}
            aria-label="Protected area. Use arrow keys to move and Alt plus arrows to resize, or edit the dimensions below."
            onKeyDown={keys}
            style={{
              left: percent(box.x),
              top: percent(box.y),
              width: percent(box.w),
              height: percent(box.h),
            }}
          >
            {["nw", "ne", "sw", "se"].map((k) => (
              <i key={k} data-handle={k} className={k} />
            ))}
          </div>
        </div>
      </div>
      <span className="sr" role="status">
        {Object.entries(box)
          .map(
            ([k, v], i) =>
              ["Left", "Top", "Width", "Height"][i] +
              " " +
              Math.round(v * 100) +
              "%",
          )
          .join(", ")}
      </span>
      <details>
        <summary>
          <I n="box" />
          Protected area <span>Drag to move or resize</span>
          <I n="down" />
        </summary>
        <div className="coords">
          {Object.entries({ x: "Left", y: "Top", w: "Width", h: "Height" }).map(
            ([k, label]) => {
              const limit = 1 - box[{ x: "w", y: "h", w: "x", h: "y" }[k]],
                min = "wh".includes(k) ? 0.02 : 0;
              return (
                <label key={k}>
                  {label} %
                  <input
                    key={box[k]}
                    type="number"
                    step="any"
                    min={min * 100}
                    max={+(limit * 100).toFixed(4)}
                    defaultValue={+(box[k] * 100).toFixed(2)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.target.blur();
                    }}
                    onBlur={(e) => {
                      const value =
                        e.target.value === ""
                          ? box[k]
                          : clamp(+e.target.value / 100, min, limit);
                      e.target.value = +(value * 100).toFixed(2);
                      setBox({ ...box, [k]: value });
                    }}
                  />
                </label>
              );
            },
          )}
        </div>
      </details>
    </>
  );
}
// The same rules are used in the preview and in exported CSS.
function css(r) {
  const { id, w, h, fit, pos, below, placement, zone, color } = r;
  const sel = ".hero-" + id;
  return `${sel} {
  position: relative;
  overflow: hidden;
  container-type: inline-size;
  margin: 0;
  background: #f2efe9;
}
${sel} > img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: ${w} / ${h};
  object-fit: ${fit};
  object-position: ${pos};
}
${sel} > figcaption {
  box-sizing: border-box;
  font: 400 ${below ? 6 : Math.min(8.6, zone * 21)}cqw/1 Georgia, serif;
  letter-spacing: -0.045em;
  overflow-wrap: anywhere;
  white-space: pre-line;
  color: ${below ? "#202020" : color};
  ${
    below
      ? "padding: 4cqw 6cqw;"
      : `position: absolute;
  ${placement}: 0;
  top: 50%;
  transform: translateY(-50%);
  width: ${percent(zone)};
  padding: 0 3cqw 0 5cqw;`
  }
}`;
}
function Guides({ r, image }) {
  const scale = Math[r.fit === "contain" ? "min" : "max"](
    r.w / image.w,
    r.h / image.h,
  );
  const W = image.w * scale,
    H = image.h * scale;
  const [x, y] = r.pos.split(" ").map((t) => parseFloat(t) / 100);
  return (
    <div
      className="guides"
      aria-hidden="true"
      style={{ aspectRatio: r.w + "/" + r.h }}
    >
      {!r.below && (
        <div
          className={"zone " + r.placement}
          style={{ width: percent(r.zone) }}
        />
      )}
      <div
        className="bound"
        style={{
          left: percent((r.box.x * W - (W - r.w) * x) / r.w),
          top: percent((r.box.y * H - (H - r.h) * y) / r.h),
          width: percent((r.box.w * W) / r.w),
          height: percent((r.box.h * H) / r.h),
        }}
      />
    </div>
  );
}
function Hero({ r, image, title, report }) {
  const ref = useRef(null);
  React.useLayoutEffect(() => {
    if (!report) return;
    const el = ref.current,
      txt = el.querySelector("figcaption");
    const measure = () =>
      report(!r.below && !!txt && txt.offsetHeight > el.clientHeight - 2);
    measure();
    const ob = new ResizeObserver(measure);
    ob.observe(el);
    if (txt) ob.observe(txt);
    return () => ob.disconnect();
  }, [title, r.zone, r.placement, image]);
  return (
    <figure className={"hero-" + r.id} ref={ref}>
      <img src={image.src} alt="" />
      {title && <figcaption>{title}</figcaption>}
      {r.guides && <Guides {...{ r, image }} />}
    </figure>
  );
}
function Modal({ close, children, label }) {
  const ref = useRef();
  React.useLayoutEffect(() => {
    let el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="row">
          <h2>{label}</h2>
          <button aria-label="Close" onClick={close}>
            <I n="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function Code({ results, title }) {
  const [index, select] = useState(
      Math.max(
        0,
        results.findIndex((f) => f.chosen),
      ),
    ),
    [msg, set] = useState("");
  const r = results[index],
    area = useRef();
  const html =
    '<figure class="hero-' +
    r.id +
    '">\n  <img src="photo.jpg" alt="Describe your image">' +
    (title ? "\n  <figcaption>" + escape(title) + "</figcaption>" : "") +
    "\n</figure>";
  async function copy() {
    try {
      await navigator.clipboard.writeText(css(r));
      set("CSS copied");
    } catch {
      area.current.focus();
      area.current.select();
      set("CSS selected. Use your device’s Copy command.");
    }
  }
  return (
    <>
      <div className="segments">
        {results.map((f, i) => (
          <button
            key={f.id}
            aria-pressed={i === index}
            onClick={() => {
              select(i);
              set("");
            }}
          >
            {f.name}
          </button>
        ))}
      </div>
      <p>
        {r.w} × {r.h} reference · {r.issue || "Fits"}. Replace photo.jpg with
        your image and add alt text.
      </p>
      <pre>{html}</pre>
      <textarea aria-label="CSS" readOnly ref={area} value={css(r)} />
      <div className="row">
        <span role="status">{msg}</span>
        <button className="primary" onClick={copy}>
          <I n="copy" />
          Copy CSS
        </button>
      </div>
    </>
  );
}
function App() {
  const [image, setImage] = useState(sample),
    [box, setBox] = useState(initial),
    [headline, setTitle] = useState("Earthly Forms"),
    [side, align] = useState("left"),
    [width, size] = useState(40),
    [color, ink] = useState("#2c1b14"),
    [fixes, fix] = useState({}),
    [overflow, flag] = useState({}),
    [modal, open] = useState(null),
    [error, warn] = useState(""),
    [busy, load] = useState(false),
    [over, hover] = useState(false);
  const [guides, guide] = useState(false);
  const input = useRef(),
    serial = useRef(0);
  const title = headline.trim(),
    zone = title ? width / 100 : 0;
  function reset() {
    serial.current++;
    load(false);
    guide(false);
    setImage(sample);
    setBox(initial);
    setTitle("Earthly Forms");
    align("left");
    size(40);
    ink("#2c1b14");
    fix({});
    warn("");
  }
  async function read(file) {
    if (!file) return;
    const id = ++serial.current;
    load(true);
    warn("");
    let src;
    try {
      if (
        !["image/png", "image/jpeg"].includes(file.type) ||
        file.size > 20 * 1024 * 1024
      )
        throw Error();
      const sig = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      if (!(
        [137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => sig[i] === b) ||
        [255, 216, 255].every((b, i) => sig[i] === b)
      ))
        throw Error();
      src = URL.createObjectURL(file);
      const im = new Image();
      im.src = src;
      await im.decode();
      if (id !== serial.current) return;
      const w = im.naturalWidth,
        h = im.naturalHeight;
      if (!w || !h || w * h > 50000000) throw Error();
      setImage({ src, w, h, name: file.name });
      src = null;
      setBox({ x: 0.3, y: 0.2, w: 0.4, h: 0.6 });
      fix({});
    } catch {
      if (id === serial.current)
        warn(
          "Couldn’t open this file. Choose a JPEG or PNG up to 20 MB and 50 megapixels.",
        );
    } finally {
      if (src) URL.revokeObjectURL(src);
      if (id === serial.current) load(false);
    }
  }
  useEffect(
    () => () => {
      if (image !== sample) URL.revokeObjectURL(image.src);
    },
    [image],
  );
  const results = frames.map((f) => {
    const chosen = fixes[f.id],
      r = solve(image, box, f, zone, chosen || side);
    const issue =
      r.problem === "crop"
        ? "Subject cropped"
        : overflow[f.id] && !r.below
          ? "Text too tall"
          : r.problem
            ? "Text conflict"
            : "";
    return { ...f, ...r, issue, chosen, zone, color, box, guides };
  });
  const count = results.filter((f) => !f.issue).length;
  function action(r) {
    let method = r.problem === "crop" ? "contain" : "below";
    return r.issue || r.chosen ? (
      <button
        className="action"
        aria-description={r.name}
        onClick={() => fix({ ...fixes, [r.id]: r.issue ? method : null })}
      >
        {r.issue
          ? method === "contain"
            ? "Show full image"
            : "Move text below"
          : "Restore crop"}{" "}
        <I n={r.issue ? "arrow" : "reset"} />
      </button>
    ) : null;
  }
  const selected = results.find((r) => r.id === modal);
  const opposite = side === "left" ? "right" : "left";
  const switchWorks =
    selected && !solve(image, box, selected, zone, opposite).problem;

  return (
    <>
      <style>{results.map(css).join("\n")}</style>
      <header>
        <div className="wrap row">
          <div className="word">
            <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true">
              <path
                d="M3 14V3h11m8 0h11v11M3 22v11h11m8 0h11V22"
                stroke="currentColor"
                fill="none"
                strokeWidth="4"
              />
              <rect
                x="11"
                y="11"
                width="14"
                height="14"
                rx="2"
                fill="currentColor"
              />
            </svg>
            FrameFit
          </div>
          <nav>
            <button onClick={() => open("help")} aria-label="How it works">
              <I n="help" />
              <span>How it works</span>
            </button>
            <button
              aria-label="Reset to example"
              title="Reset to example"
              onClick={reset}
            >
              <I n="reset" />
              <span>Reset</span>
            </button>
            <button className="primary" onClick={() => open("code")}>
              <I n="code" />
              Export CSS
            </button>
          </nav>
        </div>
      </header>
      <main className="wrap">
        <section
          className="editor"
          aria-label="Image editor"
          onDragOver={(e) => {
            e.preventDefault();
            hover(true);
          }}
          onDragLeave={(e) => {
            if (
              !(e.relatedTarget instanceof Node) ||
              !e.currentTarget.contains(e.relatedTarget)
            )
              hover(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            hover(false);
            read(e.dataTransfer.files[0]);
          }}
        >
          <div className="row top">
            <h1>Source image</h1>
            <button className="outline" onClick={() => input.current.click()}>
              <I n="upload" />
              {busy ? "Opening…" : "Replace image"}
            </button>
          </div>
          <input
            type="file"
            aria-label="Choose a JPEG or PNG"
            hidden
            accept="image/jpeg,image/png"
            ref={input}
            onChange={(e) => {
              read(e.target.files[0]);
              e.target.value = "";
            }}
          />
          {error && <p role="alert">{error}</p>}
          {over && <div className="drop">Drop your photo here</div>}
          <Editor {...{ image, box, setBox }} />
          <div className="file">
            <I n="image" />
            <span>{image.name}</span>
            {image.w} × {image.h} px
          </div>
          <div className="controls">
            <label className="title">
              Headline
              <input
                type="text"
                maxLength="110"
                placeholder="Add a headline"
                value={headline}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <div className="swatches" role="group" aria-label="Text color">
              {["#2c1b14", "#ffffff"].map((c, i) => (
                <button
                  key={c}
                  aria-label={i ? "White text" : "Dark text"}
                  aria-pressed={c === color}
                  style={{ background: c }}
                  onClick={() => ink(c)}
                />
              ))}
            </div>
            <div className="options">
              <div
                className="segments"
                role="group"
                aria-label="Headline placement"
              >
                {["left", "right"].map((k) => (
                  <button
                    key={k}
                    aria-pressed={side === k}
                    onClick={() => {
                      if (side !== k) {
                        align(k);
                        fix({});
                      }
                    }}
                  >
                    {k === "left" ? "Left" : "Right"}
                  </button>
                ))}
              </div>
              <label className="range">
                Text space
                <input
                  aria-label="Text space"
                  aria-valuetext={width + " percent"}
                  type="range"
                  min="25"
                  max="55"
                  value={width}
                  onChange={(e) => size(+e.target.value)}
                />
                <output>{width}%</output>
              </label>
            </div>
          </div>
        </section>
        <section className="previews" aria-label="Responsive previews">
          <div className="row top">
            <h2>Live previews</h2>
            <button
              className="toggle"
              aria-pressed={guides}
              onClick={() => guide(!guides)}
            >
              <I n="box" />
              Guides
            </button>
            <span className="score" role="status">
              {count} of 3 fit
            </span>
          </div>
          <div className="grid">
            {results.map((r) => (
              <article key={r.id} className={r.id}>
                <div className="row label">
                  <h3>
                    <I n={r.id} />
                    {r.name}
                  </h3>
                  <span>
                    {r.w} × {r.h}
                  </span>
                  <button
                    aria-label={"Expand " + r.name}
                    onClick={() => open(r.id)}
                  >
                    <I n="expand" />
                  </button>
                </div>
                <div className="preview">
                  <Hero
                    {...{ r, image, title }}
                    report={(value) =>
                      flag((prev) =>
                        prev[r.id] === value
                          ? prev
                          : { ...prev, [r.id]: value },
                      )
                    }
                  />
                </div>
                <div className={"feedback " + (r.issue ? "bad" : "")}>
                  <I n={r.issue ? "warn" : "check"} />
                  {r.issue || "Fits"}
                </div>
                {action(r)}
              </article>
            ))}
          </div>
          <p className="note">
            {guides
              ? "Blue outlines the protected area. Stripes mark the space reserved for text."
              : "Fit checks the area you marked against the crop and reserved text space."}
          </p>
        </section>
      </main>
      {modal && (
        <Modal
          label={
            selected
              ? selected.name + " preview"
              : modal === "help"
                ? "How it works"
                : "Export CSS"
          }
          close={() => open(null)}
        >
          {selected ? (
            <>
              <div className="large">
                <Hero r={{ ...selected, guides: true }} {...{ image, title }} />
              </div>
              <p>
                {selected.w} × {selected.h} px ·{" "}
                {selected.problem === "crop"
                  ? "The protected area is too large for this crop. Show the full image with margins."
                  : selected.issue === "Text too tall"
                    ? "Shorten the headline or move it below the image."
                    : selected.problem
                      ? "The protected area needs " +
                        selected.short +
                        " px more clearance at this size. " +
                        (switchWorks
                          ? "Try the other side or move the headline below."
                          : "Neither side fits. Move the headline below or reduce the text space.")
                      : "The protected area fits."}
              </p>
              {action(selected)}
            </>
          ) : modal === "code" ? (
            <Code {...{ image, title, results }} />
          ) : (
            <div className="help">
              <h3>1. Mark what matters</h3>
              <p>
                Drop a JPEG or PNG onto the editor or choose Replace image. Drag
                outside the box to draw a new one. Use arrows to move, Alt or
                Option with arrows to resize, or open Protected area to enter
                percentages.
              </p>
              <h3>2. Check the composition</h3>
              <p>
                Reserve a strip for your headline. FrameFit shifts each crop to
                keep your subject clear of the entire strip. Turn on Guides to
                see the boundaries. A warning means the layout needs attention.
                Expand a preview for details.
              </p>
              <h3>3. Adjust and export</h3>
              <p>
                Move text below a tight crop or show the full image with
                margins. Left and Right reset these overrides. Export CSS for
                each frame. Check text contrast yourself.
              </p>
              <p>
                Your image stays in this browser. Reset returns to the vase.
              </p>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
