import type { InboxAlert, OfflineAlertId, PublicId, Refusal } from "../../sdk/index.ts";
import { AlertReadButton } from "./alert-read-button.tsx";
import { AlertRow } from "./alert-row.tsx";
import type { ReactNode } from "react";

interface UnreadAlertRowProps {
  readonly alert: InboxAlert;
  readonly onMarkRead: (id: OfflineAlertId) => void;
  readonly onRevoke: (session: PublicId) => void;
  readonly onUpdate: () => void;
  readonly updateRefusal: Refusal | null;
}

export function UnreadAlertRow(props: UnreadAlertRowProps): ReactNode {
  return (
    <AlertRow
      alert={props.alert}
      onRevoke={props.onRevoke}
      onUpdate={props.onUpdate}
      updateRefusal={props.updateRefusal}
    >
      <AlertReadButton id={props.alert.id} onMarkRead={props.onMarkRead} />
    </AlertRow>
  );
}
