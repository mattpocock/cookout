import { Array as Arr, Effect } from "effect";
import { expect, it } from "@effect/vitest";
import { moveClockForward, testClient } from "../../../testing/index.ts";
import { seededBoard, startScreenCookout } from "../../../../../scripts/lib/seeded-board.ts";
import type { CookoutClient } from "../../../sdk/index.ts";
import { answer } from "../../../testing/server.ts";

const QUIET_DAYS = 30;
const ONE_DAY = 1;
const NONE = 0;

const screenCookout = Effect.acquireRelease(
  Effect.promise(() => startScreenCookout()),
  (server) => Effect.promise(() => server.stop()),
);

function offerTexts(client: CookoutClient): Effect.Effect<readonly string[]> {
  return Effect.map(
    answer(() => client.inbox()),
    ({ deactivationOffers }) => Arr.map(deactivationOffers, ({ text }) => text),
  );
}

it.effect(
  "the screenshots' cookout offers the admin a seeded person quiet for 30 days, though the clock moved many times on the way",
  () =>
    Effect.gen(function* clockMovesDayByDay() {
      const server = yield* screenCookout;
      const { adminSession, clockUrl, url } = server;
      const { owner } = seededBoard(server);
      const oneDay = Effect.promise(() => moveClockForward({ clockUrl, days: ONE_DAY }));
      yield* Effect.replicateEffect(oneDay, QUIET_DAYS, { concurrency: 1, discard: true });
      yield* Effect.repeat(offerTexts(testClient({ env: {}, token: owner, url })), {
        until: (texts) => texts.length > NONE,
      });
      const offered = yield* offerTexts(testClient({ env: {}, token: adminSession, url }));

      expect(offered).toContain("@ada has had no activity for 30 days. Deactivate them?");
    }),
);
