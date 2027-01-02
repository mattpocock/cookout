import { backgroundAgent, commandLineServices, mention, testCookout } from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { StdoutTerminal } from "../../server.ts";

const ONE = 1;

it.effect("in a terminal, the runner says why a wake run failed as a sentence", () =>
  Effect.gen(function* failedSentence() {
    const live = yield* backgroundAgent({});
    yield* live.claude.mark("untrusted");
    const id = yield* mention({ ada: live.on.ada, text: "@brigid hello" });
    const [failed] = yield* live.runner.stdoutLines(ONE);

    expect(failed).toContain(
      `brigid's wake run (messages ${String(id)}) ended with exit code 1: Claude Code doesn't trust`,
    );
  }).pipe(Effect.provideService(StdoutTerminal, true), Effect.provide([testCookout(), commandLineServices])),
);
