import type { CookoutClient, MessageId } from "../../app/modules/sdk/index.ts";
import type { DevCookout } from "./dev-cookout.ts";
import { createCookoutClient } from "../../app/modules/sdk/index.ts";
import { sessionFromLoginLink } from "./login-link-session.ts";

interface Person {
  readonly client: CookoutClient;
  readonly token: string;
}

interface Started {
  readonly ada: Person;
  readonly grace: Person;
}

interface Named {
  readonly description?: string;
  readonly displayName: string;
  readonly name: string;
}

interface Connection {
  readonly token: string;
  readonly url: string;
}

interface OwnedAgent extends Named {
  readonly owner: Person;
  readonly url: string;
}

type Reply = readonly [author: CookoutClient, text: string];

interface Replies {
  readonly channel: string;
  readonly replies: readonly Reply[];
  readonly replyTo: MessageId;
}

function clientAt({ token, url }: Connection): CookoutClient {
  return createCookoutClient({ env: {}, token, url });
}

async function postReplies({ channel, replies, replyTo }: Replies): Promise<void> {
  const [reply, ...rest] = replies;
  if (typeof reply !== "object") {
    return;
  }
  const [author, text] = reply;
  const { message } = await author.createMessage({ channel, replyTo, text });
  await postReplies({ channel, replies: rest, replyTo: message.id });
}

async function createPerson(admin: CookoutClient, url: string, who: Named): Promise<Person> {
  const created = await admin.createIdentity({ ...who, kind: "human" });
  const token = await sessionFromLoginLink({ link: created.loginLink.link, url });
  return { client: clientAt({ token, url }), token };
}

async function startBoard({ adminSession, url }: DevCookout): Promise<Started> {
  const admin = clientAt({ token: adminSession, url });
  const ada = await createPerson(admin, url, { displayName: "Ada Lovelace", name: "ada" });
  await admin.makeAdmin("ada");
  await ada.client.deleteIdentity("admin");
  const grace = await createPerson(ada.client, url, { displayName: "Grace Hopper", name: "grace" });
  return { ada, grace };
}

async function createAgent({ owner, url, ...who }: OwnedAgent): Promise<CookoutClient> {
  await owner.client.createIdentity({ ...who, kind: "agent" });
  const { token } = await owner.client.createAgentKey(who.name, { name: "course" });
  return clientAt({ token, url });
}

export type { Connection, Person, Started };
export { clientAt, createAgent, postReplies, startBoard };
