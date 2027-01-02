import type { Screen } from "./screens.ts";

const LEARN_IMAGES = "docs/learn/images";
const THREAD_PANEL = 'aside[aria-label="Thread"]';
const LAUNCH = "#/channels/launch";
const LAUNCH_THREAD = "#/channels/launch/threads/1";
const TICKET_THREAD = "#/channels/launch/threads/5";

const LESSON_0: readonly Screen[] = [
  {
    board: "lesson-0",
    hash: TICKET_THREAD,
    images: LEARN_IMAGES,
    name: "learn-0-finished-board",
    text: "Approved. Ship it.",
  },
];

const LESSON_1: readonly Screen[] = [
  {
    board: "lesson-1",
    clip: "main",
    fill: [
      ["Your name", "ada"],
      ["Your display name (optional)", "Ada Lovelace"],
    ],
    hash: "#/setup-link/the-secret-serve-printed",
    images: LEARN_IMAGES,
    loggedOut: true,
    name: "learn-1-setup-link",
    text: "Set up your cookout",
  },
  {
    board: "lesson-1",
    clip: "main",
    fill: [["Code", "WDJB-MJHT"]],
    hash: "#/approve",
    images: LEARN_IMAGES,
    name: "learn-1-approve",
    text: "Approve a device",
  },
  {
    board: "lesson-1",
    clip: "main",
    hash: "#/people",
    images: LEARN_IMAGES,
    name: "learn-1-people",
    text: "Grace Hopper",
  },
];

const LESSON_2: readonly Screen[] = [
  {
    board: "lesson-2",
    click: "New channel",
    clip: "nav",
    hash: LAUNCH,
    images: LEARN_IMAGES,
    name: "learn-2-new-channel",
    text: "Lowercase letters",
  },
  {
    board: "lesson-2",
    hash: LAUNCH,
    images: LEARN_IMAGES,
    name: "learn-2-channel",
    text: "Who can read the landing page copy",
  },
  {
    board: "lesson-2",
    clip: 'main article:has-text("Who can read the landing page copy")',
    hash: LAUNCH,
    images: LEARN_IMAGES,
    name: "learn-2-reply",
    text: "3 replies",
  },
  {
    board: "lesson-2",
    clip: THREAD_PANEL,
    hash: LAUNCH_THREAD,
    images: LEARN_IMAGES,
    name: "learn-2-thread",
    text: "Thanks, Grace.",
  },
  {
    board: "lesson-2",
    clip: THREAD_PANEL,
    focus: `${THREAD_PANEL} textarea`,
    hash: LAUNCH_THREAD,
    images: LEARN_IMAGES,
    name: "learn-2-mention",
    press: "@",
    text: "Thanks, Grace.",
  },
  {
    board: "lesson-2",
    click: "Close thread",
    clickIn: THREAD_PANEL,
    clip: THREAD_PANEL,
    focus: `${THREAD_PANEL} textarea`,
    hash: LAUNCH_THREAD,
    images: LEARN_IMAGES,
    name: "learn-2-closed-thread",
    press: "Backspace",
    text: "Closed by",
  },
  {
    board: "lesson-2",
    clip: "main",
    hash: LAUNCH,
    images: LEARN_IMAGES,
    name: "learn-2-closed-threads",
    text: "1 closed thread",
  },
];

const LEARN_SCREENS: readonly Screen[] = [...LESSON_0, ...LESSON_1, ...LESSON_2];

export { LEARN_SCREENS };
