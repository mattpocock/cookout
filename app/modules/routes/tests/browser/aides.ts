import type { CookoutClient, IdentityName } from "../../../sdk/index.ts";
import type { OwnCookout } from "./clock.ts";
import { createTestAgent } from "../../../testing/index.ts";

interface Aide {
  readonly name: IdentityName;
  readonly owner: CookoutClient;
  readonly token: string;
}

interface Placed {
  readonly cookout: Pick<OwnCookout, "admin" | "newIdentity">;
  readonly prefix: string;
}

async function aideOn({ cookout, prefix }: Placed): Promise<Aide> {
  const ownerName = `${prefix}-owner`;
  const owner = await cookout.newIdentity({ kind: "human", name: ownerName });
  const { identity } = await createTestAgent({
    by: cookout.admin,
    keyBy: owner.client,
    name: `${prefix}-aide`,
    owner: ownerName,
  });
  return { name: identity.name, owner: owner.client, token: owner.token };
}

export { type Aide, aideOn };
