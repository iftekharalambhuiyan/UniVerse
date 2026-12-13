"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Mic, Square, X } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";
import { encodeWav } from "@/components/dashboard/tools/audio-wav";

type SaveFormat = "WebM / M4A" | "WAV";

function pickAudioMime() {
  const options = [
    { mime: "audio/webm;codecs=opus", ext: "webm" },
    { mime: "audio/webm", ext: "webm" },
    { mime: "audio/mp4", ext: "m4a" },
  ];
  for (const o of options) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(o.mime)) {
      return o;
    }
  }
  return { mime: "", ext: "webm" };
}

function formatClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function VoiceRecorderTool() {
  const showToast = useToast();
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [format, setFormat] = useState<SaveFormat>("WebM / M4A");
  const [audioData, setAudioData] = useState<{ blob: Blob; url: string; ext: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioData?.url) URL.revokeObjectURL(audioData.url);
    };
  }, [audioData]);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recording]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const { mime, ext } = pickAudioMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(chunks, { type: mime || "audio/webm" });
        setAudioData({ blob, url: URL.createObjectURL(blob), ext });
      };
      recorderRef.current = rec;
      setElapsed(0);
      setAudioData(null);
      rec.start(250);
      setRecording(true);
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Microphone permission is required to record.",
      });
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  const download = async () => {
    if (!audioData) return;
    if (format === "WebM / M4A") {
      const a = document.createElement("a");
      a.href = audioData.url;
      a.download = `voice-note.${audioData.ext}`;
      a.click();
      return;
    }
    setBusy(true);
    try {
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(await audioData.blob.arrayBuffer());
      const wavBlob = encodeWav(decoded);
      await ctx.close();
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "voice-note.wav";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast({ body: "Could not convert this recording to WAV in this browser." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={5}>
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/80 tool-glass px-6 py-8 text-center">
            <Badge
              label={recording ? "Recording" : audioData ? "Recorded" : "Ready"}
              variant={recording ? "red" : audioData ? "green" : "blue"}
            />
            <div className="font-mono text-[52px] font-semibold leading-none tracking-tight text-primary tabular-nums">
              {formatClock(elapsed)}
            </div>
            <HStack gap={2}>
              {recording ? (
                <Button
                  label="Stop recording"
                  variant="primary"
                  icon={<Square className="size-4" aria-hidden />}
                  onClick={stopRecording}
                />
              ) : (
                <Button
                  label={audioData ? "Record again" : "Start recording"}
                  variant="primary"
                  icon={<Mic className="size-4" aria-hidden />}
                  onClick={startRecording}
                />
              )}
            </HStack>
          </div>

          {audioData && (
            <div className="flex flex-col gap-2 rounded-xl border border-border/80 tool-glass p-4">
              <HStack hAlign="between" vAlign="center">
                <span className="text-[13px] font-medium text-secondary">Recorded preview</span>
                <Button
                  label="Discard"
                  variant="ghost"
                  size="sm"
                  icon={<X className="size-3.5" aria-hidden />}
                  onClick={() => {
                    URL.revokeObjectURL(audioData.url);
                    setAudioData(null);
                    setElapsed(0);
                  }}
                />
              </HStack>
              <audio src={audioData.url} controls className="w-full" />
            </div>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <h2 className="text-[17px] font-semibold text-primary">Save options</h2>
          <Selector
            label="Format"
            options={["WebM / M4A", "WAV"]}
            value={format}
            onChange={(v) => setFormat((v as SaveFormat) || "WebM / M4A")}
          />
          <Button
            label={busy ? "Encoding WAV…" : `Download ${format}`}
            variant="primary"
            width="100%"
            isDisabled={!audioData || busy}
            icon={<Download className="size-4" aria-hidden />}
            onClick={download}
          />
          <Text type="supporting" color="secondary">
            Audio is captured directly from your microphone and never uploaded anywhere.
          </Text>
        </VStack>
      </Card>
    </div>
  );
}

