import type { CliResult, CommandLineNeeds, ServiceHost } from "../../../testing/server.ts";
import {
  boardStartText,
  commandLineServices,
  freshDatabasePath,
  runAdmin,
  runCookout,
  serviceHost,
  startServe,
} from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { StdoutTerminal } from "../../server.ts";

const TIME = String.raw`\d{4}-\d{2}-\d{2} \d{2}:\d{2} [+-]\d{2}:\d{2}`;
const LINUX = { osRelease: "6.8.0-45-generic\n", platform: "linux" } as const;
const WSL = {
  osRelease: "6.6.87.2-microsoft-standard-WSL2\n",
  platform: "linux",
  wslConf: "[boot]\nsystemd=true\n",
} as const;

function textOn(on: ServiceHost, args: readonly string[]): Effect.Effect<string, never, CommandLineNeeds> {
  return Effect.map(
    runCookout({ args, env: on.env, runnerHost: on.host, stdoutTerminal: true }),
    ({ stdout }: CliResult) => stdout,
  );
}

it.effect("runner install and uninstall print the service's file and log in a terminal", () =>
  Effect.gen(function* runnerService() {
    const on = yield* serviceHost(LINUX);
    const installed = yield* textOn(on, ["runner", "install"]);
    const removed = yield* textOn(on, ["runner", "uninstall"]);
    const again = yield* textOn(on, ["runner", "uninstall"]);
    const file = `${on.home}/.config/systemd/user/cookout-runner.service`;

    expect([installed, removed, again]).toStrictEqual([
      `Installed: it runs now and starts at boot.\nService: ${file}\nLog:     ${on.stateFolder}/runner.log`,
      `Stopped and removed the service ${file}.`,
      `No service is installed at ${file}.`,
    ]);
  }).pipe(Effect.provide(commandLineServices)),
);

it.effect("on WSL2, runner install prints the Windows logon task as a sentence in a terminal", () =>
  Effect.gen(function* logonTask() {
    const on = yield* serviceHost(WSL);
    const installed = yield* textOn(on, ["runner", "install"]);

    expect(installed).toMatch(/\nIn a Windows terminal opened with Run as administrator, run: schtasks \/create/u);
  }).pipe(Effect.provide(commandLineServices)),
);

it.effect("board install and uninstall print the database, track, Caddy lines and kept data in a terminal", () =>
  Effect.gen(function* boardService() {
    const on = yield* serviceHost(LINUX);
    const args = ["board", "install", "--port", "4100", "--public-url", "https://cookout.example.com"];
    const installed = yield* textOn(on, args);
    const removed = yield* textOn(on, ["board", "uninstall"]);
    const file = `${on.home}/.config/systemd/user/cookout-board.service`;

    expect([installed, removed]).toStrictEqual([
      `Installed: it runs now and starts at boot.\nService: ${file}\nLog:     ${on.stateFolder}/board.log\n` +
        `Database:      ${on.stateFolder}/board/cookout.db\nRelease track: latest\n` +
        "For HTTPS on its public URL, give Caddy these lines:\n" +
        "cookout.example.com {\n  reverse_proxy localhost:4100\n}",
      `Stopped and removed the service ${file}. The board's data is kept in ${on.stateFolder}/board.`,
    ]);
  }).pipe(Effect.provide(commandLineServices)),
);

it.effect("board start prints its setup link and then where it listens in a terminal", () =>
  Effect.gen(function* boardStart() {
    const database = yield* freshDatabasePath;
    const shown = yield* boardStartText({ database });

    expect(shown).toMatch(
      new RegExp(
        String.raw`^Setup link, until ${TIME}: http\S+\nListening on http://127\.0\.0\.1:\d+, with its data in \S+\.$`,
        "u",
      ),
    );
  }).pipe(Effect.scoped, Effect.provide(commandLineServices)),
);

it.effect("board setup-link and login-link print their link and when it ends in a terminal", () =>
  Effect.gen(function* linkTexts() {
    const inTerminal = Effect.provideService(StdoutTerminal, true);
    const database = yield* freshDatabasePath;
    const setup = yield* inTerminal(runAdmin({ args: ["setup-link"], database }));
    const server = yield* startServe({ database });
    yield* server.stop;
    const login = yield* inTerminal(runAdmin({ args: ["login-link", "admin"], database }));

    expect(setup.stdout).toMatch(new RegExp(String.raw`^Setup link, until ${TIME}: http\S+$`, "u"));
    expect(login.stdout).toMatch(new RegExp(String.raw`^Login link, until ${TIME}: http\S+$`, "u"));
  }).pipe(Effect.scoped, Effect.provide(commandLineServices)),
);
