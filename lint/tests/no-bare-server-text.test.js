import { noBareServerText } from "../rules/no-bare-server-text.js";
import { ruleTester } from "./rule-tester.js";

const bare = [{ messageId: "bare" }];
const english = [{ messageId: "english" }];

ruleTester.run("no-bare-server-text", noBareServerText, {
  invalid: [
    { code: 'const refused = { code: "not_found", message: "No such channel." };', errors: bare },
    { code: `const refused = { message: \`\${name} is taken.\` };`, errors: bare },
    { code: 'const refused = { message: "Ask an admin " + "for a new one." };', errors: [...bare, ...bare] },
    { code: 'const refused = { message: open ? "It is open." : closed };', errors: bare },
    { code: 'const refused = { message: given ?? "no answer" };', errors: bare },
    { code: 'const nudge = { kind, text: "Quiet for 3 days" } as const;', errors: bare },
    { code: 'const nudge = { text: "Quiet for 3 days" as const };', errors: bare },
    { code: 'const result = { at, error: "no answer within 10 s", ok: false };', errors: bare },
    { code: 'const session = { where: "web browser" };', errors: bare },
    { code: 'Schema.isMaxLength(longest, { message: "Use at most 100 characters." });', errors: bare },
    { code: 'import { CookoutError, refusalOf } from "../../sdk/index.ts";', errors: english },
  ],
  valid: [
    { code: 'const refused = { code, messageText: serverText("server.channels.missingChannel", { name }) };' },
    { code: 'Schema.isTrimmed({ message: englishOf(serverText("server.rules.trimmed")) });' },
    { code: 'Effect.ignore({ log: "Warn", message: "The result was not stored." });' },
    { code: 'const scope = { message: "keymap.scope.message" };' },
    { code: `const call = { text: \`/\${name}\` };` },
    { code: "const answer = { ...rest, message: Schema.String };" },
    { code: 'const { message = "is not allowed here" } = error;' },
    { code: 'import { CookoutError } from "../../sdk/index.ts";' },
    { code: 'import { refusalOf } from "../../text/refusals.ts";' },
  ],
});
