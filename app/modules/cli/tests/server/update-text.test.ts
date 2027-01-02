import type { CliResult, CommandLineNeeds, ServiceHostOptions } from "../../../testing/server.ts";
import { commandLineServices, runCookout, serverAnswering, serviceHost } from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import { Effect } from "effect";
import type { Scope } from "effect";
import packageJson from "../../../../../package.json" with { type: "json" };

type Env = Readonly<Record<string, string>>;

interface Given {
  readonly args?: readonly string[];
  readonly env?: Env;
  readonly host?: Partial<ServiceHostOptions>;
  readonly tracks?: Env;
}

interface Run {
  readonly extraArgs?: readonly string[];
  readonly extraEnv?: Env;
  readonly terminal: boolean;
}

interface Result extends Given {
  readonly json: unknown;
  readonly text: string;
  readonly when: string;
}

interface Formats {
  readonly inHarness: CliResult;
  readonly onTerminal: CliResult;
  readonly piped: CliResult;
  readonly withJson: CliResult;
}

interface Refusal extends Given {
  readonly code: string;
  readonly text: string;
  readonly when: string;
}

const CURRENT = packageJson.version;
const EXIT_FAILURE = 1;
const EXIT_SUCCESS = 0;
const IN_CLAUDE_CODE = { CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: "session-1405" };
const NEWER = "99.0.0";
const NO_RUNNER = "No runner is running for this COOKOUT_STATE_DIR.";
const OLDER = "0.0.1";
const ONE_AT_A_TIME = { concurrency: 1 } as const;
const UPDATED = `Updated cookout from ${CURRENT} to ${NEWER}.`;

const everyTrackNewer: Env = { latest: NEWER, next: NEWER };

function updateInEachFormat({
  args = [],
  env,
  host,
  tracks = everyTrackNewer,
}: Given): Effect.Effect<Formats, never, CommandLineNeeds | Scope.Scope> {
  return Effect.gen(function* eachFormat() {
    const on = yield* serviceHost({ installedWithNpm: true, platform: "linux", ...host });
    const registry = yield* serverAnswering({ body: tracks });
    function run({ extraArgs = [], extraEnv, terminal }: Run): Effect.Effect<CliResult, never, CommandLineNeeds> {
      return runCookout({
        args: ["update", ...args, ...extraArgs],
        env: { ...on.env, NPM_CONFIG_REGISTRY: registry, ...env, ...extraEnv },
        runnerHost: on.host,
        stderrTerminal: terminal,
        stdoutTerminal: terminal,
      });
    }
    return yield* Effect.all(
      {
        inHarness: run({ extraEnv: IN_CLAUDE_CODE, terminal: true }),
        onTerminal: run({ terminal: true }),
        piped: run({ terminal: false }),
        withJson: run({ extraArgs: ["--json"], terminal: true }),
      },
      ONE_AT_A_TIME,
    );
  });
}

const upToDate = { track: "latest", updated: false, version: CURRENT };
const updated = {
  from: CURRENT,
  runner: "not_running",
  stoppedAtDeadline: [],
  track: "latest",
  updated: true,
  version: NEWER,
  waitedFor: [],
};

const results: readonly Result[] = [
  {
    json: upToDate,
    text: `cookout ${CURRENT} is up to date: the latest Release track has nothing newer.`,
    tracks: { latest: OLDER },
    when: "nothing is newer",
  },
  { json: updated, text: `${UPDATED}\n${NO_RUNNER}`, when: "it updated" },
  {
    args: ["--track", "next"],
    json: { ...upToDate, track: "next" },
    text:
      "Following the next Release track from now on.\n" +
      `cookout ${CURRENT} is up to date: the next Release track has nothing newer.`,
    tracks: { next: OLDER },
    when: "--track changes the Release track and nothing is newer",
  },
  {
    args: ["--track", "next"],
    json: { ...updated, track: "next" },
    text: `Following the next Release track from now on.\n${UPDATED}\n${NO_RUNNER}`,
    when: "--track changes the Release track and it updated",
  },
];

