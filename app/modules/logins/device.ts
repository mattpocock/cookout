/**
 * The names the board gives a browser it made a session for, from its User-Agent: `Firefox on macOS`, or `web browser`
 * when that names none. A session keeps the English, so `withDeviceText` adds the key and values beside it as it
 * leaves the server, for sessions made before keys existed too.
 */
import { englishOf, serverText } from "../text/server-text.ts";
import type { ServerText } from "../text/server-text.ts";

interface Named {
  readonly where?: string;
  readonly whereText?: ServerText;
}

const BROWSERS = ["Edge", "Opera", "Firefox", "Chrome", "Safari"] as const;
const SYSTEMS = ["iOS", "Android", "ChromeOS", "Windows", "macOS", "Linux"] as const;
const UNNAMED = serverText("server.device.unnamed");

interface BrowserAndSystem {
  readonly browser: (typeof BROWSERS)[number] | null;
  readonly system: (typeof SYSTEMS)[number] | null;
}

function textOn({ browser, system }: BrowserAndSystem): ServerText {
  if (browser === null && system === null) {
    return serverText("server.device.unknown");
  }
  if (browser === null) {
    return serverText("server.device.unknownOn", { system: String(system) });
  }
  if (system === null) {
    return serverText("server.device.browserOnUnknown", { browser });
  }
  return serverText("server.device.browserOn", { browser, system });
}

const devices = [...BROWSERS, null].flatMap((browser) =>
  [...SYSTEMS, null].map((system) => textOn({ browser, system })),
);

const byEnglish: ReadonlyMap<string, ServerText> = new Map(
  [UNNAMED, ...devices].map((text) => [englishOf(text), text]),
);

/** A browser and its OS, each `null` when the User-Agent names none the board knows. */
export type Device = BrowserAndSystem;

/** What the board calls a browser whose session it made without knowing the browser and OS. */
export const unnamedDevice: ServerText = UNNAMED;

/**
 * What the board calls a browser.
 * @param device The browser and its OS.
 * @returns Its name, such as `Firefox on macOS` or `A browser on Linux`.
 */
export function deviceText(device: Device): ServerText {
  return textOn(device);
}

/**
 * Something with a `where`, with the key and values of it when it is a browser the board named.
 * @param named The session, alert or request.
 * @returns It, with `whereText` if the board named its `where`.
 */
export function withDeviceText<Value extends Named>(named: Value): Value {
  const whereText = byEnglish.get(named.where ?? "") ?? null;
  if (whereText === null) {
    return named;
  }
  return { ...named, whereText };
}
