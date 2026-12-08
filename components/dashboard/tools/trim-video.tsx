"use client";

import { useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { formatDuration } from "@/components/dashboard/tools/video-processor";
import { VideoToolShell } from "@/components/dashboard/tools/video-tool-shell";

export function TrimVideoTool() {
  const [startSec, setStartSec] = useState("0");
  const [endSec, setEndSec] = useState("10");

  return (
    <VideoToolShell
      actionLabel="Trim & Export"
      outputSuffix="trimmed"
      emptyHint="Upload a video to set your start and end timestamps."
      onVideoLoaded={(v) => {
        setStartSec("0");
        setEndSec(v.meta.duration.toFixed(1));
      }}
      renderControls={(v) => {
        const s = Math.max(0, Number.parseFloat(startSec) || 0);
        const e = Math.min(v.meta.duration, Math.max(s + 0.2, Number.parseFloat(endSec) || v.meta.duration));
        return (
          <>
            <div className="grid grid-cols-2 gap-3">
              <TextInput
                label="Start (seconds)"
                inputMode="decimal"
                value={startSec}
                onChange={setStartSec}
              />
              <TextInput
                label="End (seconds)"
                inputMode="decimal"
                value={endSec}
                onChange={setEndSec}
              />
            </div>
            <Text type="supporting" color="secondary">
              Clip length: {formatDuration(e - s)} (total {formatDuration(v.meta.duration)})
            </Text>
          </>
        );
      }}
      buildOptions={(v) => {
        const s = Math.max(0, Number.parseFloat(startSec) || 0);
        const e = Math.min(v.meta.duration, Math.max(s + 0.2, Number.parseFloat(endSec) || v.meta.duration));
        return {
          startSec: s,
          endSec: e,
          targetWidth: v.meta.width,
          targetHeight: v.meta.height,
        };
      }}
    />
  );
}

