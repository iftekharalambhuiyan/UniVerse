"use client";

// Dishari's mascot: a BoopFace robot in the Glaze · Blue skin. It idles and blinks on its own,
// winks when the pointer arrives, and each click plays the next reaction in turn.
import { useEffect, useRef } from "react";
import type { BoopFace as BoopFaceElement } from "boopface";
import type {} from "boopface/react"; // JSX types for the <boop-face> tag

const GLAZE_BLUE = 102;
const CLICK_REACTIONS = ["bounce", "smug", "surprise", "dizzy"] as const;

// Served from /boopface (scripts/copy-boopface.mjs); the bundler must not follow this import
const load = () => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "/boopface/boopface.js" as string);

export function DishariBot({ size = 56 }: { size?: number }) {
  const face = useRef<BoopFaceElement>(null);
  const clicks = useRef(0);

  useEffect(() => {
    load().catch(() => {}); // defines <boop-face>; until then the tag is an empty box of the right size
  }, []);

  const play = (action: Parameters<BoopFaceElement["play"]>[0]) => {
    if (typeof face.current?.play === "function") void face.current.play(action);
  };

  return (
    <boop-face
      ref={face}
      size={size}
      skin={GLAZE_BLUE}
      auto-sleep="0"
      aria-hidden
      style={{ width: size, height: size }}
      className="inline-block shrink-0 drop-shadow-[0_6px_14px_rgba(37,99,235,0.3)]"
      onPointerEnter={() => play("wink")}
      onClick={() => play(CLICK_REACTIONS[clicks.current++ % CLICK_REACTIONS.length])}
    />
  );
}
