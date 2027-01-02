import type { CookoutClient, InboxAlert, UpdateAlert, UpdateAlertRelease } from "../../sdk/index.ts";
import { englishOf, serverText } from "../../text/server-text.ts";
import { expect, it, vi } from "vitest";
import { fireEvent, waitFor, within } from "@testing-library/react";
import { CookoutError } from "../../sdk/index.ts";
import type { LanguageStore } from "../../layout/index.ts";
import { browserLanguage } from "./browser-language.ts";
import { inPane } from "./regions.ts";
import { newIdentity } from "./identities.ts";
import { openAt } from "./render.tsx";
import { watched } from "./watched.ts";

const ALERT_ID = 900_001;
const ONE_PRESS = 1;
const POSTGRES_BACKUP_WARNING =
  "This board keeps its data in Postgres, which it can't back up: take your own backup of the database first.";

function isUpdateAlert(value: unknown): value is UpdateAlert {
  return typeof value === "object" && value !== null && "update" in value;
}

function updateAlert(
  database: UpdateAlertRelease["database"],
  more: Partial<Pick<UpdateAlertRelease, "failed" | "inPlace">> = {},
): UpdateAlert {
  const alert: unknown = {
    id: ALERT_ID,
    raisedAt: "2026-01-01T00:00:00.000Z",
    read: false,
    update: {
      command: "npm i -g @ai-hero/cookout@0.24.0",
      database,
      inPlace: false,
      ...more,
      running: "0.23.5",
      track: "latest",
      version: "0.24.0",
      whatsNew: "https://github.com/mattpocock/cookout/blob/main/CHANGELOG.md#0240",
    },
  };
  if (!isUpdateAlert(alert)) {
    throw new Error("Not an update alert");
  }
  return alert;
}

function withUpdate(owner: CookoutClient, alert: InboxAlert): CookoutClient {
  return {
    ...owner,
    inbox: async () => {
      const inbox = await owner.inbox();
      return { ...inbox, alerts: [...inbox.alerts, alert] };
    },
  };
}

interface Shown {
  readonly text: boolean;
  readonly button: boolean;
  readonly command: boolean;
  readonly whatsNew: string | null;
  readonly warning: boolean;
}

async function shownUpdate(owner: CookoutClient, alert: InboxAlert): Promise<Shown> {
  const { live, stream } = watched(owner);
  const unmount = openAt({ client: withUpdate(owner, alert), hash: "#/inbox", live });
  const events = await stream;
  const alerts = within(await inPane().findByRole("list", { name: "Alerts" }));
  const text = await alerts.findByText("cookout 0.24.0 is available (you run 0.23.5)");
  const shown = {
    button: alerts.queryByRole("button", { name: "Update" }) !== null,
    command: alerts.queryByText("Update with npm i -g @ai-hero/cookout@0.24.0", { exact: true }) !== null,
    text: text.isConnected,
    warning: alerts.queryByText(POSTGRES_BACKUP_WARNING, { exact: true }) !== null,
    whatsNew: alerts.getByRole("link", { name: "What's new" }).getAttribute("href"),
  };
  unmount();
  await events.close();
  return shown;
}

it("an update alert says which version is available, links what's new and shows the command that updates", {
  timeout: 5000,
}, async () => {
  expect.hasAssertions();

  const owner = await newIdentity({ kind: "human", name: "web-update-alert" });

  await expect(shownUpdate(owner.client, updateAlert("sqlite"))).resolves.toStrictEqual({
    button: false,
    command: true,
    text: true,
    warning: false,
    whatsNew: "https://github.com/mattpocock/cookout/blob/main/CHANGELOG.md#0240",
  });
});

it("an update alert on a Postgres board warns to take a backup of the database first", { timeout: 5000 }, async () => {
  expect.hasAssertions();

  const owner = await newIdentity({ kind: "human", name: "web-update-postgres" });

  await expect(shownUpdate(owner.client, updateAlert("postgres"))).resolves.toMatchObject({ warning: true });
});

