import { Array as Arr, Effect, FileSystem, Option, Order, Path, Ref, Schema } from "effect";
import { answerOnLocalSocket, askOnLocalSocket } from "../../../http/server.ts";
import type { CallFailure } from "./adapters/call-failure.ts";
import type { Scope } from "effect";
import { printErrorLine } from "./output.ts";
import { stateFolderPath } from "./state-folder.ts";

const RUNNER_SOCKET = "runner.sock";
const ANSWER_WITHIN = "30 seconds";

const RequestSchema = Schema.Struct({ agent: Schema.optionalKey(Schema.String) });

type Request = typeof RequestSchema.Type;

const RedeliveredSchema = Schema.Struct({ agent: Schema.String, redelivered: Schema.Int });

type Redelivered = typeof RedeliveredSchema.Type;

const RefusalSchema = Schema.Struct({ code: Schema.Literals(["not_registered", "usage"]), message: Schema.String });

type Refusal = typeof RefusalSchema.Type;

const AnswerSchema = Schema.Union([
  Schema.Struct({ redelivered: Schema.Array(RedeliveredSchema) }),
  Schema.Struct({ error: RefusalSchema }),
]);

type Answer = typeof AnswerSchema.Type;

interface Redeliverer {
  readonly agent: string;
  readonly redeliver: Effect.Effect<number>;
}

interface Redeliverers {
  readonly add: (redeliverer: Redeliverer) => Effect.Effect<void, never, Scope.Scope>;
  readonly redeliver: (agent: Option.Option<string>) => Effect.Effect<Answer>;
}

const byAgent = Order.mapInput(Order.String, ({ agent }: Redeliverer) => agent);

const notARequest: Refusal = { code: "usage", message: "Not a redeliver request." };

function notWaking(agent: string): Refusal {
  return {
    code: "not_registered",
    message: `The running runner isn't waking ${agent}. \`cookout runner status\` lists the agents it wakes.`,
  };
}

const runnerNotRunning: CallFailure = {
  code: "runner_not_running",
  message:
    "No runner is running for this COOKOUT_STATE_DIR. Start it with `cookout runner start`, or `cookout runner " +
    "install` to start it at boot: a runner that starts gives every agent's unread mentions a wake run.",
};

const noAnswer: CallFailure = { code: "timeout", message: "The runner didn't answer within 30 seconds." };

function countOf({ agent, redeliver }: Redeliverer): Effect.Effect<Redelivered> {
  return Effect.map(redeliver, (redelivered) => ({ agent, redelivered }));
}

function chosenFrom(all: readonly Redeliverer[], agent: Option.Option<string>): readonly Redeliverer[] {
  return Option.match(agent, {
    onNone: () => all,
    onSome: (name) => Arr.filter(all, (entry) => entry.agent === name),
  });
}

const makeRedeliverers: Effect.Effect<Redeliverers> = Effect.gen(function* holdRedeliverers() {
  const held = yield* Ref.make<readonly Redeliverer[]>([]);
  return {
    add: (entry) =>
      Effect.acquireRelease(
        Ref.update(held, (all) => [...all, entry]),
        () => Ref.update(held, (all) => Arr.filter(all, (other) => other !== entry)),
      ),
    redeliver: (agent) =>
      Effect.gen(function* redeliverEach() {
        const all = yield* Ref.get(held);
        const chosen = chosenFrom(all, agent);
        if (Option.isSome(agent) && !Arr.isReadonlyArrayNonEmpty(chosen)) {
          return { error: notWaking(agent.value) };
        }
        const redelivered = yield* Effect.forEach(Arr.sort(chosen, byAgent), countOf, { concurrency: 1 });
        return { redelivered };
      }),
  };
});

function answerTo(redeliverers: Redeliverers) {
  return (request: Option.Option<Request>): Effect.Effect<Answer> =>
    Option.match(request, {
      onNone: () => Effect.succeed<Answer>({ error: notARequest }),
      onSome: ({ agent }) => redeliverers.redeliver(Option.fromUndefinedOr(agent)),
    });
}

function socketIn(stateFolder: string): Effect.Effect<string, never, Path.Path> {
  return Effect.map(Path.Path, (path) => path.join(stateFolder, RUNNER_SOCKET));
}

function cantListen({ message }: { readonly message: string }): Effect.Effect<void> {
  return printErrorLine({
    error: { code: "cli_error", message: `cookout runner redeliver can't reach this runner: ${message}` },
  });
}

function redeliveryIn(
  stateFolder: string,
): Effect.Effect<Redeliverers, never, FileSystem.FileSystem | Path.Path | Scope.Scope> {
  return Effect.gen(function* listenForRedeliver() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* socketIn(stateFolder);
    const redeliverers = yield* makeRedeliverers;
    yield* Effect.ignore(fs.remove(path, { force: true }));
    const listening = answerOnLocalSocket({
      answer: answerTo(redeliverers),
      answers: AnswerSchema,
      path,
      requests: RequestSchema,
    });
    yield* Effect.matchEffect(listening, { onFailure: cantListen, onSuccess: Effect.succeed });
    return redeliverers;
  });
}

function requestFor(agent: Option.Option<string>): Request {
  return Option.match(agent, { onNone: () => ({}), onSome: (name) => ({ agent: name }) });
}

function redeliverVia(agent: Option.Option<string>): Effect.Effect<readonly Redelivered[], CallFailure, Path.Path> {
  return Effect.gen(function* askToRedeliver() {
    const folder = yield* stateFolderPath;
    if (Option.isNone(folder)) {
      return yield* Effect.fail(runnerNotRunning);
    }
    const path = yield* socketIn(folder.value);
    const asking = askOnLocalSocket({
      answers: AnswerSchema,
      path,
      request: requestFor(agent),
      requests: RequestSchema,
    });
    const asked = Effect.mapError(asking, () => runnerNotRunning);
    const answer = yield* Effect.timeoutOrElse(asked, { duration: ANSWER_WITHIN, orElse: () => Effect.fail(noAnswer) });
    if ("error" in answer) {
      return yield* Effect.fail(answer.error);
    }
    return answer.redelivered;
  });
}

export { type Redeliverers, redeliverVia, redeliveryIn };
