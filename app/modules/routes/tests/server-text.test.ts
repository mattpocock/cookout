import { expect, it, onTestFinished } from "vitest";
import { languages, sentTextOf, serverTextOf, speak } from "../../text/index.ts";
import { refusalOf, schemaProblemsOf } from "../../text/refusals.ts";
import { CookoutError } from "../../sdk/index.ts";
import { serverText } from "../../text/server-text.ts";

const [ENGLISH] = languages;
const TAKEN = serverText("server.identities.taken", { name: "ada" });
const REFUSED = { code: "identity_exists", message: "The name ada is taken.", status: 409 } as const;

function inChinese(): void {
  onTestFinished(() => {
    speak(ENGLISH);
  });
  speak(languages.find((language) => language.tag === "zh-CN") ?? ENGLISH);
}

it("a refusal is in the person's language, and in English when the server sent no key", { timeout: 5000 }, () => {
  expect.hasAssertions();

  inChinese();
  const keyed = new CookoutError({ ...REFUSED, messageText: TAKEN });
  const older = new CookoutError(REFUSED);

  expect([refusalOf(keyed), refusalOf(older)]).toStrictEqual([
    { code: "identity_exists", message: "名称 ada 已被占用。" },
    { code: "identity_exists", message: "The name ada is taken." },
  ]);
});

it("a call that never reached the server keeps its message, and has no schema problems", { timeout: 5000 }, () => {
  expect.hasAssertions();

  const lost = new TypeError("Failed to fetch");

  expect([refusalOf(lost), schemaProblemsOf(lost)]).toStrictEqual([
    { code: "unreachable", message: "TypeError: Failed to fetch" },
    [],
  ]);
});

it("a key from a newer server shows the English sent beside it", { timeout: 5000 }, () => {
  expect.hasAssertions();

  inChinese();
  const text = { key: "server.identities.notYetKnown", values: {} };

  expect(sentTextOf({ english: "Something new.", text })).toBe("Something new.");
});

it("a list in the server's text is joined the language's way", { timeout: 5000 }, () => {
  expect.hasAssertions();

  const text = serverText("server.identities.ownsAgents", { agents: ["ann", "bob"], name: "ada" });
  const english = serverTextOf(text);
  inChinese();

  expect([english, serverTextOf(text)]).toStrictEqual([
    "ada still owns ann and bob. Delete or transfer those agents first.",
    "ada 仍拥有 ann和bob。请先删除或转让这些智能体。",
  ]);
});
