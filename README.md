# FrameFit

Can the subject and the headline both fit? Mark the part of a photograph that matters, then compare desktop, square and mobile layouts.

![The blue subject boundary clears the striped text zone on desktop and square. In Mobile, the stripes overlap the left handle of the vase.](guides.png)

## Try the example

Open **index.html** directly in a modern browser. No server or account is required.

1. Turn on **Guides**. The stripes show the space reserved for text. The blue box should stay visible and clear of those stripes.
2. Expand **Mobile**. At 400 × 500 the protected area needs 285 pixels across. The headline leaves only 240. Shifting the photo alone cannot recover the missing 45 pixels.
3. Choose **Move text below**. The other two layouts keep their headline over the image. **Restore crop** reverses the change.
4. Select **Export CSS**, choose a frame, and copy the CSS. Use the matching HTML with your image path and meaningful alt text. The export targets one frame at a time. Your site decides which layout to use at each breakpoint.

![After Move text below, the mobile headline sits under the image. All three frames now preserve the subject.](resolved.png)

## Work with your own image

- Choose **Replace image** or drop a JPEG or PNG on the editor. The file stays in browser memory. Limits are 20 MB and 50 megapixels. Reloading clears the session.
- Drag outside the box to draw, inside to move, or from a corner to resize. Use **Protected area** for numeric percentages. Tab to the box and use arrows to move, Alt or Option plus arrows to resize, and Shift for larger increments.
- Edit the headline or clear it to check cropping alone. Change the side or text width to explore alternatives. Switching sides clears per-frame overrides. **Show full image** uses margins when the subject itself is too large. **Reset** restores the example.
- The fit indicator checks the marked rectangle against a full-height text strip and the crop. It also checks the rendered headline height. It does not assess visual quality, detect subjects or guarantee contrast. Check line breaks and contrast in the destination layout.

## Calculation

[geometry.mjs](geometry.mjs) scales the source using cover. For each axis it intersects the crop offsets allowed by the image with those keeping the marked interval inside the available frame. It centers the subject within those bounds where possible. An empty intersection triggers a second check without the text strip. This separates a text conflict from a crop that cannot contain the subject.

[app.jsx](app.jsx) uses the same CSS generator to render each preview and to produce the exported code. It uses CSS container units for proportional typography. The offline build embeds the photograph, styles, script and font.

## Development

With Node.js 22 or newer, npm and Google Chrome installed, run from the project directory.

```sh
npm ci
npm run build
npm test
```

[Geometry tests](geometry.test.mjs) include an independent enumeration of crop positions. [Browser tests](test.mjs) run offline in Chrome with Playwright and axe-core. They cover interaction, uploads, output in separate HTML documents, and responsive layouts. Screenshots are written to test-results/. Automated checks do not establish usability or screen reader compatibility.

The bundled vase image was generated for this project with OpenAI image generation. No personal artwork or user photos are included. See [third-party notices](THIRD_PARTY_NOTICES.txt) for React, React DOM, Scheduler and Manrope.
