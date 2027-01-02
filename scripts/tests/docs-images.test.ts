import { expect, it } from "vitest";
import { imageFailures } from "../lib/docs-images.ts";

const PAGE = "docs/learn/channels-and-threads.md";
const SHOT = "docs/learn/images/learn-thread.png";

function existing(...paths: readonly string[]): (path: string) => boolean {
  return (path) => paths.includes(path);
}

it("passes a referenced image that exists and that a screen makes", {
  timeout: 1000,
}, () => {
  expect.hasAssertions();

  expect(
    imageFailures({
      docs: new Map([[PAGE, "![The thread panel](images/learn-thread.png)"]]),
      exists: existing(SHOT),
      images: [SHOT],
      made: [SHOT],
    }),
  ).toStrictEqual([]);
});

it("names an image a page shows that isn't there, or that no screen makes, by markdown or by an img tag", {
  timeout: 1000,
}, () => {
  expect.hasAssertions();

  expect(
    imageFailures({
      docs: new Map([
        [PAGE, '![Gone](images/gone.png)\n<img src="images/also-gone.png" alt="Also gone">'],
        ["README.md", "![Logo](https://example.com/logo.png)"],
      ]),
      exists: existing(),
      images: [],
      made: ["docs/learn/images/gone.png"],
    }),
  ).toStrictEqual([
    `${PAGE}: image images/gone.png doesn't exist; run pnpm docs:screenshots`,
    `${PAGE}: image images/also-gone.png isn't one pnpm docs:screenshots makes; add a screen for it to scripts/lib/docs-screens.ts`,
  ]);
});

it("names an image file no page shows, and one no screen makes", { timeout: 1000 }, () => {
  expect.hasAssertions();

  const stray = "docs/learn/images/stray.png";

  expect(
    imageFailures({
      docs: new Map([[PAGE, "No images here."]]),
      exists: existing(SHOT, stray),
      images: [SHOT, stray],
      made: [SHOT],
    }),
  ).toStrictEqual([
    `${SHOT}: no doc references it`,
    `${stray}: no doc references it`,
    `${stray}: no screen makes it; add a screen for it to scripts/lib/docs-screens.ts`,
  ]);
});

it("counts a reference from a doc in another folder, resolved against that doc", { timeout: 1000 }, () => {
  expect.hasAssertions();

  expect(
    imageFailures({
      docs: new Map([["docs/learn.md", "![The thread panel](learn/images/learn-thread.png)"]]),
      exists: existing(SHOT),
      images: [SHOT],
      made: [SHOT],
    }),
  ).toStrictEqual([]);
});

it("names an image a page shows that is there but that no screen makes", { timeout: 1000 }, () => {
  expect.hasAssertions();

  expect(
    imageFailures({
      docs: new Map([["README.md", "![A board](public/by-hand.png)"]]),
      exists: existing("public/by-hand.png"),
      images: [],
      made: [SHOT],
    }),
  ).toStrictEqual([
    "README.md: image public/by-hand.png isn't one pnpm docs:screenshots makes; add a screen for it to scripts/lib/docs-screens.ts",
  ]);
});
