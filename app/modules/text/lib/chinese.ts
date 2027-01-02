import { channelsText } from "./chinese/channels.ts";
import { inboxText } from "./chinese/inbox.ts";
import { keymapText } from "./chinese/keymap.ts";
import { loginText } from "./chinese/login.ts";
import { messagesText } from "./chinese/messages.ts";
import { pageText } from "./chinese/page.ts";
import { peopleText } from "./chinese/people.ts";
import { sdkStrings } from "./chinese/sdk.ts";
import { serverAccessText } from "./chinese/server-access.ts";
import { serverBoardText } from "./chinese/server-board.ts";

export const chinese = {
  ...channelsText,
  ...inboxText,
  ...keymapText,
  ...loginText,
  ...messagesText,
  ...pageText,
  ...peopleText,
  ...sdkStrings,
  ...serverAccessText,
  ...serverBoardText,
} as const;
