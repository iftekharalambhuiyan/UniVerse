"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { CheckCircle2, FileUp, Upload } from "lucide-react";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Reusable drag-and-drop upload surface for Tools with visual drag state
 * and smooth client-side upload/read progress bar.
 */
export function ToolDropzone({
  accept,
  multiple = false,
  disabled = false,
  title,
  subtitle,
  onFiles,
  busyLabel,
  compact = false,
}: {
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  title: string;
  subtitle: string;
  onFiles: (files: File[]) => void;
  busyLabel?: string;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [lastFile, setLastFile] = useState<{ name: string; size: number; count: number } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerWithProgress = (files: File[]) => {
    if (!files.length || disabled) return;
    const totalSize = files.reduce((s, f) => s + f.size, 0);
    setLastFile({ name: files[0].name, size: totalSize, count: files.length });
    setProgress(8);

    // Smooth visual read progress bar before handing off cleanly
    let pct = 8;
    const step = () => {
      pct = Math.min(92, pct + (pct < 50 ? 28 : 16));
      setProgress(pct);
      if (pct < 92) {
        timerRef.current = window.setTimeout(step, 55);
      } else {
        setProgress(100);
        timerRef.current = window.setTimeout(() => {
          setProgress(null);
        }, 650);
      }
    };
    timerRef.current = window.setTimeout(step, 40);
    onFiles(files);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length) triggerWithProgress(selected);
    e.target.value = "";
  };

  const handleDragOver = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled) return;
    const dropped = Array.from(e.dataTransfer.files ?? []);
    if (!dropped.length) return;
    triggerWithProgress(multiple ? dropped : [dropped[0]]);
  };

  const isUploading = progress !== null && progress < 100;
  const isDone = progress === 100;

  return (
    <label
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed text-center transition-all duration-200 ${
        compact ? "p-5" : "p-7"
      } ${
        disabled
          ? "cursor-not-allowed opacity-65"
          : dragging
            ? "scale-[1.01] border-accent bg-accent-bg/12 shadow-[0_0_0_4px_rgba(37,99,235,0.14)]"
            : "border-border/90 tool-glass hover:border-accent/70 hover:bg-accent-bg/[0.04]"
      }`}
    >
      <span
        aria-hidden
        className={`grid place-items-center rounded-2xl transition-transform duration-200 ${
          compact ? "size-11" : "size-12"
        } ${
          dragging
            ? "-translate-y-1 bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[0_8px_20px_-6px_rgba(29,78,216,0.55)]"
            : isDone
              ? "bg-emerald-500/15 text-emerald-500"
              : "bg-accent-bg/12 text-accent group-hover:-translate-y-0.5"
        }`}
      >
        {isDone ? (
          <CheckCircle2 className="size-6" />
        ) : dragging ? (
          <FileUp className="size-6" />
        ) : (
          <Upload className="size-5" />
        )}
      </span>

      <div className="flex flex-col items-center gap-1">
        <span className="text-[15px] font-semibold text-primary">
          {dragging
            ? "Drop to upload"
            : busyLabel
              ? busyLabel
              : title}
        </span>
        <span className="max-w-md text-[13px] text-secondary">{subtitle}</span>
      </div>

      {!dragging && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/60 px-3.5 py-1 text-[12px] font-semibold text-primary shadow-xs transition-colors group-hover:border-accent/50 group-hover:text-accent dark:bg-white/[0.07]">
          Browse {multiple ? "files" : "file"}
        </span>
      )}

      {progress !== null && lastFile && (
        <div className="mt-1 w-full max-w-md rounded-xl border border-border/80 bg-white/70 px-3.5 py-2.5 text-left shadow-xs backdrop-blur-md dark:bg-white/[0.06]">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]">
            <span className="truncate font-medium text-primary">
              {lastFile.count > 1 ? `${lastFile.count} files · ${formatSize(lastFile.size)}` : `${lastFile.name} · ${formatSize(lastFile.size)}`}
            </span>
            <span className={`shrink-0 font-semibold ${isDone ? "text-emerald-600 dark:text-emerald-400" : "text-accent"}`}>
              {isDone ? "Ready" : `${progress}%`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.1]">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                isDone
                  ? "bg-emerald-500"
                  : "bg-gradient-to-r from-[#2b63f0] to-[#38bdf8]"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {isUploading && (
            <span className="sr-only" role="status">Uploading {progress}%</span>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        disabled={disabled}
        className="sr-only"
      />
    </label>
  );
}
