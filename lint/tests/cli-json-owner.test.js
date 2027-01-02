import { cliJsonOwner } from "../rules/cli-json-owner.js";
import { ruleTester } from "./rule-tester.js";

const errors = [{ messageId: "json" }];

ruleTester.run("cli-json-owner", cliJsonOwner, {
  invalid: [
    { code: "printText(JSON.stringify(value));", errors },
    { code: 'printText(JSON["stringify"](value));', errors },
    { code: "printText(globalThis.JSON.stringify(value));", errors },
    { code: "Arr.map(values, JSON.stringify);", errors },
    { code: "const { stringify } = JSON;", errors },
    { code: "const { stringify: toJson } = JSON;", errors },
    { code: 'import { printJsonLine } from "./output-lines.ts";', errors },
    { code: 'import { printPrettyJson as print } from "./output-lines.ts";', errors },
    { code: 'import { printStderrJsonLine } from "./output-lines.ts";', errors },
    { code: 'import * as lines from "./output-lines.ts"; lines.printJsonLine(value);', errors },
  ],
  valid: [
    { code: "answered({ effect, text });" },
    { code: "printLine({ line, text });" },
    { code: 'import { printText } from "./output-lines.ts";' },
    { code: "const value = JSON.parse(text);" },
    { code: "const { parse } = JSON;" },
    { code: "const { stringify } = yaml;" },
    { code: "let value;" },
    { code: "yaml.stringify(value);" },
  ],
});
