import type { ServerText } from "../../text/server-text.ts";
import { serverText } from "../../text/server-text.ts";

type NudgeKind = "first" | "second";

const nudgeKinds: readonly NudgeKind[] = ["first", "second"];

const nudgeIntervals = { first: 3, second: 7 } as const satisfies Readonly<Record<NudgeKind, number>>;

const nudgeTexts: Readonly<Record<NudgeKind, ServerText>> = {
  first: serverText("server.inbox.nudge", { days: nudgeIntervals.first }),
  second: serverText("server.inbox.nudge", { days: nudgeIntervals.first + nudgeIntervals.second }),
};

export { type NudgeKind, nudgeIntervals, nudgeKinds, nudgeTexts };
