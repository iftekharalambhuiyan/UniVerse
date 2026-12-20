"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { REPORT_REASONS } from "@/lib/report-options";

/** Report someone else's post to the admins: a reason and optional details. `path` is the post's API path, e.g. /items/marketplace/<id> or /feed/<id> */
export function ReportButton({ path, title, size = "sm" }: { path: string; title: string; size?: "sm" | "md" }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const send = () => {
    if (isDemo) {
      setOpen(false);
      showToast({ body: "Thanks. The admins will review this post." });
      return;
    }
    setBusy(true);
    api(`${path}/report`, { method: "POST", body: { reason, details } })
      .then(
        () => {
          setOpen(false);
          setDetails("");
          showToast({ body: "Thanks. The admins will review this post." });
        },
        (e) => showToast({ body: (e as Error).message }),
      )
      .finally(() => setBusy(false));
  };

  return (
    <>
      <Button label="Report" size={size} variant="ghost" icon={<Flag className="size-3.5 text-red-500" />} onClick={() => setOpen(true)} />
      <Dialog isOpen={open} onOpenChange={(o) => !o && setOpen(false)} width={440}>
        <DialogHeader title="Report this post" subtitle={title} onOpenChange={() => setOpen(false)} />
        <VStack gap={3}>
          <Text type="supporting" color="secondary">
            The admins see your report with the post. The poster isn&apos;t told who reported it.
          </Text>
          <Selector label="Reason" options={[...REPORT_REASONS]} value={reason} onChange={(v) => setReason(v ?? REPORT_REASONS[0])} />
          <TextArea label="Details (optional)" placeholder="What's wrong with this post?" rows={3} value={details} onChange={setDetails} />
          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="ghost" onClick={() => setOpen(false)} />
            <Button label={busy ? "Sending…" : "Send report"} variant="destructive" isDisabled={busy} onClick={send} />
          </HStack>
        </VStack>
      </Dialog>
    </>
  );
}
