import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
mkdirSync("test-results", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  chromiumSandbox: true,
});
try {
  const page = await browser.newPage({
    offline: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(3000);
  const $ = (s) => page.locator(s),
    button = (name) => page.getByRole("button", { name, exact: true }),
    click = (name) => button(name).click();
  const snap = (name) =>
    page.screenshot({
      path: "test-results/" + name + ".png",
      fullPage: true,
      animations: "disabled",
    });
  await page.goto(new URL("./index.html", import.meta.url).href);
  await $(".score").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  async function audit() {
    const v = await page.evaluate(async () =>
      (await axe.run()).violations.map((a) => [
        a.id,
        a.nodes.map((n) => n.target),
      ]),
    );
    errors.push(...v);
    console.log("axe", JSON.stringify(v));
  }
  for (const width of [1440, 1050, 820, 390, 320]) {
    await page.setViewportSize({ width, height: width > 1000 ? 940 : 810 });
    await snap(width);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.setViewportSize({ width: 1366, height: 1180 });
  console.log(await $(".score").textContent());
  await audit();
  assert.equal(await $(".score").textContent(), "2 of 3 ready");
  await $(".mobile .action").click();
  await snap("choices");
  console.log(await $("dialog select").innerText());
  await $("dialog select").selectOption({ label: "Move text below image" });
  await click("Apply to Mobile");
  assert.equal(await $(".score").textContent(), "3 of 3 ready");
  await click("Export CSS");
  await audit();
  await snap("code");
  for (const [name, w, h] of [
    ["Mobile", 400, 500],
    ["Desktop", 1280, 720],
    ["Square", 800, 800],
  ]) {
    await click(name);
    const code = await $("textarea").inputValue(),
      html = await $("pre").innerText();
    const test = await browser.newPage({
      offline: true,
      viewport: { width: w, height: h + 300 },
    });
    await test.setContent(
      "<style>body{margin:0}" +
        code +
        "</style>" +
        html.replace("photo.jpg", await $(".source img").getAttribute("src")),
    );
    const actual = await test
      .locator("img")
      .evaluate((el) => [
        el.clientWidth,
        el.clientHeight,
        getComputedStyle(el).objectPosition,
        getComputedStyle(el).objectFit,
      ]);
    const expected = await $("." + name.toLowerCase() + " img").evaluate(
      (el) => [
        getComputedStyle(el).objectPosition,
        getComputedStyle(el).objectFit,
      ],
    );
    assert.deepEqual(actual, [w, h, ...expected]);
    if (name === "Mobile")
      assert((await test.locator("figcaption").boundingBox()).y >= h);
    await test.close();
  }
  await click("Copy CSS");
  await page.waitForFunction(() =>
    document.querySelector("dialog [role=status]").textContent.includes("CSS"),
  );
  await page.keyboard.press("Escape");
  assert(
    await button("Export CSS").evaluate((e) => e === document.activeElement),
  );
  await click("Undo fix");
  await click("Guides");
  await snap("guides");
  await click("Expand Mobile");
  await snap("detail");
  await audit();
  await click("Apply to Mobile");
  await click("Guides");
  await snap("fixed");
  assert.equal(await $(".score").innerText(), "3 of 3 ready");
  await click("Reset to example");
  await $(".subject").focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await $(".subject").evaluate((el) => el.style.left), "48%");
  await $("summary").click();
  await $(".coords input").first().fill("45");
  await page.keyboard.press("Enter");
  assert.equal(await $(".subject").evaluate((el) => el.style.left), "45%");
  await audit();
  await $("summary").click();
  const a = await $(".source").boundingBox();
  async function drag(x, y, u, v) {
    const a = await $(".source").boundingBox();
    await page.mouse.move(a.x + x * a.width, a.y + y * a.height);
    await page.mouse.down();
    await page.mouse.move(a.x + u * a.width, a.y + v * a.height, { steps: 8 });
    await page.mouse.up();
  }
  await drag(0.05, 0.1, 0.95, 0.95);
  assert.equal(await $(".bad").count(), 3);
  await $(".mobile .action").click();
  await click("Apply to Mobile");
  assert.equal(
    await $(".mobile img").evaluate((e) => getComputedStyle(e).objectFit),
    "contain",
  );
  await drag(0.95, 0.95, 0.65, 0.45);
  assert((await $(".subject").boundingBox()).width < a.width * 0.7);
  await drag(0.4, 0.3, 0.5, 0.4);
  assert((await $(".subject").boundingBox()).x > a.x + a.width * 0.12);
  await click("Reset to example");
  await $("input[type=text]").fill("Earth and clay ".repeat(7));
  assert.match(await $(".desktop .feedback").innerText(), /too tall/i);
  await $("input[type=text]").fill("");
  assert.equal(await $(".score").innerText(), "3 of 3 ready");
  await click("Reset to example");
  const family = page.getByRole("combobox", { name: "Typeface" });
  const fonts = ["Georgia", "Inter", "Manrope", "System Sans"];
  assert.deepEqual(await family.locator("option").allTextContents(), fonts);
  const widths = new Set(),
    wraps = new Set();
  const metrics = (el) => [
    getComputedStyle(el).fontFamily,
    el.textContent,
    parseFloat(getComputedStyle(el).width) / el.parentElement.clientWidth,
  ];
  for (const name of fonts) {
    await family.selectOption(name);
    const lines = [];
    for (const title of [
      "Fine arts",
      "New York",
      "Cells in motion",
      "Light and shade",
      "Moon rise",
      "Ocean life",
    ]) {
      await $("input[type=text]").fill(title);
      lines.push(await $(".desktop figcaption").textContent());
    }
    wraps.add(lines.join("|"));
    await $("input[type=text]").fill("Earthly Forms");
    const expected = await $(".desktop figcaption").evaluate(metrics);
    widths.add(expected[2]);
    assert(expected[0].startsWith(name === "System Sans" ? "system-ui" : name));
    await click("Export CSS");
    const code = await $("textarea").inputValue();
    const bundled = ["Inter", "Manrope"].includes(name);
    assert.equal(code.includes("@font-face"), bundled);
    if (bundled) assert(code.includes("SIL OPEN FONT LICENSE"));
    const exported = await browser.newPage({
      offline: true,
      viewport: { width: 1280, height: 800 },
    });
    await exported.setContent(
      "<style>body{margin:0}" +
        code +
        "</style>" +
        (await $("pre").innerText()),
    );
    await exported.evaluate(() => document.fonts.ready);
    if (bundled)
      assert(
        await exported.evaluate(
          (n) =>
            Array.from(document.fonts).some(
              (f) => f.family === n && f.status === "loaded",
            ),
          name,
        ),
      );
    const actual = await exported.locator("figcaption").evaluate(metrics);
    assert.deepEqual(actual.slice(0, 2), expected.slice(0, 2));
    assert(Math.abs(actual[2] - expected[2]) < 0.002);
    await exported.close();
    await click("Close");
  }
  console.log("Typeface widths", [...widths], "wraps", [...wraps]);
  assert(widths.size >= 3);
  assert(wraps.size > 1);
  await click("Reset to example");
  assert.equal(await family.inputValue(), "Georgia");
  await $("input[type=file]").setInputFiles({
    name: "broken.png",
    mimeType: "image/png",
    buffer: Buffer.from("not png"),
  });
  await $("[role=alert]").waitFor();
  await $("input[type=file]").setInputFiles("test-results/390.png");
  await page.getByText("390.png", { exact: true }).waitFor();
  await snap("portrait");
  const jpg = await page.screenshot({ type: "jpeg" });
  await $("input[type=file]").setInputFiles({
    name: "studio.jpg",
    mimeType: "image/jpeg",
    buffer: jpg,
  });
  await page.getByText("studio.jpg", { exact: true }).waitFor();
  await $(".subject").focus();
  const old = (await $(".subject").boundingBox()).width;
  await page.keyboard.press("Alt+ArrowRight");
  assert((await $(".subject").boundingBox()).width > old);
  async function fixture(kind) {
    const data = await page.evaluate((kind) => {
      const c = document.createElement("canvas");
      c.width = c.height = 800;
      const ctx = c.getContext("2d");
      ctx.fillStyle =
        {
          light: "#fafafa",
          mid: "#8b8b8b",
          weak: "#959595",
          borderline: "#777777",
        }[kind] || "#102843";
      ctx.fillRect(0, 0, 800, 800);
      if (kind === "spot") {
        ctx.fillStyle = "white";
        ctx.fillRect(49, 0, 2, 800);
      }
      if (kind === "mixed" || kind === "band") {
        ctx.fillStyle = "#fffbe5";
        for (let x = 0; x < 800; x += 20)
          ctx.fillRect(x, kind === "band" ? 270 : 0, 10, 800);
      }
      ctx.fillStyle = "#ffde55";
      ctx.beginPath();
      ctx.arc(570, 400, 130, 0, Math.PI * 2);
      ctx.fill();
      return c.toDataURL().split(",")[1];
    }, kind);
    await $("input[type=file]").setInputFiles({
      name: kind + ".png",
      mimeType: "image/png",
      buffer: Buffer.from(data, "base64"),
    });
    await page.getByText(kind + ".png", { exact: true }).waitFor();
    await $("summary").click();
    await $(".coords input").last().fill("50");
    await page.keyboard.press("Enter");
    await $(".coords input").first().fill("52");
    await page.keyboard.press("Enter");
    await $("summary").click();
  }
  await click("Reset to example");
  await click("White text");
  await $("input[type=text]").fill("Earth");
  const setSize = async (size) =>
    page.getByRole("slider", { name: "Text size" }).evaluate((el, size) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(el, size);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, size);
  await fixture("mid");
  for (const [weight, size, target] of [
    ["Regular", 6, 3],
    ["Regular", 5.5, 4.5],
    ["Bold", 4.5, 4.5],
    ["Bold", 5, 3],
    ["Regular", 4, 4.5],
  ]) {
    await click(weight);
    await setSize(size);
    assert.equal(
      (await $(".mobile .ratio").innerText()).replaceAll("\u00a0", " "),
      "Contrast ≈ 3.4:1 · Target " + target + ":1",
    );
    assert.equal(await $(".mobile .bad").count(), target === 3 ? 0 : 1);
    assert.equal(await $(".desktop .bad").count(), 0);
    assert.equal(await $(".square .bad").count(), 0);
  }
  await click("Export CSS");
  await click("Mobile");
  assert.match(await $("dialog p").innerText(), /Target\s4\.5:1/);
  await click("Close");
  await fixture("borderline");
  assert.equal(await $(".mobile .bad").count(), 1);
  await setSize(8.5);
  await fixture("weak");
  assert.equal(
    (await $(".desktop .ratio").innerText()).replaceAll("\u00a0", " "),
    "Contrast ≈ 2.9:1 · Target 3:1",
  );
  assert.equal(
    await $(".desktop .coverage").innerText(),
    "100% of samples below target",
  );
  await fixture("spot");
  console.log("Localized check", await $(".square").innerText());
  assert.equal(
    await $(".square .feedback").innerText(),
    "Low contrast in spots",
  );
  await snap("spots");
  await $(".square .action").click();
  assert.match(await $("dialog p").innerText(), /Target\s3:1/);
  assert.equal(await $("dialog .coverage").count(), 0);
  await click("Apply to Square");
  assert.equal(await $(".square .bad").count(), 0);
  await click("Undo fix");
  assert.equal(await $(".square .bad").count(), 1);
  await $("input[type=text]").fill("");
  assert.equal(await $(".ratio").count(), 0);
  console.log("Contrast thresholds, coverage and corrections passed");
  for (const name of fonts) {
    await click("Reset to example");
    await family.selectOption(name);
    await fixture("dark");
    assert.equal(await $(".square .feedback").innerText(), "Low contrast");
    await $(".square .action").click();
    assert.equal(
      await $("dialog select option:checked").innerText(),
      "White text",
    );
    assert.equal(
      await $("dialog figcaption").evaluate(
        (el) => getComputedStyle(el).fontFamily,
      ),
      await $(".square figcaption").evaluate(
        (el) => getComputedStyle(el).fontFamily,
      ),
    );
    await audit();
    await click("Show original");
    assert(await button("Apply to Square").isDisabled());
    await click("Show suggestion");
    await click("Apply to Square");
    assert.equal(await $(".square .bad").count(), 0);
    assert.equal(await $(".desktop .bad").count(), 1);
    await click("Undo fix");
    assert.equal(await $(".square .bad").count(), 1);
    await click("Yellow text");
    assert.equal(await $(".square .bad").count(), 0);
    await fixture("light");
    assert.equal(await $(".square .bad").count(), 1);
    await click("Dark text");
    assert.equal(await $(".square .bad").count(), 0);
    await fixture("band");
    await $(".square .action").click();
    assert.match(
      await $("dialog select option:checked").innerText(),
      /top left.*white/,
    );
    await click("Apply to Square");
    assert.equal(await $(".square .bad").count(), 0);
    await fixture("mixed");
    await $(".square .action").click();
    assert.match(
      await $("dialog select option:checked").innerText(),
      /gradient/,
    );
    await click("Apply to Square");
    await click("Export CSS");
    assert.match(await $("textarea").inputValue(), /linear-gradient/);
    await click("Close");
    console.log(name, "image matrix passed");
  }
  await click("Bold");
  await click("Top left");
  await $("input[type=color]").fill("#ffddee");
  await click("Export CSS");
  assert.match(await $("textarea").inputValue(), /700 .*cqw/);
  assert.match(await $("textarea").inputValue(), /#ffddee/);
  await click("Close");
  console.log("Dark, light, banded and mixed image checks passed");
  await click("Right");
  await click("White text");
  await click("Reset to example");
  await page.setViewportSize({ width: 375, height: 1700 });
  await snap("phone");
  await audit();
  await click("How it works");
  await audit();
  await click("Close");
  await page.setViewportSize({ width: 1280, height: 800 });
  await snap("laptop");
  const touch = await browser.newPage({
    offline: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  await touch.goto(page.url());
  await touch.locator(".mobile .action").tap();
  await touch.getByRole("button", { name: "Apply to Mobile" }).tap();
  assert.equal(await touch.locator(".score").textContent(), "3 of 3 ready");
  await touch.close();
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
