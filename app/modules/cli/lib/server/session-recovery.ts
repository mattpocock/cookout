import type { Adopted, FreshSession } from "./fresh-session.ts";
import type { BackgroundSessions, LiveDeliveryNeeds } from "./live-delivery-seam.ts";
import { Effect, Option, Result } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import type { EventToLog } from "./runner-log.ts";
import type { RecoveryStep } from "../../../presence/index.ts";

type Needs = ChildProcessSpawner.ChildProcessSpawner | LiveDeliveryNeeds;

interface Recovery {
  readonly canResume: boolean;
  readonly closeIdle: (background: BackgroundSessions) => Effect.Effect<boolean, never, Needs>;
  readonly fresh: Effect.Effect<Option.Option<FreshSession>, never, LiveDeliveryNeeds>;
  readonly reached: (step: RecoveryStep) => Effect.Effect<void>;
  readonly record: (event: EventToLog) => Effect.Effect<void>;
}

interface Failed {
  readonly message: string;
}

interface Recovering<Up> {
  readonly isUp: (up: Up) => boolean;
  readonly outputOf: (up: Up) => string;
  readonly prompt: (adopted: Adopted) => Effect.Effect<Up, Failed, Needs>;
  readonly recovery: Recovery;
  readonly resumed: Effect.Effect<Up, Failed, Needs>;
  readonly startIdle: (fresh: FreshSession) => Effect.Effect<Up, Failed, Needs>;
}

const NO_FRESH_SESSION: Failed = {
  message: "The runner couldn't resume my session, and my wake command has no --resume to start a new one from.",
};

const STILL_IDLE: Failed = {
  message:
    "The runner started a new session and joined it as me, but couldn't stop it to give it the mentions waiting for " +
    "me. `claude agents` lists it.",
};

function notRecovered({ reached, record }: Recovery): Effect.Effect<void> {
  return Effect.andThen(record({ type: "not-recovered" }), reached("not recovered"));
}

function joinedThenPrompted<Up>({ outputOf, prompt, recovery }: Recovering<Up>, fresh: FreshSession) {
  const { closeIdle, record } = recovery;
  return (idle: Up): Effect.Effect<Up, Failed, Needs> =>
    Effect.gen(function* promptOnceJoined() {
      const adopted = yield* fresh.adopt(outputOf(idle));
      yield* record({ session: String(adopted.registration.sessionId), type: "session-started-fresh" });
      yield* Effect.filterOrFail(closeIdle(adopted.background), Boolean, () => STILL_IDLE);
      return yield* prompt(adopted);
    });
}

function newSession<Up>(asked: Recovering<Up>): Effect.Effect<Up, Failed, Needs> {
  const { isUp, recovery, startIdle } = asked;
  return Effect.gen(function* startIdleThenPrompt() {
    const fresh = yield* Effect.flatMap(recovery.fresh, (made) =>
      Effect.mapError(Effect.fromOption(made), () => NO_FRESH_SESSION),
    );
    const idle = yield* startIdle(fresh);
    if (!isUp(idle)) {
      return idle;
    }
    return yield* joinedThenPrompted(asked, fresh)(idle);
  });
}

function startedFresh<Up>(asked: Recovering<Up>): Effect.Effect<Up, Failed, Needs> {
  const { isUp, recovery } = asked;
  const { reached, record } = recovery;
  return Effect.gen(function* recoverByNewSession() {
    const up = yield* newSession(asked);
    if (!isUp(up)) {
      yield* notRecovered(recovery);
      return up;
    }
    yield* record({ reason: "started fresh", type: "recovered" });
    yield* reached("started fresh");
    return up;
  }).pipe(Effect.tapError(() => notRecovered(recovery)));
}

function whyNotResumed(canResume: boolean): Pick<EventToLog, "reason"> {
  if (canResume) {
    return {};
  }
  return { reason: "still-open" };
}

function recovering<Up>(asked: Recovering<Up>): Effect.Effect<Up, Failed, Needs> {
  const { isUp, recovery, resumed } = asked;
  const { canResume, reached, record } = recovery;
  return Effect.gen(function* resumeOrStartFresh() {
    const tried = yield* Effect.result(Effect.when(resumed, Effect.succeed(canResume)));
    const up = Option.filter(Option.flatten(Result.getSuccess(tried)), isUp);
    if (Option.isSome(up)) {
      yield* record({ reason: "resumed", type: "recovered" });
      yield* reached("resumed");
      return up.value;
    }
    yield* record({ ...whyNotResumed(canResume), type: "resume-failed" });
    return yield* startedFresh(asked);
  });
}

export { type Recovery, recovering };
