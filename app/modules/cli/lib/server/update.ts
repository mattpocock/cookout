import { Array as Arr, Effect, Option } from "effect";
import { Command, Flag } from "effect/cli";
import type { Needs, Updated } from "./update-install.ts";
import { TRACKS, saveTrack, savedTrack } from "./config-files.ts";
import type { CallFailure } from "./adapters/call-failure.ts";
import type { ReleaseTrack } from "./release-registry.ts";
import { answered } from "./output.ts";
import { installed } from "./update-install.ts";
import { isNewer } from "./release-version.ts";
import { newestVersion } from "./release-registry.ts";
import packageJson from "../../../../../package.json" with { type: "json" };
import { restartedText } from "./runner-stop.ts";

interface UpToDate {
  readonly track: ReleaseTrack;
  readonly updated: false;
  readonly version: string;
}

type Result = Updated | UpToDate;

function update(given: Option.Option<ReleaseTrack>): Effect.Effect<Result, CallFailure, Needs> {
  return Effect.gen(function* updateCli() {
    const track = yield* Option.match(given, { onNone: () => savedTrack, onSome: saveTrack });
    const version = yield* newestVersion(track);
    if (!isNewer({ current: packageJson.version, newest: version })) {
      return { track, updated: false, version: packageJson.version } satisfies UpToDate;
    }
    return yield* installed({ track, version });
  });
}

function resultText(result: Result): string {
  if (result.updated) {
    return `Updated cookout from ${result.from} to ${result.version}.\n${restartedText(result)}`;
  }
  return `cookout ${result.version} is up to date: the ${result.track} Release track has nothing newer.`;
}

function updateText(given: Option.Option<ReleaseTrack>): (result: Result) => string {
  const following = Arr.map(Option.toArray(given), (track) => `Following the ${track} Release track from now on.`);
  return (result) => Arr.join([...following, resultText(result)], "\n");
}

export const updateCommand = Command.make(
  "update",
  {
    track: Flag.Literals("track", TRACKS).pipe(
      Flag.optional,
      Flag.withDescription("Follow this Release track from now on, kept in the config folder: latest or next."),
    ),
  },
  ({ track }) => answered({ effect: update(track), text: updateText(track) }),
).pipe(
  Command.withDescription(
    "Update the CLI to the newest version of its Release track (latest unless set with --track): install it " +
      "beside this one, check that its cookout --version runs, then switch the npm i -g install to it. For a " +
      "cookout installed some other way it changes nothing and prints the command to run. After switching it " +
      "restarts a running runner as cookout runner restart does, waiting for the wake runs in progress to end " +
      "on the old version, but for at most 15 minutes: then it stops the rest as --now does, and their mentions " +
      "wake after the restart. With no runner running it says so and restarts nothing.",
  ),
);
