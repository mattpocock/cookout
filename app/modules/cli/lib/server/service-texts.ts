import { Array as Arr, Option } from "effect";
import type { Installed, Uninstalled } from "./user-service.ts";
import { fields, shown } from "./text-shapes.ts";
import type { ReleaseTrack } from "./release-registry.ts";

interface BoardInstalled extends Installed {
  readonly caddy: readonly string[];
  readonly database: string;
  readonly track: ReleaseTrack;
}

interface BoardUninstalled extends Uninstalled {
  readonly kept: string;
}

interface BoardUpdated {
  readonly updated: boolean;
  readonly version: string;
  readonly from?: string;
  readonly backup?: string;
}

function installedText({ file, log, windowsLogonTask }: Installed): string {
  const where = fields([
    ["Service", shown(file)],
    ["Log", shown(log)],
  ]);
  return Arr.join(
    ["Installed: it runs now and starts at boot.", where, ...Option.toArray(Option.fromUndefinedOr(windowsLogonTask))],
    "\n",
  );
}

function uninstalledText({ file, removed }: Uninstalled): string {
  if (removed) {
    return `Stopped and removed the service ${file}.`;
  }
  return `No service is installed at ${file}.`;
}

function boardInstalledText(installed: BoardInstalled): string {
  const { caddy, database, track } = installed;
  return Arr.join(
    [
      installedText(installed),
      fields([
        ["Database", shown(database)],
        ["Release track", shown(track)],
      ]),
      "For HTTPS on its public URL, give Caddy these lines:",
      ...caddy,
    ],
    "\n",
  );
}

function boardUninstalledText(removed: BoardUninstalled): string {
  return `${uninstalledText(removed)} The board's data is kept in ${removed.kept}.`;
}

function boardUpdatedText({ backup, from = "", updated, version }: BoardUpdated): string {
  if (!updated) {
    return `The board is already up to date, on ${version}.`;
  }
  const kept = Option.match(Option.fromUndefinedOr(backup), {
    onNone: () => "",
    onSome: (file) => ` Its database from before is in ${file}.`,
  });
  return `Updated the board from ${from} to ${version}.${kept}`;
}

export {
  type BoardInstalled,
  type BoardUninstalled,
  type BoardUpdated,
  boardInstalledText,
  boardUninstalledText,
  boardUpdatedText,
  installedText,
  uninstalledText,
};
