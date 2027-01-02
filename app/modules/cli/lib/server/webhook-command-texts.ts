import type {
  CallCommandResponse,
  CommandWithSecretResponse,
  ListCommandsResponse,
  WebhookCommand,
} from "../../../webhook-commands/index.ts";
import { table } from "./text-shapes.ts";

function urlOf(command: WebhookCommand): string {
  if ("url" in command) {
    return command.url;
  }
  return "built in";
}

function commandsText({ commands }: ListCommandsResponse): string {
  return table<WebhookCommand>({
    columns: [
      { cell: ({ name }) => `/${name}`, header: "COMMAND" },
      { cell: urlOf, header: "URL" },
      { cell: ({ handler }) => `@${handler}`, header: "HANDLER" },
      { cell: ({ description = "" }) => description, header: "DESCRIPTION" },
    ],
    empty: "No Webhook commands.",
    rows: commands,
  });
}

function withSecretText(done: string): (made: CommandWithSecretResponse) => string {
  return ({ command, secret }) => `${done} /${command.name}. Its secret, shown this once, for its handler: ${secret}`;
}

function calledText({ messageId, threadId }: CallCommandResponse): string {
  return `Called in msg ${String(messageId)}. The handler replies in thread ${String(threadId)}.`;
}

export { calledText, commandsText, withSecretText };
