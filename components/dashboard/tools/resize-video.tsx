"use client";

import { useState } from "react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VideoToolShell } from "@/components/dashboard/tools/video-tool-shell";

export function ResizeVideoTool() {
  const [width, setWidth] = useState("1280");
  const [height, setHeight] = useState("720");
  const [lockAspect, setLockAspect] = useState(true);

  return (
    <VideoToolShell
      actionLabel="Resize & Export"
      outputSuffix={`${width}x${height}`}
      emptyHint="Upload a video to scale it to custom width and height."
      onVideoLoaded={(v) => {
        setWidth(String(v.meta.width));
        setHeight(String(v.meta.height));
      }}
      renderControls={(v) => (
        <>
          <div className="grid grid-cols-2 gap-3">
            <TextInput
              label="Width (px)"
              inputMode="numeric"
              value={width}
              onChange={(val) => {
                setWidth(val);
                const w = Number.parseInt(val, 10);
                if (lockAspect && Number.isFinite(w) && w > 0) {
                  setHeight(String(Math.max(2, Math.round((w * v.meta.height) / v.meta.width))));
                }
              }}
            />
            <TextInput
              label="Height (px)"
              inputMode="numeric"
              value={height}
              onChange={(val) => {
                setHeight(val);
                const h = Number.parseInt(val, 10);
                if (lockAspect && Number.isFinite(h) && h > 0) {
                  setWidth(String(Math.max(2, Math.round((h * v.meta.width) / v.meta.height))));
                }
              }}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[14px] text-primary">
            <input
              type="checkbox"
              checked={lockAspect}
              onChange={(e) => setLockAspect(e.target.checked)}
              className="size-4 accent-accent-bg"
            />
            <span>Lock aspect ratio</span>
          </label>
        </>
      )}
      buildOptions={(v) => ({
        targetWidth: Math.max(2, Number.parseInt(width, 10) || v.meta.width),
        targetHeight: Math.max(2, Number.parseInt(height, 10) || v.meta.height),
      })}
    />
  );
}

