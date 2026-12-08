"use client";

import { useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { Selector } from "@astryxdesign/core/Selector";
import { VideoToolShell } from "@/components/dashboard/tools/video-tool-shell";

type AspectRatio = "1:1" | "9:16" | "4:5" | "16:9";

const RATIOS: Record<AspectRatio, [number, number]> = {
  "1:1": [1, 1],
  "9:16": [9, 16],
  "4:5": [4, 5],
  "16:9": [16, 9],
};

function computeCrop(w: number, h: number, ratio: AspectRatio) {
  const [rw, rh] = RATIOS[ratio];
  const targetRatio = rw / rh;
  const srcRatio = w / h;
  if (srcRatio > targetRatio) {
    const sw = Math.round(h * targetRatio);
    return { sx: Math.round((w - sw) / 2), sy: 0, sw, sh: h };
  }
  const sh = Math.round(w / targetRatio);
  return { sx: 0, sy: Math.round((h - sh) / 2), sw: w, sh };
}

export function CropVideoTool() {
  const [ratio, setRatio] = useState<AspectRatio>("1:1");

  return (
    <VideoToolShell
      actionLabel="Crop & Export"
      outputSuffix={`crop-${ratio.replace(":", "x")}`}
      emptyHint="Upload a video to center-crop it to 1:1, 9:16, 4:5, or 16:9."
      renderControls={(v) => {
        const c = computeCrop(v.meta.width, v.meta.height, ratio);
        return (
          <>
            <Selector
              label="Aspect ratio"
              options={["1:1", "9:16", "4:5", "16:9"]}
              value={ratio}
              onChange={(val) => setRatio((val as AspectRatio) || "1:1")}
            />
            <Text type="supporting" color="secondary">
              Centered crop output: {c.sw} × {c.sh} px
            </Text>
          </>
        );
      }}
      buildOptions={(v) => {
        const c = computeCrop(v.meta.width, v.meta.height, ratio);
        return {
          crop: c,
          targetWidth: c.sw,
          targetHeight: c.sh,
        };
      }}
    />
  );
}

