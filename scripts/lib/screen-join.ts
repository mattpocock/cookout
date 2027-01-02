import { field, text } from "./json.ts";
import type { Page } from "@playwright/test";
import { agentJoinRequestsPath } from "../../app/modules/agent-sessions/index.ts";

interface JoinCode {
  readonly code: string | null;
  readonly page: Page;
}

const ASKED = { as: "triage-agent", host: "dev-box" };

async function withJoinCode({ code, page }: JoinCode): Promise<void> {
  if (code === null) {
    return;
  }
  const answer = await page.request.post(agentJoinRequestsPath, { data: ASKED });
  const started: unknown = await answer.json();
  const userCode = text(field(started, "userCode"));
  if (typeof userCode !== "string") {
    throw new TypeError("the board started no agent join request");
  }
  await page.route(`**${agentJoinRequestsPath}/${code}`, async (route) => {
    const response = await page.request.get(`${agentJoinRequestsPath}/${userCode}`);
    const body = await response.text();
    await route.fulfill({ body: body.replaceAll(userCode, code), response });
  });
}

export { withJoinCode };
