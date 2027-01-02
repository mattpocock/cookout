import type { ServerText } from "../../sdk/index.ts";
import { sentTextOf } from "../../text/index.ts";

interface Named {
  readonly where: string;
  readonly whereText?: ServerText | undefined;
}

function deviceName({ where, whereText: text }: Named): string {
  return sentTextOf({ english: where, text });
}

export { deviceName };