it.effect.each(results)(
  "update says so in a terminal, and prints JSON when piped, in a harness or with --json, when $when",
  (given) =>
    Effect.gen(function* resultFormats() {
      const { inHarness, onTerminal, piped, withJson } = yield* updateInEachFormat(given);

      expect(onTerminal).toMatchObject({ exitCode: EXIT_SUCCESS, stderr: "", stdout: given.text });
      expect(piped).toMatchObject({ exitCode: EXIT_SUCCESS, stderr: "" });
      expect(piped.stdoutJson).toStrictEqual(given.json);
      expect([inHarness.stdout, withJson.stdout]).toStrictEqual([piped.stdout, piped.stdout]);
    }).pipe(Effect.provide(commandLineServices)),
);

const refusals: readonly Refusal[] = [
  {
    code: "not_an_npm_install",
    host: { installedWithNpm: false },
    text: `npm i -g @ai-hero/cookout@${NEWER}`,
    when: "cookout was installed another way",
  },
  {
    code: "update_check_failed",
    host: { newVersion: "failsToRun" },
    text: "Cannot find module",
    when: "the new version doesn't run",
  },
  {
    code: "service_command_failed",
    host: { failing: { command: "npm prefix", stderr: "npm error bad config" } },
    text: "npm prefix -g failed: exit code 1: npm error bad config",
    when: "npm can't name its global folder",
  },
  {
    code: "service_command_failed",
    host: { newVersion: "doesNotInstall" },
    text: "npm error 404 Not Found",
    when: "npm can't install the new version beside this one",
  },
  {
    code: "service_command_failed",
    host: { failing: { command: "npm install -g", stderr: "npm error code EACCES" } },
    text: `npm install -g @ai-hero/cookout@${NEWER} failed: exit code 1: npm error code EACCES`,
    when: "npm can't switch its global install",
  },
  { code: "unreachable", text: "with no latest version", tracks: {}, when: "the registry has no version" },
  {
    args: ["--track", "next"],
    code: "config_folder_missing",
    env: { HOME: "" },
    text: "Set HOME or XDG_CONFIG_HOME",
    when: "there is no config folder",
  },
  {
    args: ["--track", "next"],
    code: "cli_error",
    env: { XDG_CONFIG_HOME: "/dev/null/config" },
    text: "/dev/null/config",
    when: "the config folder can't be made",
  },
];

it.effect.each(refusals)(
  "update prints Error: <message> (<code>) in a terminal, and JSON when piped, in a harness or with --json, when $when",
  (given) =>
    Effect.gen(function* refusalFormats() {
      const { inHarness, onTerminal, piped, withJson } = yield* updateInEachFormat(given);

      const refusal = { exitCode: EXIT_FAILURE, stderrJson: { error: { code: given.code } }, stdout: "" };

      expect([piped, inHarness, withJson]).toMatchObject([refusal, refusal, refusal]);
      expect(piped.stderr).toContain(given.text);
      expect(onTerminal).toMatchObject({ exitCode: EXIT_FAILURE, stdout: "" });
      expect(onTerminal.stderr).toMatch(new RegExp(`^Error: [^{}]* \\(${given.code}\\)$`, "u"));
      expect(onTerminal.stderr).toContain(given.text);
    }).pipe(Effect.provide(commandLineServices)),
);

it.effect("a Release track update doesn't know prints what was wrong and then the help in a terminal", () =>
  Effect.gen(function* usageFormats() {
    const { inHarness, onTerminal, piped, withJson } = yield* updateInEachFormat({ args: ["--track", "beta"] });

    expect(onTerminal).toMatchObject({ exitCode: EXIT_FAILURE, stdout: "" });
    expect(onTerminal.stderr).toMatch(/^ERROR\n {2}Invalid value for flag --track: "beta"[\s\S]*\nUSAGE\n/u);
    expect(piped).toMatchObject({ exitCode: EXIT_FAILURE, stderrJson: { error: { code: "usage" } } });
    expect([inHarness.stderr, withJson.stderr]).toStrictEqual([piped.stderr, piped.stderr]);
  }).pipe(Effect.provide(commandLineServices)),
);
