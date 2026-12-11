"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Download, Scissors, Upload } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { encodeWav } from "@/components/dashboard/tools/audio-wav";

export function AudioTrimmerTool() {
  const showToast = useToast();
  const [source, setSource] = useState<{
    name: string;
    url: string;
    buffer: AudioBuffer;
  } | null>(null);
  const [startSec, setStartSec] = useState("0");
  const [endSec, setEndSec] = useState("10");
  const [trimmed, setTrimmed] = useState<{ url: string; size: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  useEffect(() => {
    return () => {
      if (trimmed?.url) URL.revokeObjectURL(trimmed.url);
    };
  }, [trimmed]);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const ctx = new AudioContext();
      const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
      await ctx.close();
      const url = URL.createObjectURL(file);
      setSource({ name: file.name, url, buffer });
      setStartSec("0");
      setEndSec(buffer.duration.toFixed(1));
      setTrimmed(null);
      showToast({ body: `Loaded "${file.name}" (${buffer.duration.toFixed(1)}s).` });
    } catch {
      showToast({ body: "Could not decode that audio file." });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const trimAudio = () => {
    if (!source) return;
    const s = Math.max(0, Number.parseFloat(startSec) || 0);
    const e = Math.min(source.buffer.duration, Math.max(s + 0.1, Number.parseFloat(endSec) || source.buffer.duration));
    const wav = encodeWav(source.buffer, s, e);
    setTrimmed({ url: URL.createObjectURL(wav), size: wav.size });
    showToast({ body: "Trimmed audio clip ready." });
  };

  const download = () => {
    if (!trimmed || !source) return;
    const base = source.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = trimmed.url;
    a.download = `${base}-trimmed.wav`;
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border tool-glass p-6 text-center transition-colors hover:border-accent">
            <Upload className="size-6 text-accent" aria-hidden />
            <span className="text-[15px] font-medium text-primary">
              {busy ? "Decoding audio…" : source ? `Loaded: ${source.name} (click to replace)` : "Upload MP3, WAV, M4A, or WebM audio"}
            </span>
            <span className="text-[13px] text-secondary">
              Trim lectures, voice notes, or clips locally as lossless WAV.
            </span>
            <input
              type="file"
              accept="audio/*"
              onChange={handleUpload}
              disabled={busy}
              className="sr-only"
            />
          </label>

          {source && (
            <div className="flex flex-col gap-2 rounded-xl border border-border/80 tool-glass p-4">
              <Text type="supporting" color="secondary">
                Original ({source.buffer.duration.toFixed(1)}s)
              </Text>
              <audio src={source.url} controls className="w-full" />
            </div>
          )}

          {trimmed && (
            <div className="flex flex-col gap-3 rounded-xl border border-border/80 tool-glass p-4">
              <HStack hAlign="between" vAlign="center">
                <span className="text-[14px] font-semibold text-primary">Trimmed clip</span>
                <Badge label={`${(trimmed.size / 1024).toFixed(0)} KB WAV`} variant="green" />
              </HStack>
              <audio src={trimmed.url} controls className="w-full" />
              <Button
                label="Download WAV"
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
          <h2 className="text-[17px] font-semibold text-primary">Trim range</h2>
          {source ? (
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
              <Button
                label="Trim & Preview"
                variant="primary"
                width="100%"
                icon={<Scissors className="size-4" aria-hidden />}
                onClick={trimAudio}
              />
            </>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
              <Scissors className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>Upload an audio file on the left to choose your trim points.</span>
            </div>
          )}
        </VStack>
      </Card>
    </div>
  );
}

