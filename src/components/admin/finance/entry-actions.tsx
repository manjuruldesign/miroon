"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { useRouter } from "next/navigation";
import { Button, LinkButton } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Edit2, Refresh2, Trash} from "@/lib/iconsax";
import { deleteDraft, reverseEntry } from "@/lib/finance/actions";

function Modal({ title, children, onClose, footer }: { title: string; children: React.ReactNode; onClose: () => void; footer: React.ReactNode }) {
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-[520px] flex-col gap-[var(--spacing-lg)] overflow-y-auto rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[length:var(--text-lg)] font-medium">{title}</h2>
          <XClose onClick={onClose} />
        </div>
        {children}
        <div className="flex justify-end gap-2">{footer}</div>
      </div>
    </div>
  );
}

export function EntryActions({
  id,
  status,
  canReverse,
  label,
}: {
  id: string;
  status: "draft" | "posted";
  canReverse: boolean;
  label: string;
}) {
  const router = useRouter();
  const [dialog, setDialog] = React.useState<"reverse" | "delete" | null>(null);
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();
  const close = React.useCallback(() => {
    setDialog(null);
    setError(null);
  }, []);

  return (
    <>
      {status === "draft" ? (
        <>
          <Button variant="secondary" size="small" onClick={() => setDialog("delete")}>
            <Trash size={18} color="currentColor" />
            Delete draft
          </Button>
          <LinkButton href={`/admin/finance/transactions/${id}/edit`} size="small">
            <Edit2 size={18} color="currentColor" />
            Edit and post
          </LinkButton>
        </>
      ) : canReverse ? (
        <Button variant="secondary" size="small" onClick={() => setDialog("reverse")}>
          <Refresh2 size={18} color="currentColor" />
          Reverse
        </Button>
      ) : null}

      {dialog === "reverse" ? (
        <Modal
          title={`Reverse ${label}?`}
          onClose={close}
          footer={
            <>
              <Button variant="secondary" size="small" onClick={close}>
                Cancel
              </Button>
              <Button
                size="small"
                disabled={pending || !reason.trim()}
                onClick={() =>
                  start(async () => {
                    const r = await reverseEntry(id, reason);
                    if (!r.success) return setError(r.error);
                    router.push(`/admin/finance/transactions/${r.data?.id}`);
                    router.refresh();
                  })
                }
              >
                {pending ? "Reversing…" : "Reverse transaction"}
              </Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            Posts an opposite entry dated today. The original stays, marked reversed.
          </p>
          {error ? <Alert status="error" size="large" title="Couldn't reverse" description={error} /> : null}
          <Textarea label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={3} placeholder="e.g. Entered twice" />
        </Modal>
      ) : null}

      {dialog === "delete" ? (
        <Modal
          title="Delete this draft?"
          onClose={close}
          footer={
            <>
              <Button variant="secondary" size="small" onClick={close}>
                Keep draft
              </Button>
              <Button
                variant="destructive"
                size="small"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const r = await deleteDraft(id);
                    if (!r.success) return setError(r.error);
                    router.push("/admin/finance/transactions");
                    router.refresh();
                  })
                }
              >
                {pending ? "Deleting…" : "Delete draft"}
              </Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Drafts don&apos;t affect reports.</p>
          {error ? <Alert status="error" size="large" title="Couldn't delete" description={error} /> : null}
        </Modal>
      ) : null}
    </>
  );
}
