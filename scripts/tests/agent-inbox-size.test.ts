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
