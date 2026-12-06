"use client";

// Shown after choosing a profile photo: drag to move it, zoom with the slider, and the part inside the circle is what
// gets uploaded, resized to a 512 px square (so any size of photo works, and the upload stays small).
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { Slider } from "@astryxdesign/core/Slider";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";

const VIEW = 288; // the frame on screen, in px
const OUT = 512; // the uploaded square, in px
const clamp = (n: number, max: number) => Math.min(max, Math.max(-max, n));

export function PhotoCropper({ file, onCancel, onDone }: { file: File; onCancel: () => void; onDone: (cropped: File) => void }) {
  const [shot, setShot] = useState<{ url: string; w: number; h: number } | null>(null);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // where the photo's centre is, from the frame's centre
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => setShot({ url, w: probe.naturalWidth, h: probe.naturalHeight });
    probe.onerror = () => setError("That image can't be opened. Try another photo.");
    probe.src = url;
    return () => {
      probe.onload = probe.onerror = null; // a stale run must not report on a revoked address
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // The photo always covers the frame: at zoom 1 its short side fits exactly, and it can't be dragged past an edge
  const scale = shot ? Math.max(VIEW / shot.w, VIEW / shot.h) * zoom : 1;
  const dw = shot ? shot.w * scale : VIEW;
  const dh = shot ? shot.h * scale : VIEW;
  const x = clamp(pos.x, (dw - VIEW) / 2);
  const y = clamp(pos.y, (dh - VIEW) / 2);

  const down = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x, y };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d) setPos({ x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py });
  };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (!step) return;
    e.preventDefault();
    setPos({ x: x + step[0], y: y + step[1] });
  };

  const save = () => {
    if (!img.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = OUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return setError("Your browser can't resize photos.");
    ctx.fillStyle = "#fff"; // a transparent PNG would turn black as a JPEG
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.imageSmoothingQuality = "high";
    // the frame's corner, in the photo's own pixels
    const side = VIEW / scale;
    ctx.drawImage(img.current, (dw / 2 - VIEW / 2 - x) / scale, (dh / 2 - VIEW / 2 - y) / scale, side, side, 0, 0, OUT, OUT);
    canvas.toBlob(
      (b) => (b ? onDone(new File([b], "avatar.jpg", { type: "image/jpeg" })) : setError("Couldn't resize that photo.")),
      "image/jpeg",
      0.9,
    );
  };

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onCancel()} width={380}>
      <DialogHeader title="Adjust your photo" subtitle="Drag to move, use the slider to zoom." onOpenChange={onCancel} />
      <VStack gap={4} hAlign="center">
        <div
          role="application"
          aria-label="Photo position. Drag it, or use the arrow keys."
          tabIndex={0}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={key}
          style={{ width: VIEW, height: VIEW }}
          className="relative cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-black active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent"
        >
          {shot && (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen file
            <img
              ref={img}
              src={shot.url}
              alt=""
              draggable={false}
              style={{ width: dw, height: dh, left: VIEW / 2 - dw / 2 + x, top: VIEW / 2 - dh / 2 + y }}
              className="pointer-events-none absolute max-w-none"
            />
          )}
          {/* the circle that stays bright is what becomes the round profile picture */}
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/80" style={{ boxShadow: "0 0 0 999px rgba(0,0,0,0.55)" }} />
        </div>
        <div className="w-full">
          <Slider label="Zoom" value={zoom} onChange={(v: number | [number, number]) => setZoom(Array.isArray(v) ? v[0] : v)} min={1} max={4} step={0.01} valueDisplay="none" width="100%" />
        </div>
        {error && <div role="alert" className="text-[12px] text-danger">{error}</div>}
        <HStack gap={2} hAlign="end" width="100%">
          <Button label="Reset" variant="ghost" onClick={() => { setZoom(1); setPos({ x: 0, y: 0 }); }} />
          <Button label="Cancel" variant="secondary" onClick={onCancel} />
          <Button label="Use photo" variant="primary" onClick={save} isDisabled={!shot} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
