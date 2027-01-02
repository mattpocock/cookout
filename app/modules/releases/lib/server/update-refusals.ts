import { boardInstalled, releaseTrack } from "../../../config/server.ts";
import type { BoardUpdateResponse } from "../../../inbox/client.ts";
import { Effect } from "effect";
import type { Refusal } from "../../../http/index.ts";
import { ReleaseRegistry } from "./registry.ts";
import { RunningVersion } from "../../../http/server.ts";
import type { ServerText } from "../../../text/server-text.ts";
import { isNewerVersion } from "../../index.ts";
import { serverText } from "../../../http/index.ts";

const CONFLICT = 409;
const UNAVAILABLE = 503;

function refusedStart(messageText: ServerText): Refusal {
  return { code: "update_not_started", messageText, status: UNAVAILABLE };
}

function notStarted(reason: string): Refusal {
  return refusedStart(serverText("server.releases.notStarted", { reason }));
}

const installedOrRefuse: Effect.Effect<void, Refusal> = Effect.flatMap(Effect.orDie(boardInstalled), (installed) => {
  if (installed) {
    return Effect.void;
  }
  return Effect.fail<Refusal>({
    code: "board_not_installed",
    messageText: serverText("server.releases.notInstalled"),
    status: CONFLICT,
  });
});

const newerOrRefuse: Effect.Effect<BoardUpdateResponse, Refusal, ReleaseRegistry> = Effect.gen(
  function* readNewerVersion() {
    const registry = yield* ReleaseRegistry;
    const track = yield* Effect.orDie(releaseTrack);
    const running = yield* RunningVersion;
    const version = yield* Effect.mapError(registry.trackVersion(track), refusedStart);
    if (!isNewerVersion({ candidate: version, current: running })) {
      return yield* Effect.fail<Refusal>({
        code: "up_to_date",
        messageText: serverText("server.releases.upToDate", { running, track }),
        status: CONFLICT,
      });
    }
    return { running, version };
  },
);

export { installedOrRefuse, newerOrRefuse, notStarted };
