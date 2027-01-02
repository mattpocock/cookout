import type { Scenario, Theme, ThemePass } from "../lib/screenshots.ts";
import { besideItsPage, screenshotOptions, takeScreenshots } from "../lib/screenshots.ts";
import { expect, it } from "vitest";

const DOCS = screenshotOptions(["--docs"]);
const LEARN_SCREENS = DOCS.screens.filter((screen) => screen.images === "docs/learn/images");

it("--docs writes each docs image beside the page that shows it", { timeout: 2000 }, () => {
  expect.hasAssertions();
  expect(DOCS.screens.map((screen) => besideItsPage({ screen, theme: "light" }))).toStrictEqual([
    "docs/learn/images/learn-0-finished-board.png",
    "docs/learn/images/learn-1-setup-link.png",
    "docs/learn/images/learn-1-approve.png",
    "docs/learn/images/learn-1-people.png",
    "docs/learn/images/learn-2-new-channel.png",
    "docs/learn/images/learn-2-channel.png",
    "docs/learn/images/learn-2-reply.png",
    "docs/learn/images/learn-2-thread.png",
    "docs/learn/images/learn-2-mention.png",
    "docs/learn/images/learn-2-closed-thread.png",
    "docs/learn/images/learn-2-closed-threads.png",
    "docs/guides/images/web-ui-inbox.png",
    "docs/images/readme-board.png",
    "docs/quick-starts/images/agent-reply.png",
    "docs/quick-starts/images/sdk-message.png",
    "docs/guides/images/web-ui-members.png",
    "docs/guides/images/web-ui-search.png",
    "docs/guides/images/web-ui-settings.png",
    "docs/guides/images/ci-bot-profile.png",
    "docs/guides/images/waking-agent-profile.png",
    "docs/guides/images/command-form.png",
    "docs/guides/images/approve-join.png",
  ]);
});

it("--docs with --out writes them all into that folder", { timeout: 2000 }, () => {
  expect.hasAssertions();
  expect(DOCS).toStrictEqual({ beside: true, screens: DOCS.screens });
  expect(screenshotOptions(["--docs", "--out", "/tmp/shots"])).toStrictEqual({
    out: "/tmp/shots",
    screens: DOCS.screens,
  });
});

it("takes the README's, quick starts' and guides' images at one size: the whole window, never cropped or narrow", {
  timeout: 2000,
}, () => {
  expect.hasAssertions();

  const others = DOCS.screens.filter((screen) => !LEARN_SCREENS.includes(screen));

  expect(others.flatMap((screen) => Object.keys(screen))).not.toContain("clip");
  expect(others.flatMap((screen) => Object.keys(screen))).not.toContain("narrow");
});

it("takes each lesson's Learn screens in light only, on a fresh board seeded for that lesson, in their order", {
  timeout: 2000,
}, async () => {
  expect.hasAssertions();

  const log: string[] = [];
  async function freshBoard(theme: Theme, scenario: Scenario): Promise<ThemePass> {
    await Promise.resolve();
    log.push(`seed ${scenario} ${theme}`);
    return {
      moveClock: async (): Promise<void> => {
        await Promise.resolve();
      },
      shoot: async (shot): Promise<void> => {
        await Promise.resolve();
        log.push(`${shot.screen.name}-${shot.theme}`);
      },
      stop: async (): Promise<void> => {
        await Promise.resolve();
        log.push(`stop ${scenario} ${theme}`);
      },
    };
  }
  await takeScreenshots({ freshBoard, screens: LEARN_SCREENS });

  expect(log).toStrictEqual([
    "seed lesson-0 light",
    "learn-0-finished-board-light",
    "stop lesson-0 light",
    "seed lesson-1 light",
    "learn-1-setup-link-light",
    "learn-1-approve-light",
    "learn-1-people-light",
    "stop lesson-1 light",
    "seed lesson-2 light",
    "learn-2-new-channel-light",
    "learn-2-channel-light",
    "learn-2-reply-light",
    "learn-2-thread-light",
    "learn-2-mention-light",
    "learn-2-closed-thread-light",
    "learn-2-closed-threads-light",
    "stop lesson-2 light",
  ]);
});
