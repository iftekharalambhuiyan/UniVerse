"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Download, RotateCcw } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";

type CountdownOption = "No delay" | "3 seconds" | "5 seconds" | "10 seconds";
type PhotoFormat = "PNG" | "JPEG";

const DELAY_SEC: Record<CountdownOption, number> = {
  "No delay": 0,
  "3 seconds": 3,
  "5 seconds": 5,
  "10 seconds": 10,
};

export function WebcamPhotoTool() {
  const showToast = useToast();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [delayOpt, setDelayOpt] = useState<CountdownOption>("3 seconds");
  const [format, setFormat] = useState<PhotoFormat>("PNG");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [captured, setCaptured] = useState<{ url: string; width: number; height: number } | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (captured?.url) URL.revokeObjectURL(captured.url);
    };
  }, [captured]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Camera permission is required.",
      });
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
    setCountdown(null);
  };

  const takeSnapshot = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (mirror) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const mime = format === "JPEG" ? "image/jpeg" : "image/png";
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setCaptured({
          url: URL.createObjectURL(blob),
          width: canvas.width,
          height: canvas.height,
        });
        showToast({ body: "Photo captured!" });
      },
      mime,
      0.92,
    );
  };

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const id = setTimeout(() => {
      if (countdown <= 1) {
        setCountdown(null);
        takeSnapshot();
      } else {
        setCountdown(countdown - 1);
      }
    }, 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- takeSnapshot reads live refs
  }, [countdown]);

  const triggerCapture = () => {
    if (!cameraOn || countdown !== null) return;
    const sec = DELAY_SEC[delayOpt];
    if (sec === 0) takeSnapshot();
    else setCountdown(sec);
  };

  const download = () => {
    if (!captured) return;
    const a = document.createElement("a");
    a.href = captured.url;
    a.download = `webcam-photo.${format.toLowerCase()}`;
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`aspect-video w-full object-cover ${mirror ? "-scale-x-100" : ""} ${cameraOn ? "block" : "hidden"}`}
            />
            {!cameraOn && (
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 p-6 text-center text-white/80">
                <Camera className="size-8" aria-hidden />
                <span className="text-[14px]">Turn on your camera to preview and take a photo.</span>
                <Button label="Enable camera" variant="primary" onClick={startCamera} />
              </div>
            )}
            {countdown !== null && countdown > 0 && (
              <div className="absolute inset-0 grid place-items-center bg-black/45 text-[72px] font-bold text-white">
                {countdown}
              </div>
            )}
          </div>

          {captured && (
            <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-surface p-4">
              <HStack hAlign="between" vAlign="center">
                <span className="text-[14px] font-semibold text-primary">Captured photo</span>
                <Badge label={`${captured.width} × ${captured.height}`} variant="green" />
              </HStack>
              {/* eslint-disable-next-line @next/next/no-img-element -- local webcam capture */}
              <img src={captured.url} alt="Webcam capture" className="max-h-[340px] w-full rounded-lg object-contain" />
              <Button
                label={`Download ${format}`}
                variant="primary"
                width="100%"
                icon={<Download className="size-4" aria-hidden />}
                onClick={download}
              />
            </div>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <h2 className="text-[17px] font-semibold text-primary">Camera controls</h2>
          <Selector
            label="Countdown"
            options={["No delay", "3 seconds", "5 seconds", "10 seconds"]}
            value={delayOpt}
            onChange={(v) => setDelayOpt((v as CountdownOption) || "3 seconds")}
          />
          <Selector
            label="Output format"
            options={["PNG", "JPEG"]}
            value={format}
            onChange={(v) => setFormat((v as PhotoFormat) || "PNG")}
          />
          <label className="flex cursor-pointer items-center gap-2 text-[14px] text-primary">
            <input
              type="checkbox"
              checked={mirror}
              onChange={(e) => setMirror(e.target.checked)}
              className="size-4 accent-accent-bg"
            />
            <span>Mirror preview (selfie view)</span>
          </label>

          <HStack gap={2}>
            <Button
              label={countdown !== null ? `Taking in ${countdown}…` : "Take photo"}
              variant="primary"
              width="100%"
              isDisabled={!cameraOn || countdown !== null}
              icon={<Camera className="size-4" aria-hidden />}
              onClick={triggerCapture}
            />
            {cameraOn && (
              <Button
                label="Stop"
                variant="ghost"
                icon={<RotateCcw className="size-4" aria-hidden />}
                onClick={stopCamera}
              />
            )}
          </HStack>

          <Text type="supporting" color="secondary">
            Photos stay on your device until you download them.
          </Text>
        </VStack>
      </Card>
    </div>
  );
}
