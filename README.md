# FrameFit

[Try FrameFit](https://mriduladasari99-ui.github.io/framefit/) · [See the design changes](../../commits/main/)

Will a photo still work when a wide banner becomes a mobile card? Mark the subject, add a headline and compare three crops. Preview a fix for just the frame that needs it, then export CSS. Photos stay in your browser.

## Why “Fits” changed

In the first prototype a dark headline on a dark photograph could earn a green “Fits” because it cleared the subject. Moving the headline below the image also gave up space that could still work with a different color or position.

FrameFit now checks three things independently. Is the subject visible? Does the headline overlap it? Is there enough contrast where the letters land? The browser tests include a navy background where the first two checks pass and the third fails.

![In Mobile the headline crosses the blue boundary of the vase. Below it, two warnings identify overlap and low contrast.](guides.png)

## Try the example

1. Turn on **Guides**. The striped headline area intersects the blue subject boundary on Mobile.
2. Choose **Review fixes** under Mobile. Compare the smaller headline with **Show original**. In Chrome on macOS, reducing the type from 8.5% to 7.5% of frame width keeps both words beside the vase.
3. Choose **Apply to Mobile**. Desktop and Square keep their original settings. **Undo fix** reverses the change.
4. Choose **Export CSS**. Use the matching HTML, preserve its line breaks, and supply the image path and meaningful alt text. Choose the layout for each breakpoint on your site.

![After Apply to Mobile, both lines sit to the left of the handle. The mobile contrast estimate rises to 8.6:1 and all three frames pass.](resolved.png)

## Work with your own image

- Choose **Replace image** or drop a JPEG or PNG on the editor. The file stays in browser memory. Limits are 20 MB and 50 megapixels. Reloading clears the session.
- Drag outside the box to draw, inside to move, or from a corner to resize. Use **Protected area** for numeric percentages. Tab to the box and use arrows to move, Alt or Option plus arrows to resize, and Shift for larger increments.
- Choose **Typeface** to compare Georgia, Inter, Manrope and System Sans. Each change remeasures the headline and updates wrapping, subject clearance, contrast and suggested fixes across all three crops. Inter and Manrope include Latin font data and license notices in the CSS export. Georgia and System Sans use device fonts, so verify the result on your target devices.
- Edit or clear the headline. Try nine positions, text alignment, weight, size, width, a custom color or a gradient. Editing the headline or style resets individual fixes. **Reset** restores the vase.
- Suggestions test colors, positions, gradients and smaller type before offering a caption below the photo. **Show full image** adds margins when the subject cannot fit the crop.

## How it works

[Geometry](geometry.mjs) finds crop offsets that keep the selected area visible and clear of the measured headline block. [Contrast analysis](analysis.mjs) draws each crop and a separate mask of the letters at 480 pixels wide, then estimates the weakest sampled contrast. The target follows [WCAG AA contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) at each frame’s listed width. Regular text at 24 CSS pixels or larger and bold text at 18⅔ CSS pixels or larger use 3:1. Smaller text uses 4.5:1. Comparisons use unrounded values. The display rounds down to one decimal place.

**Low contrast in spots** means fewer than 5% of sampled points behind the letters fell below the target. At 5% or more, the label reads **Low contrast**. This cutoff is a FrameFit reporting choice. Both warnings require review. A small percentage can still obscure a letter.

Small details, font substitutions and differences in rendering can change the result. Review text at its final size. This estimate cannot certify accessibility.

[The editor](app.jsx) shares its CSS generator with the export. The standalone index.html includes the photograph, script, styles and interface font. It also opens offline.

## Development

With Node.js 22 or newer, npm and Google Chrome installed, run from the project directory.

```sh
npm ci
npm run build
npm test
```

[Geometry tests](geometry.test.mjs) include an independent enumeration of crop positions. [Browser tests](test.mjs) run offline in Chrome with Playwright and axe-core. They cover interaction, uploads, output in separate HTML documents, and responsive layouts. Screenshots are written to test-results/. Automated checks do not establish usability or screen reader compatibility.

The bundled vase image was generated for this project with OpenAI image generation. No personal artwork or user photos are included. See [third-party notices](THIRD_PARTY_NOTICES.txt) for React, React DOM, Scheduler, Inter and Manrope.
