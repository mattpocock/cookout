import { BASELINE_TOKENS, estimatedTokens, sentText } from "./lib/agent-inbox-size.ts";

console.log(sentText);
console.log(`${String(estimatedTokens(sentText))} estimated tokens, baseline ${String(BASELINE_TOKENS)}`);
