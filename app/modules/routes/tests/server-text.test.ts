import { expect, it, onTestFinished, vi } from "vitest";
import { languages, sentTextOf, serverTextOf, speak } from "../../text/index.ts";
import { refusalOf, schemaProblemsOf } from "../../text/refusals.ts";
import { CookoutError } from "../../sdk/index.ts";
import { serverText } from "../../text/server-text.ts";
import { testClient } from "../../testing/index.ts";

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

it("in English, a call that never reached the server keeps its message, and has no schema problems", {
  timeout: 5000,
}, () => {
  expect.hasAssertions();

  const lost = new TypeError("Failed to fetch");

  expect([refusalOf(lost), schemaProblemsOf(lost)]).toStrictEqual([
    { code: "unreachable", message: "TypeError: Failed to fetch" },
    [],
  ]);
});

it("a call that never reached the server says so in the person's language", { timeout: 5000 }, () => {
  expect.hasAssertions();

  inChinese();

  expect(refusalOf(new TypeError("Failed to fetch"))).toStrictEqual({
    code: "unreachable",
    message: "未收到讨论板的响应。请检查网络连接，然后重试。",
  });
});

it("a schema library's own message names the field in the person's language, and stays as it came in English", {
  timeout: 5000,
}, () => {
  expect.hasAssertions();

  const details = [
    { message: "Expected string", path: ["data", "branch"] },
    { message: "Expected object", path: [] },
  ];
  const malformed = new CookoutError({ code: "invalid_request", details, message: "No.", status: 400 });
  const english = schemaProblemsOf(malformed).map(({ message }) => message);
  inChinese();

  expect([english, schemaProblemsOf(malformed).map(({ message }) => message)]).toStrictEqual([
    ["Expected string", "Expected object"],
    ["data.branch 的值无效。", "请求的格式无效。"],
  ]);
});

it("an answer the SDK can't read is refused in the person's language", { timeout: 5000 }, async () => {
  expect.hasAssertions();

  const answers = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("Bad gateway", { status: 502 }));
  onTestFinished(() => {
    answers.mockRestore();
  });
  const refused = await testClient({ env: {}, url: "http://127.0.0.1:1" })
    .health()
    .catch((error: unknown) => error);
  const english = refusalOf(refused);
  inChinese();

  expect([english, refusalOf(refused)]).toStrictEqual([
    { code: "bad_response", message: "GET /v1/health failed with 502 and no error body." },
    { code: "bad_response", message: "GET /v1/health 失败，状态码为 502，且没有错误正文。" },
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
