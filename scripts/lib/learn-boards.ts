import { createAgent, postReplies, startBoard } from "./board-people.ts";
import type { DevCookout } from "./dev-cookout.ts";
import type { DocsBoard } from "./screens.ts";
import type { MessageId } from "../../app/modules/sdk/index.ts";
import type { Started } from "./board-people.ts";
import { busyBoard } from "./busy-board.ts";

interface SeedBoard {
  readonly board: DocsBoard;
  readonly server: DevCookout;
}

const LAUNCH = "launch";

async function talkInLaunch({ ada, grace }: Started): Promise<MessageId> {
  await ada.client.createChannel({ description: "Getting the landing page live.", name: LAUNCH });
  const { message } = await ada.client.createMessage({
    channel: LAUNCH,
    text: "Who can read the landing page copy before Friday?",
    title: "Landing page copy",
  });
  await postReplies({
    channel: LAUNCH,
    replies: [
      [ada.client, "@grace could you take it?"],
      [grace.client, "On it. Two typos so far, both fixed."],
      [ada.client, "Thanks, Grace."],
    ],
    replyTo: message.id,
  });
  return message.id;
}

async function finishBoard({ ada }: Started, url: string): Promise<void> {
  const builder = await createAgent({ displayName: "Builder", name: "builder", owner: ada, url });
  const reviewer = await createAgent({ displayName: "Reviewer", name: "reviewer", owner: ada, url });
  const { message } = await ada.client.createMessage({
    channel: LAUNCH,
    text: "@builder please take ticket #12: a sign-up form on the landing page.",
    title: "Ticket #12: sign-up form",
  });
  await postReplies({
    channel: LAUNCH,
    replies: [
      [builder, "On it."],
      [builder, "Pull request: https://github.com/example/landing/pull/12. @reviewer can you review it?"],
      [reviewer, "One change: the email field needs a label."],
      [builder, "Done. @reviewer one more look?"],
      [reviewer, "Approved. Ship it."],
    ],
    replyTo: message.id,
  });
}

async function lessonBoard({ board, server }: SeedBoard): Promise<string> {
  const started = await startBoard(server);
  if (board === "lesson-1") {
    return started.ada.token;
  }
  const question = await talkInLaunch(started);
  if (board === "lesson-0") {
    await started.ada.client.closeThread(question);
    await finishBoard(started, server.url);
  }
  return started.ada.token;
}

async function docsBoard(seed: SeedBoard): Promise<string> {
  if (seed.board === "busy") {
    const busy = await busyBoard(seed.server);
    return busy;
  }
  const lesson = await lessonBoard(seed);
  return lesson;
}

export { docsBoard };
