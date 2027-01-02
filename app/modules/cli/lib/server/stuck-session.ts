import type { BackgroundSessions, StoppedSession } from "./live-delivery-seam.ts";
import { Effect, Option, Schedule } from "effect";
import type { EventToLog } from "./runner-log.ts";
import type { InboxItem } from "../../../sdk/index.ts";
import type { Recovery } from "./session-recovery.ts";
import type { Registration } from "./registrations.ts";
import type { RunPlace } from "./run-place.ts";
import type { Spawner } from "./wake-waiting.ts";
import { idsOf } from "./wake-waiting.ts";
import { runBeside } from "./wake-run-beside.ts";

const CLOSED_WITHIN = "10 seconds";
const CLOSED_POLL = Schedule.spaced("1 second");

interface Stuck {
  readonly background: BackgroundSessions;
  readonly fresh: Recovery["fresh"];
  readonly items: readonly InboxItem[];
  readonly place: RunPlace;
  readonly reached: Recovery["reached"];
  readonly registration: Registration;
}

function stoppedType(stopped: boolean): "session-stop-failed" | "session-stopped" {
  if (stopped) {
    return "session-stopped";
  }
  return "session-stop-failed";
}

function stopping({ place, registration }: Pick<Stuck, "place" | "registration">) {
  return (background: BackgroundSessions): Effect.Effect<StoppedSession, never, Spawner> =>
    Effect.flatMap(runBeside({ background: Option.some(background), place, registration }), background.stop);
}

function closedInTime({ open }: BackgroundSessions): Effect.Effect<boolean, never, Spawner> {
  const closed = Effect.repeat(open, { schedule: CLOSED_POLL, until: Option.isNone });
  return Effect.map(Effect.timeoutOption(closed, CLOSED_WITHIN), Option.isSome);
}

function recoveryOf(stuck: Stuck): Effect.Effect<Recovery, never, Spawner> {
  const { background, fresh, items, place, reached, registration } = stuck;
  function record(event: EventToLog): Effect.Effect<void> {
    return place.log.record(registration.agent, { messages: idsOf(items), ...event });
  }
  const stop = stopping({ place, registration });
  function closeIdle(idle: BackgroundSessions): Effect.Effect<boolean, never, Spawner> {
    return Effect.flatMap(stop(idle), ({ stopped }) => {
      if (!stopped) {
        return Effect.succeed(false);
      }
      return closedInTime(idle);
    });
  }
  return Effect.gen(function* stopStuckSession() {
    yield* record({ type: "session-unreachable" });
    yield* reached("unreachable");
    const { session, stopped } = yield* stop(background);
    yield* record({ session, type: stoppedType(stopped) });
    const canResume = yield* closedInTime(background);
    return { canResume, closeIdle, fresh, reached, record };
  });
}

export { recoveryOf };
