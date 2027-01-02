import { printLine, refused } from "./output.ts";
import type { CommandFailed } from "./output.ts";
import type { Effect } from "effect";
import type { IdentityName } from "../../../identities/index.ts";
import type { IsoTime } from "../../../time/index.ts";
import { Predicate } from "effect";
import type { Refusal } from "../../../http/index.ts";
import { englishOf } from "../../../http/index.ts";
import { linkText } from "./link-text.ts";

interface Made {
  readonly expiresAt: IsoTime;
  readonly link: string;
}

interface Started {
  readonly database: string;
  readonly listening: string;
}

function isRefusal(failure: object): failure is Refusal {
  return Predicate.hasProperty(failure, "status");
}

function refusedAs({ code, messageText }: Refusal): Effect.Effect<never, CommandFailed> {
  const failure = { code, message: englishOf(messageText) };
  return refused(failure);
}

function printSetupLink({ expiresAt, link }: Made): Effect.Effect<void> {
  return printLine({
    line: { expiresAt, setupLink: link },
    text: () => linkText("Setup link")({ expiresAt, link }),
  });
}

function printLoginLink({ expiresAt, link }: Made): Effect.Effect<void> {
  return printLine({
    line: { expiresAt, loginLink: link },
    text: () => linkText("Login link")({ expiresAt, link }),
  });
}

function printAdminLoginLink(admin: IdentityName): (made: Made) => Effect.Effect<void> {
  return ({ expiresAt, link }) =>
    printLine({
      line: { admin, expiresAt, loginLink: link },
      text: () => linkText(`Login link for @${admin}`)({ expiresAt, link }),
    });
}

function startedText({ database, listening }: Started): string {
  return `Listening on ${listening}, with its data in ${database}.`;
}

function printStarted(line: Started): Effect.Effect<void> {
  return printLine({ line, text: startedText });
}

export { isRefusal, printAdminLoginLink, printLoginLink, printSetupLink, printStarted, refusedAs };
