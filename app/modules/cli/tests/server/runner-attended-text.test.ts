import { Array as Arr, Duration, Effect, Fiber, Path } from "effect";
import {
  commandLineServices,
  joinWaking,
  mention,
  runCookout,
  startRunner,
  testCookout,
  wakeBoard,
} from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import { StdoutTerminal } from "../../server.ts";
import { TestClock } from "effect/testing";

const ONE_LINE = 1;
const TWO_LINES = 2;
const PAUSE_MILLIS = 5;

const pause = TestClock.withLive(Effect.sleep(Duration.millis(PAUSE_MILLIS)));
const tick = Effect.andThen(TestClock.adjust("5 seconds"), pause);

function whilePassingTime<Value>(effect: Effect.Effect<Value>): Effect.Effect<Value> {
  return Effect.raceFirst(effect, Effect.forever(tick));
}

it.effect("in a terminal, the runner says as sentences that a watch replaced it and that it listens again", () =>
  Effect.gen(function* replacedSentences() {
    const path = yield* Path.Path;
    const on = yield* wakeBoard;
    const settings = { ack: true, log: path.join(on.folder, "wake.log") };
    const { env } = yield* joinWaking({ name: "brigid", on, settings });
    const runner = yield* startRunner({ COOKOUT_STATE_DIR: on.folder });
    const watching = yield* Effect.forkScoped(runCookout({ args: ["watch", "--until-mention"], env }));
    yield* runner.stdoutLines(ONE_LINE);
    yield* Effect.andThen(mention({ ada: on.ada, text: "@brigid answer this later" }), Fiber.join(watching));
    const lines = yield* whilePassingTime(runner.stdoutLines(TWO_LINES));

    expect(Arr.take(lines, TWO_LINES)).toStrictEqual([
      "Another watch for brigid replaced the runner's. It listens again once that one ends.",
      "Listening for brigid's mentions again.",
    ]);
  }).pipe(Effect.provideService(StdoutTerminal, true), Effect.provide([testCookout(), commandLineServices])),
);
