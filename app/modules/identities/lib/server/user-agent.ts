import { Array as Arr, Option, Predicate, String as Str } from "effect";
import { deviceText, unnamedDevice } from "../../../logins/device.ts";
import type { Device } from "../../../logins/device.ts";
import { englishOf } from "../../../text/server-text.ts";

interface Named<Name> {
  readonly name: Name;
  readonly marks: readonly string[];
}

const BROWSERS: readonly Named<NonNullable<Device["browser"]>>[] = [
  { marks: ["Edg/", "EdgA/", "EdgiOS/", "Edge/"], name: "Edge" },
  { marks: ["OPR/"], name: "Opera" },
  { marks: ["Firefox/", "FxiOS/"], name: "Firefox" },
  { marks: ["Chrome/", "CriOS/"], name: "Chrome" },
  { marks: ["Safari/"], name: "Safari" },
];

const SYSTEMS: readonly Named<NonNullable<Device["system"]>>[] = [
  { marks: ["iPhone", "iPad", "iPod"], name: "iOS" },
  { marks: ["Android"], name: "Android" },
  { marks: ["CrOS"], name: "ChromeOS" },
  { marks: ["Windows"], name: "Windows" },
  { marks: ["Mac OS X", "Macintosh"], name: "macOS" },
  { marks: ["Linux"], name: "Linux" },
];

function nameIn<Name>(named: readonly Named<Name>[], userAgent: string): Name | null {
  return Option.getOrNull(
    Option.map(
      Arr.findFirst(named, ({ marks }) => Arr.some(marks, (mark) => Str.includes(mark)(userAgent))),
      ({ name }) => name,
    ),
  );
}

function deviceIn(userAgent: string): Device {
  return { browser: nameIn(BROWSERS, userAgent), system: nameIn(SYSTEMS, userAgent) };
}

function browserOn(userAgent: string): string {
  return englishOf(deviceText(deviceIn(userAgent)));
}

function webSessionWhere(userAgent = ""): string {
  const { browser, system } = deviceIn(userAgent);
  if (Predicate.isNull(browser) || Predicate.isNull(system)) {
    return englishOf(unnamedDevice);
  }
  return browserOn(userAgent);
}

export { browserOn, webSessionWhere };
