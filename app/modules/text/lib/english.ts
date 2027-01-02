import { channelsText } from "./english/channels.ts";
import { inboxText } from "./english/inbox.ts";
import { keymapText } from "./english/keymap.ts";
import { loginText } from "./english/login.ts";
import { messagesText } from "./english/messages.ts";
import { pageText } from "./english/page.ts";
import { peopleText } from "./english/people.ts";
import { sdkStrings } from "./english/sdk.ts";
import { serverAccessText } from "./english/server-access.ts";
import { serverBoardText } from "./english/server-board.ts";

export const english = {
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

export type TextKey = keyof typeof english;
