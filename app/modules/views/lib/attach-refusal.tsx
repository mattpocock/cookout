import { serverTextOf, textOf } from "../../text/index.ts";
import { Alert } from "../../design-system/content.tsx";
import type { PendingAttachments } from "../../composer/index.ts";
import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";

interface AttachRefusalProps {
  readonly attachments: PendingAttachments;
}

export function AttachRefusal(props: AttachRefusalProps): ReactNode {
  const { attachments } = props;
  const { refusal } = useSyncExternalStore(attachments.subscribe, attachments.snapshot);
  if (refusal === null) {
    return null;
  }
  const message = serverTextOf(refusal.messageText);
  return <Alert>{textOf("attachRefusal.couldntAttach", { code: refusal.code, message, name: refusal.name })}</Alert>;
}
