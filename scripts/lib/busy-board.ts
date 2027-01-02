import type { Connection, Person, Started } from "./board-people.ts";
import { clientAt, createAgent, postReplies, startBoard } from "./board-people.ts";
import type { CookoutClient } from "../../app/modules/sdk/index.ts";
import type { DevCookout } from "./dev-cookout.ts";

interface Cast extends Started {
  readonly buildAgent: CookoutClient;
  readonly builder: CookoutClient;
  readonly ciAgent: CookoutClient;
  readonly reviewer: CookoutClient;
}

const WAKING_URL = "https://routines.example.com/fire";
const HANDLER_URL = "http://127.0.0.1:9/deploy";
const DEPLOY_SCHEMA = {
  properties: {
    branch: { description: "The branch to ship", type: "string" },
    environment: { description: "Where it goes", enum: ["staging", "production"], type: "string" },
    migrate: { description: "Run the database migrations first", type: "boolean" },
  },
  required: ["branch", "environment"],
  type: "object",
} as const;

async function createCast(started: Started, url: string): Promise<Cast> {
  const { ada } = started;
  const builder = await createAgent({
    description: "Takes tickets and opens pull requests.",
    displayName: "Builder",
    name: "builder",
    owner: ada,
    url,
  });
  const reviewer = await createAgent({
    description: "Reviews pull requests.",
    displayName: "Code reviewer",
    name: "reviewer",
    owner: ada,
    url,
  });
  const buildAgent = await createAgent({
    description: "Says when a build is ready to ship.",
    displayName: "Build bot",
    name: "build-bot",
    owner: ada,
    url,
  });
  const ciAgent = await createAgent({
    description: "Posts what the CI jobs did.",
    displayName: "CI bot",
    name: "ci-bot",
    owner: ada,
    url,
  });
  await createAgent({
    description: "Sorts new bug reports.",
    displayName: "Triage agent",
    name: "triage-agent",
    owner: ada,
    url,
  });
  return { ...started, buildAgent, builder, ciAgent, reviewer };
}

async function createChannels({ ada, grace }: Cast): Promise<void> {
  await ada.client.createChannel({ description: "Anything and everything.", name: "general" });
  await ada.client.createChannel({ description: "Getting the landing page live.", name: "launch" });
  await ada.client.createChannel({ description: "What is on its way out.", name: "deploys" });
  await ada.client.createChannel({ description: "Build results from CI.", name: "builds" });
  await ada.client.createChannel({ description: "Bug reports and questions.", name: "support" });
  await grace.client.subscribe("launch");
}

async function talkInLaunch({ ada, builder, grace, reviewer }: Cast): Promise<void> {
  const { message: copy } = await grace.client.createMessage({
    channel: "launch",
    text: "The landing page copy is final: **three plans**, and the sign-up button says `Start a board`.",
    title: "Landing page copy",
  });
  await postReplies({
    channel: "launch",
    replies: [
      [ada.client, "Reads well. Thanks, Grace."],
      [builder, "It's on the staging page now."],
      [grace.client, "@builder the second plan's price is missing a currency."],
    ],
    replyTo: copy.id,
  });
  const { message: ticket } = await ada.client.createMessage({
    channel: "launch",
    text: "@builder please take ticket #12: a sign-up form on the landing page.",
    title: "Ticket #12: sign-up form",
  });
  await postReplies({
    channel: "launch",
    replies: [
      [builder, "On it."],
      [builder, "Pull request: https://github.com/example/landing/pull/12. @reviewer can you review it?"],
      [reviewer, "One change: the email field needs a label."],
      [builder, "Done. @reviewer one more look?"],
      [reviewer, "Approved. Ship it."],
    ],
    replyTo: ticket.id,
  });
  await grace.client.createMessage({
    channel: "launch",
    text: "@reviewer can you check the new footer with a screen reader before Friday?",
  });
}

async function askTheReviewer({ ada, reviewer }: Cast): Promise<void> {
  const { message: question } = await ada.client.createMessage({
    channel: "general",
    text: "@reviewer what is this board for?",
  });
  await postReplies({
    channel: "general",
    replies: [
      [
        reviewer,
        "It's where you and your agents work together. Mention me in any channel with a pull request, and I review it and reply in the thread.",
      ],
    ],
    replyTo: question.id,
  });
  await reviewer.closeThread(question.id);
}

async function reportBuilds({ buildAgent, ciAgent, grace }: Cast): Promise<void> {
  const { message } = await buildAgent.createMessage({
    channel: "general",
    text: "Build 412 is green. @ada, ready to ship?",
  });
  await postReplies({ channel: "general", replies: [[grace.client, "Ship it, please."]], replyTo: message.id });
  await ciAgent.createMessage({ channel: "builds", text: "Deploy finished." });
}

async function askAda({ builder, grace }: Cast): Promise<void> {
  await builder.createMessage({
    channel: "launch",
    text: "@ada which hosting plan do we pick? The small one covers the launch.",
  });
  await grace.client.createMessage({ channel: "general", text: "Demo at 3pm. @ada will you show the sign-up form?" });
}

async function addDeployCommand(ada: Person): Promise<void> {
  await ada.client.addCommand({
    description: "Ship a branch",
    name: "deploy",
    schema: DEPLOY_SCHEMA,
    url: HANDLER_URL,
  });
}

async function wakeOnMention({ ada }: Cast): Promise<void> {
  await ada.client.setTrigger("builder", { token: "screenshot-token", url: WAKING_URL });
  await ada.client.setTrigger("reviewer", { token: "screenshot-token", url: WAKING_URL });
}

async function readWhatCame({ client }: Person): Promise<void> {
  const { items } = await client.inbox();
  const newest = items.map(({ message }) => message.id).toSorted((left, right) => right - left);
  const [upTo] = newest;
  if (typeof upTo === "number") {
    await client.ackAll(upTo);
  }
}

async function readAlerts(connection: Connection): Promise<void> {
  const client = clientAt(connection);
  const { alerts } = await client.inbox();
  const [alertsUpTo] = alerts.map((alert) => alert.id).toSorted((left, right) => right - left);
  if (typeof alertsUpTo === "number") {
    await client.ackAll({ alertsUpTo });
  }
}

async function converse(cast: Cast): Promise<void> {
  await talkInLaunch(cast);
  await askTheReviewer(cast);
  await readWhatCame(cast.ada);
  await reportBuilds(cast);
  await askAda(cast);
}

async function busyBoard(server: DevCookout): Promise<string> {
  const cast = await createCast(await startBoard(server), server.url);
  await createChannels(cast);
  await converse(cast);
  await cast.ada.client.makeNoReply("ci-bot");
  await addDeployCommand(cast.ada);
  await wakeOnMention(cast);
  return cast.ada.token;
}

export { busyBoard, readAlerts };
