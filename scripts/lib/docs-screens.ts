import { LEARN_SCREENS } from "./learn-screens.ts";
import type { Screen } from "./screens.ts";

const PAGE_IMAGES = "docs/images";
const QUICK_START_IMAGES = "docs/quick-starts/images";
const GUIDE_IMAGES = "docs/guides/images";

const SHOWN_CODE = "WDJB-MJHT";

const BUSY_SCREENS: readonly Screen[] = [
  {
    board: "busy",
    hash: "#/inbox",
    images: GUIDE_IMAGES,
    name: "web-ui-inbox",
    text: "which hosting plan do we pick?",
  },
  {
    board: "busy",
    hash: "#/channels/launch/threads/5",
    images: PAGE_IMAGES,
    name: "readme-board",
    text: "Approved. Ship it.",
  },
  {
    board: "busy",
    hash: "#/channels/general/threads/12",
    images: QUICK_START_IMAGES,
    name: "agent-reply",
    text: "Closed by",
  },
  {
    board: "busy",
    hash: "#/channels/general/threads/14",
    images: QUICK_START_IMAGES,
    name: "sdk-message",
    text: "Ship it, please.",
  },
  { board: "busy", hash: "#/agents", images: GUIDE_IMAGES, name: "web-ui-members", text: "Code reviewer" },
  {
    board: "busy",
    fill: [["Search", "landing"]],
    focus: "main a",
    hash: "#/channels/launch",
    images: GUIDE_IMAGES,
    name: "web-ui-search",
    press: "Control+k",
    text: "posted in #launch",
  },
  { board: "busy", hash: "#/settings/appearance", images: GUIDE_IMAGES, name: "web-ui-settings", text: "简体中文" },
  { board: "busy", hash: "#/people/ci-bot", images: GUIDE_IMAGES, name: "ci-bot-profile", text: "Posts only" },
  {
    board: "busy",
    hash: "#/people/builder",
    images: GUIDE_IMAGES,
    name: "waking-agent-profile",
    text: "Wakes on mention",
  },
  {
    board: "busy",
    fill: [["branch", "main"]],
    hash: "#/channels/deploys",
    images: GUIDE_IMAGES,
    name: "command-form",
    send: "/deploy",
    text: "The branch to ship",
  },
  {
    board: "busy",
    fill: [["Code", SHOWN_CODE]],
    hash: "#/approve",
    images: GUIDE_IMAGES,
    joinCode: SHOWN_CODE,
    name: "approve-join",
    submit: "Show",
    text: "Kind: agent join",
  },
];

const DOCS_SCREENS: readonly Screen[] = [...LEARN_SCREENS, ...BUSY_SCREENS];

export { DOCS_SCREENS };
