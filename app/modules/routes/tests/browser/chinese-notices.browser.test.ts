import type { ClockFixtures, ClockOptions, OwnCookout } from "./clock.ts";
import type { Locator, Page } from "@playwright/test";
import { test as base, expect } from "@playwright/test";
import type { Aide } from "./aides.ts";
import { aideOn } from "./aides.ts";
import { clockFixtures } from "./clock.ts";
import { inPane } from "./regions.ts";
import { logIn } from "./login.ts";
import { probeFixtures } from "./probe.ts";
import { unique } from "./names.ts";

const test = base.extend(probeFixtures).extend<ClockFixtures & ClockOptions>(clockFixtures);

const QUIET_DAYS = 3;
const OFFER_DAYS = 30;
const DAYS_TO_DEACTIVATION = 60;

function forYou(page: Page): Locator {
  return inPane(page).getByRole("list", { exact: true, name: "与你相关" });
}

interface Setting {
  readonly cookout: OwnCookout;
  readonly page: Page;
  readonly prefix: string;
}

async function quietInbox({ cookout, page, prefix }: Setting): Promise<Aide> {
  const aide = await aideOn({ cookout, prefix });
  await cookout.admin.createChannel({ name: prefix });
  await aide.owner.createMessage({ channel: prefix, text: "Who owns the release notes?" });
  await cookout.daysPass(QUIET_DAYS);
  await logIn({ page, token: aide.token, url: "/#/inbox" });
  return aide;
}

test.use({ locale: "zh-CN" });

test("a nudge, then a deactivation offer, then the deactivated agent, in Chinese", async ({ ownCookout, page }) => {
  const aide = await quietInbox({ cookout: ownCookout, page, prefix: unique("browser-chinese-notices") });

  await expect(forYou(page)).toContainText("已沉寂 3 天：要关闭，还是继续跟进？");

  await ownCookout.daysPass(OFFER_DAYS - QUIET_DAYS);

  await expect(forYou(page)).toContainText(`@${aide.name} 已 30 天没有动态。要停用它吗？`);

  await ownCookout.daysPass(DAYS_TO_DEACTIVATION);

  await expect(forYou(page)).toContainText(`@${aide.name} 已连续 90 天没有动态，因此已被停用。`);
});