it("an update alert on a board installed with board install shows the Update button, not the command", {
  timeout: 5000,
}, async () => {
  expect.hasAssertions();

  const owner = await newIdentity({ kind: "human", name: "web-update-in-place" });

  await expect(shownUpdate(owner.client, updateAlert("sqlite", { inPlace: true }))).resolves.toMatchObject({
    button: true,
    command: false,
  });
});

function counting(client: CookoutClient, onPress: () => void): CookoutClient {
  return {
    ...client,
    updateBoard: async () => {
      onPress();
      const started = await Promise.resolve({ running: "0.23.5", version: "0.24.0" });
      return started;
    },
  };
}

async function openedInbox(
  client: CookoutClient,
  watching: CookoutClient,
  language: LanguageStore = browserLanguage(),
): Promise<() => Promise<void>> {
  const { live, stream } = watched(watching);
  const unmount = openAt({ client, hash: "#/inbox", language, live });
  const events = await stream;
  return async () => {
    unmount();
    await events.close();
  };
}

async function shownAlerts(): Promise<HTMLElement> {
  const list = await inPane().findByRole("list", { name: "Alerts" });
  return list;
}

it("pressing an update alert's Update button asks the board to update itself", { timeout: 5000 }, async () => {
  expect.hasAssertions();

  const owner = await newIdentity({ kind: "human", name: "web-update-press" });
  let presses = 0;
  const client = counting(withUpdate(owner.client, updateAlert("sqlite", { inPlace: true })), () => {
    presses += ONE_PRESS;
  });
  const close = await openedInbox(client, owner.client);
  fireEvent.click(await within(await shownAlerts()).findByRole("button", { name: "Update" }));
  await waitFor(() => {
    expect(presses).toBe(ONE_PRESS);
  });
  await close();
});

const STARTING = serverText("server.releases.updaterExited", {
  exitCode: 1,
  output: "Unit already exists",
  program: "systemd-run",
});

function refusingUpdate(client: CookoutClient): CookoutClient {
  const refused = new CookoutError({
    code: "update_not_started",
    message: englishOf(STARTING),
    messageText: STARTING,
    status: 503,
  });
  return {
    ...withUpdate(client, updateAlert("sqlite", { inPlace: true })),
    updateBoard: vi.fn<CookoutClient["updateBoard"]>().mockRejectedValue(refused),
  };
}

it("a refused Update press says why on the alert, in the reader's language", { timeout: 5000 }, async () => {
  expect.hasAssertions();

  const { client } = await newIdentity({ kind: "human", name: "web-update-refused" });
  const close = await openedInbox(refusingUpdate(client), client, browserLanguage({ browser: ["zh-CN"] }));
  const alerts = within(await inPane().findByRole("list", { name: "提醒" }));
  fireEvent.click(await alerts.findByRole("button", { name: "更新" }));
  const { textContent } = await alerts.findByRole("alert");
  await close();

  expect(textContent).toBe(
    "无法更新讨论板（update_not_started）：更新未开始：systemd-run 已退出，退出码为 1：Unit already exists。",
  );
});

const failures = [
  {
    failed: "rolled back",
    line: "cookout 0.24.0 didn't come up, so the board went back to 0.23.5 and its data from before the update",
  },
  {
    failed: "migrated",
    line:
      "cookout 0.24.0 didn't come up after changing the database, so the board stays on it: restore the database " +
      "from your own backup",
  },
] as const;

it.each(failures)(
  "a failed update's alert says it $failed, with no Update button",
  { timeout: 5000 },
  async ({ failed, line }) => {
    expect.hasAssertions();

    const owner = await newIdentity({ kind: "human", name: `web-update-${failed.replace(" ", "-")}` });
    const alert = updateAlert("sqlite", { failed, inPlace: true });
    const close = await openedInbox(withUpdate(owner.client, alert), owner.client);
    const alerts = within(await shownAlerts());
    const text = await alerts.findByText(line);
    const shown = { button: alerts.queryByRole("button", { name: "Update" }), shown: text.isConnected };
    await close();

    expect(shown).toStrictEqual({ button: null, shown: true });
  },
);
