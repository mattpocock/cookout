import type {
  AssetStoreAttachment,
  AssetStoreAvatar,
  AssetStoreChannelUsage,
  AssetStoreCheckResponse,
  AssetStoreObject,
  AssetStoreTotal,
  AssetStoreUsageResponse,
} from "../../../asset-store/index.ts";
import { fields, shown, table } from "./text-shapes.ts";
import { Array as Arr } from "effect";
import type { Column } from "./text-shapes.ts";

const channelColumns: readonly Column<AssetStoreChannelUsage>[] = [
  { cell: ({ channel }) => `#${channel}`, header: "CHANNEL" },
  { cell: ({ count }) => String(count), header: "FILES" },
  { cell: ({ size }) => String(size), header: "BYTES" },
];

function bytesText(size: number): string {
  return `${String(size)} bytes`;
}

function attachmentLine({ channel, id, message, name, size }: AssetStoreAttachment): string {
  return `  ${name} (${id}), ${bytesText(size)}, msg ${String(message)} in #${channel}`;
}

function avatarLine({ id, identity }: AssetStoreAvatar): string {
  return `  avatar ${id} of @${identity}`;
}

function objectLine({ key, size }: AssetStoreObject): string {
  return `  ${key}, ${bytesText(size)}`;
}

function checkText({ missing, unreferenced }: AssetStoreCheckResponse): string {
  return Arr.join(
    [
      `Missing from the asset store: ${String(missing.count)}`,
      ...Arr.map(missing.attachments, attachmentLine),
      ...Arr.map(missing.avatars, avatarLine),
      `In the asset store but unreferenced: ${String(unreferenced.count)}`,
      ...Arr.map(unreferenced.attachments, attachmentLine),
      ...Arr.map(unreferenced.others, objectLine),
    ],
    "\n",
  );
}

function totalText({ count, size }: AssetStoreTotal): string {
  return `${String(count)} files, ${bytesText(size)}`;
}

function usageText({ avatars, channels, largest, total, unreferenced }: AssetStoreUsageResponse): string {
  const totals = fields([
    ["Total", shown(totalText(total))],
    ["Avatars", shown(totalText(avatars))],
    ["Unreferenced", shown(totalText(unreferenced))],
  ]);
  const byChannel = table<AssetStoreChannelUsage>({
    columns: channelColumns,
    empty: "No channel has attachments.",
    rows: channels,
  });
  return Arr.join([totals, "", byChannel, "", "Largest attachments:", ...Arr.map(largest, attachmentLine)], "\n");
}

export { checkText, usageText };
