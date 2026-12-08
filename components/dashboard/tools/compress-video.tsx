"use client";

import { useState } from "react";
import { Text } from "@astryxdesign/core/Text";
import { Selector } from "@astryxdesign/core/Selector";
import { VideoToolShell } from "@/components/dashboard/tools/video-tool-shell";

type ResolutionCap = "720p" | "480p" | "360p" | "Keep original";
type BitratePreset = "High (2.5 Mbps)" | "Balanced (1.2 Mbps)" | "Small (600 Kbps)";

const MAX_H: Record<Exclude<ResolutionCap, "Keep original">, number> = {
  "720p": 720,
  "480p": 480,
  "360p": 360,
};

const BPS: Record<BitratePreset, number> = {
  "High (2.5 Mbps)": 2_500_000,
  "Balanced (1.2 Mbps)": 1_200_000,
  "Small (600 Kbps)": 600_000,
};

function scaledSize(w: number, h: number, cap: ResolutionCap) {
  if (cap === "Keep original" || h <= MAX_H[cap]) return { w, h };
  const targetH = MAX_H[cap];
  return { w: Math.round((w * targetH) / h), h: targetH };
}

export function CompressVideoTool() {
  const [resCap, setResCap] = useState<ResolutionCap>("480p");
  const [bitrate, setBitrate] = useState<BitratePreset>("Balanced (1.2 Mbps)");

  return (
    <VideoToolShell
      actionLabel="Compress & Export"
      outputSuffix="compressed"
      emptyHint="Upload a video to reduce its resolution and bitrate."
      renderControls={(v) => {
        const out = scaledSize(v.meta.width, v.meta.height, resCap);
        return (
          <>
            <Selector
              label="Max resolution"
              options={["720p", "480p", "360p", "Keep original"]}
              value={resCap}
              onChange={(val) => setResCap((val as ResolutionCap) || "480p")}
            />
            <Selector
              label="Target bitrate"
              options={["High (2.5 Mbps)", "Balanced (1.2 Mbps)", "Small (600 Kbps)"]}
              value={bitrate}
              onChange={(val) => setBitrate((val as BitratePreset) || "Balanced (1.2 Mbps)")}
            />
            <Text type="supporting" color="secondary">
              Output dimensions: {out.w} × {out.h} px
            </Text>
          </>
        );
      }}
      buildOptions={(v) => {
        const out = scaledSize(v.meta.width, v.meta.height, resCap);
        return {
          targetWidth: out.w,
          targetHeight: out.h,
          videoBitsPerSecond: BPS[bitrate],
        };
      }}
    />
  );
}

