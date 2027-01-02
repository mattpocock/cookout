import type { Locator, Page } from "@playwright/test";
import { adminClient, newIdentity } from "./people.ts";
import { test as base, expect } from "@playwright/test";
import type { Aide } from "./aides.ts";
import { aideOn } from "./aides.ts";
import { inPane } from "./regions.ts";
import { logIn } from "./login.ts";
import { probeFixtures } from "./probe.ts";
import { unique } from "./names.ts";

const TOO_MANY = 11;
const TITLE_CALLS = "**/v1/messages/*/title";
const CLOSED_URL = "https://127.0.0.1:1/fire";

const test = base.extend(probeFixtures);

async function aideMentionedUnreached(prefix: string): Promise<Aide> {
  const aide = await aideOn({ cookout: { admin: adminClient(), newIdentity }, prefix });
  await adminClient().createChannel({ name: prefix });
  const headers = ["x-key", "x-team"].map((name) => ({ name, value: "docs" }));
  await aide.owner.setTrigger(aide.name, { headers, token: "routine-secret", url: CLOSED_URL });
  await aide.owner.createMessage({ channel: prefix, text: `@${aide.name} wake up` });
  return aide;
}

async function titlingOwnThread(page: Page, channel: string): Promise<Locator> {
  await adminClient().createChannel({ name: channel });
  const { client, token } = await newIdentity({ kind: "human", name: `${channel}-ann` });
  const { message } = await client.createMessage({ channel, text: "Deploy at noon?" });
  await logIn({ page, token, url: `/#/channels/${channel}/threads/${String(message.id)}` });
  const thread = page.getByRole("complementary", { exact: true, name: "话题" });
  await thread.getByRole("button", { exact: true, name: "添加标题" }).click();
  return thread.getByRole("form", { exact: true, name: "话题标题" });
}

test.use({ locale: "zh-CN" });

test("a refusal says why in Chinese", async ({ page }) => {
  const channel = unique("browser-chinese-refusal");
  await adminClient().createChannel({ name: channel });
  const { token } = await newIdentity({ kind: "human", name: `${channel}-ann` });
  await logIn({ page, token });
  const sidebar = page.getByRole("navigation", { exact: true, name: "侧边栏" });
  await sidebar.getByRole("button", { exact: true, name: "新建频道" }).click();
  const form = page.getByRole("form", { exact: true, name: "新建频道" });
  await form.getByRole("textbox", { exact: true, name: "名称" }).fill(channel);
  await form.getByRole("button", { exact: true, name: "创建" }).click();

  await expect(form).toContainText(`无法创建频道（channel_exists）：频道 ${channel} 已存在。`);
});

test("a call that gets no answer, and one that isn't in a valid form, say why in Chinese", async ({ page }) => {
  const form = await titlingOwnThread(page, unique("browser-chinese-errors"));
  const box = form.getByRole("textbox", { exact: true, name: "标题" });
  await box.fill("Deploy");
  await page.route(TITLE_CALLS, async (route) => {
    await route.abort();
  });
  await box.press("Enter");

  await expect(form.getByRole("alert")).toContainText("未收到讨论板的响应。请检查网络连接，然后重试。");

  await page.route(TITLE_CALLS, async (route) => {
    await route.continue({ postData: JSON.stringify({ title: TOO_MANY }) });
  });
  await box.press("Enter");

  await expect(form.getByRole("alert")).toContainText("title 的值无效。");
});

test("a device is named in Chinese in the sessions and in its login alert", async ({ page }) => {
  const { token } = await newIdentity({ kind: "human", name: unique("browser-chinese-device") });
  await logIn({ page, token, url: "/#/settings/session" });

  await expect(
    inPane(page).getByRole("button", { exact: true, name: "Windows 上的 Chrome 的操作" }).first(),
  ).toBeVisible();

  await page.goto("/#/inbox");

  await expect(inPane(page)).toContainText("新登录：Windows 上的 Chrome、127.0.0.1、");
});

test("too many files say the limit in Chinese", async ({ page }) => {
  const channel = unique("browser-chinese-files");
  await adminClient().createChannel({ name: channel });
  const { token } = await newIdentity({ kind: "human", name: `${channel}-ann` });
  await logIn({ page, token, url: `/#/channels/${channel}` });
  const files = Array.from({ length: TOO_MANY }, (_each, at) => ({
    buffer: Buffer.from("the logs"),
    mimeType: "text/plain",
    name: `log-${String(at)}.txt`,
  }));
  const chooser = page.waitForEvent("filechooser");
  await inPane(page).getByRole("button", { exact: true, name: "添加文件" }).click();
  const opened = await chooser;
  await opened.setFiles(files);

  await expect(inPane(page).getByRole("alert")).toHaveText(
    "无法添加 log-10.txt（too_many_attachments）：一条消息最多可以有 10 个附件。",
  );
});

test("a trigger URL that gave no answer says so in Chinese, on the profile and in the alert", async ({ page }) => {
  const prefix = unique("browser-chinese-trigger");
  const aide = await aideMentionedUnreached(prefix);
  await logIn({ page, token: aide.token, url: `/#/inbox?profile=${aide.name}` });
  const profile = page.getByRole("complementary", { exact: true, name: "资料" });

  await expect(profile).toContainText("上次调用失败：无法连接到触发 URL，");
  await expect(profile).toContainText("发送标头：x-key、x-team");
  await expect(inPane(page).getByRole("list", { exact: true, name: "提醒" })).toContainText(
    "的响应为 无法连接到触发 URL",
  );
});
