import { noBareErrorText } from "../rules/no-bare-error-text.js";
import { ruleTester } from "./rule-tester.js";

const raw = [{ messageId: "raw" }];
const made = [{ messageId: "made" }];

ruleTester.run("no-bare-error-text", noBareErrorText, {
  invalid: [
    { code: "const shown = { message: error.message };", errors: raw },
    { code: "const shown = { message: (error as Error).message };", errors: raw },
    { code: "const shown = reason?.message;", errors: raw },
    { code: "const shown = String(error);", errors: raw },
    { code: "const shown = error.toString();", errors: raw },
    { code: `const shown = \`Failed: \${cause}\`;`, errors: raw },
    { code: "const { code, message } = error;", errors: raw },
    { code: "const text = error.messageText;", errors: raw },
    { code: 'throw new CookoutError({ code: "bad_response", message, status });', errors: made },
  ],
  valid: [
    { code: "const { message } = refusalOf(error);" },
    { code: "const { code } = error;" },
    { code: "const { title } = entry.message;" },
    { code: "const shown = String(count);" },
    { code: "const shown = error instanceof CookoutError;" },
    { code: 'throw new Error("A view that reads the board store is drawn inside Authors.");' },
  ],
});
