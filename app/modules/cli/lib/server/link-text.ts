import type { IsoTime } from "../../../time/index.ts";
import { timeText } from "./local-time.ts";

interface OneTimeLink {
  readonly expiresAt: IsoTime;
  readonly link: string;
}

function linkText(name: string): (made: OneTimeLink) => string {
  return ({ expiresAt, link }) => `${name}, until ${timeText(expiresAt)}: ${link}`;
}

export { linkText };
