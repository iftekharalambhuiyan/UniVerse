"use client";

// Pieces shared by the feature pages (Commute, Accommodation, Marketplace, Lost & Found, Find Peers).
import { useState, type FormEvent, type ReactNode } from "react";
import { Pagination } from "@astryxdesign/core/Pagination";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { AppFrame } from "@/components/dashboard/app-frame";

/** One page of cards plus the page controls (none when it all fits). Back to page 1 when `reset` (tab, search, filters) changes */
export function usePaged<T>(items: T[], size: number, reset: string) {
  const [at, setAt] = useState({ reset, page: 1 });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(at.reset === reset ? at.page : 1, pages);
  return {
    page: items.slice((page - 1) * size, page * size),
    pager:
      pages > 1 ? (
        <div className="flex justify-center pt-2">
          <Pagination
            page={page}
            totalItems={items.length}
            pageSize={size}
            onChange={(p) => {
              setAt({ reset, page: p });
              // The app frame scrolls its own content, not the window: bring the page title back into view
              document
                .querySelector("h1")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            label="Pages"
          />
        </div>
      ) : null,
  };
}

export const taka = (n: number) => `৳${n.toLocaleString("en-IN")}`;

/** A feature page inside the signed-in frame, with its title, one-line purpose and main action */
export function FeaturePage({
  id,
  title,
  description,
  action,
  children,
}: {
  id: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AppFrame selected={id}>
      <div className="flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <VStack gap={1}>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[32px]">
              {title}
            </h1>
            <Text type="body" color="secondary">
              {description}
            </Text>
          </VStack>
          {action}
        </header>
        {children}
      </div>
    </AppFrame>
  );
}

export function SearchBox({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <TextInput
      label={label}
      isLabelHidden
      type="search"
      startIcon="search"
      hasClear
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      width="100%"
    />
  );
}

/** One-of-many filter as a row of pressable chips; the first option means "no filter" */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  counts,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  counts?: Partial<Record<T, number>>;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {options.map((o) => {
        const active = value === o;
        return (
          <ToggleButton
            key={o}
            size="sm"
            label={counts?.[o] !== undefined ? `${o} ${counts[o]}` : o}
            isPressed={active}
            onPressedChange={() => onChange(o)}
            className={
              active
                ? "!border-accent-bg !bg-accent-bg !text-on-accent hover:!bg-accent-bg/90 [&_*]:!text-on-accent"
                : undefined
            }
          >
            {o}
            {counts?.[o] !== undefined && (
              <span
                className={`ml-1.5 tabular-nums ${active ? "text-on-accent/80" : "opacity-60"}`}
              >
                {counts[o]}
              </span>
            )}
          </ToggleButton>
        );
      })}
    </div>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid place-items-center rounded-[var(--radius-card,1rem)] border border-dashed border-border px-6 py-14 text-center">
      <VStack gap={1} hAlign="center">
        <Text type="body">{title}</Text>
        <Text type="supporting" color="secondary">
          {body}
        </Text>
      </VStack>
    </div>
  );
}

/** Small "who · where · when" line under a post */
export function Meta({ children }: { children: ReactNode }) {
  return (
    <Text type="supporting" color="secondary">
      {children}
    </Text>
  );
}

/** A form in a dialog for writing a new post */
export function PostDialog({
  isOpen,
  onOpenChange,
  title,
  subtitle,
  submitLabel,
  onSubmit,
  children,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  submitLabel: string;
  onSubmit: () => boolean; // false keeps the dialog open (the form showed its errors)
  children: ReactNode;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (onSubmit()) onOpenChange(false);
  };
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      width={560}
      purpose="form"
    >
      <DialogHeader
        title={title}
        subtitle={subtitle}
        onOpenChange={onOpenChange}
      />
      <form onSubmit={submit} noValidate className="pt-5">
        <VStack gap={4}>
          {children}
          <HStack gap={2} hAlign="end">
            <Button
              label="Cancel"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            />
            <Button type="submit" label={submitLabel} variant="primary" />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  );
}

/** Field error for TextInput/Selector status props */
export const errorOf = (msg?: string) =>
  msg ? { type: "error" as const, message: msg } : undefined;
