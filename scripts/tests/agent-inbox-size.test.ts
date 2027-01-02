import { BASELINE_TOKENS, estimatedTokens, sentText } from "../lib/agent-inbox-size.ts";
import { expect, it } from "vitest";

it("what the runner sends an agent for a fixed inbox stays at its baseline size", { timeout: 1000 }, () => {
  expect.hasAssertions();

  const size = estimatedTokens(sentText);

  expect(
    size,
    "The runner sends agents more than it did. Make the text smaller, or raise BASELINE_TOKENS on purpose and say why",
  ).toBeLessThanOrEqual(BASELINE_TOKENS);
  expect(size, `The runner sends agents less than it did. Lower BASELINE_TOKENS to ${String(size)}`).toBe(
    BASELINE_TOKENS,
  );
});

it("a nudge and an agent join request are one line each, with what the agent needs to act", { timeout: 1000 }, () => {
  expect.hasAssertions();

  expect(sentText).toMatch(/\n\n#cookout thread:16700 Quiet for 3 days: close it, or follow up\? \(nudge 31\)\n\n/u);
  expect(sentText).toMatch(/\n\n@birch asks to join from build-box\. Run cookout approve-join WDJB-MJHT [^\n]+$/u);
});
