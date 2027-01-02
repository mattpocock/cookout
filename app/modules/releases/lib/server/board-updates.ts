import { Context, Effect, Function as Fn } from "effect";
import type { Option } from "effect";
import type { ServerText } from "../../../text/server-text.ts";
import type { UpdateFailure } from "../../../presence/index.ts";
import { serverText } from "../../../text/server-text.ts";

interface FailedUpdate {
  readonly version: string;
  readonly failed: UpdateFailure;
}

type StartUpdate = (version: string) => Effect.Effect<void, ServerText>;

interface BoardUpdatesService {
  readonly start: StartUpdate;
  readonly takeFailure: Effect.Effect<Option.Option<FailedUpdate>>;
}

const NOT_INSTALLED = serverText("server.releases.notInstalled");

const notInstalled: BoardUpdatesService = {
  start: Fn.constant(Effect.fail(NOT_INSTALLED)),
  takeFailure: Effect.succeedNone,
};

const BoardUpdates = Context.Reference<BoardUpdatesService>(
  "@ai-hero/cookout/releases/lib/server/board-updates/BoardUpdates",
  { defaultValue: () => notInstalled },
);

interface Exited {
  readonly exitCode: number;
  readonly output: string;
  readonly program: string;
}

function updaterExited({ exitCode, output, program }: Exited): ServerText {
  return serverText("server.releases.updaterExited", { exitCode, output, program });
}

function updaterNotRun(problem: string): ServerText {
  return serverText("server.releases.updaterNotRun", { problem });
}

export { BoardUpdates, type FailedUpdate, type StartUpdate, updaterExited, updaterNotRun };
