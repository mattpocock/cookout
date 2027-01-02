import { boardStoreOwner } from "./rules/board-store-owner.js";
import { cliJsonOwner } from "./rules/cli-json-owner.js";
import { cliOutputOwner } from "./rules/cli-output-owner.js";
import { cliTimeOwner } from "./rules/cli-time-owner.js";
import { keymapOwner } from "./rules/keymap-owner.js";
import { noBareErrorText } from "./rules/no-bare-error-text.js";
import { noBareServerText } from "./rules/no-bare-server-text.js";
import { noBareText } from "./rules/no-bare-text.js";
import { pageFocusOwner } from "./rules/page-focus-owner.js";
import { pageTitleOwner } from "./rules/page-title-owner.js";

const webRules = {
  meta: { name: "web-rules" },
  rules: {
    "board-store-owner": boardStoreOwner,
    "cli-json-owner": cliJsonOwner,
    "cli-output-owner": cliOutputOwner,
    "cli-time-owner": cliTimeOwner,
    "keymap-owner": keymapOwner,
    "no-bare-error-text": noBareErrorText,
    "no-bare-server-text": noBareServerText,
    "no-bare-text": noBareText,
    "page-focus-owner": pageFocusOwner,
    "page-title-owner": pageTitleOwner,
  },
};

export { webRules as default };
