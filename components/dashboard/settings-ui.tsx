"use client";

// Building blocks for the Settings page: a titled card, and a list of rows inside it.
import type { ReactNode } from "react";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";

export function SettingsCard({
  title,
  description,
  children,
  tone,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  /** Sits in the card's top-right corner */
  action?: ReactNode;
  /** "danger" outlines the card in red for destructive actions */
  tone?: "danger";
}) {
  return (
    <section aria-label={title} className={tone === "danger" ? "rounded-[var(--radius-card,1rem)] ring-1 ring-red-500/40" : undefined}>
      <Card padding={6} width="100%">
        <VStack gap={5}>
          <HStack hAlign="between" vAlign="start" gap={3}>
            <VStack gap={1}>
              <Heading level={3} accessibilityLevel={2}>
                {title}
              </Heading>
              {description && (
                <Text type="supporting" color="secondary">
                  {description}
                </Text>
              )}
            </VStack>
            {action}
          </HStack>
          {children}
        </VStack>
      </Card>
    </section>
  );
}

/** Rows separated by thin lines; each child is one row (a Switch, a SettingRow, a field) */
export function Rows({ children }: { children: ReactNode }) {
  return <div className="flex flex-col divide-y divide-border [&>*]:py-4 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">{children}</div>;
}

/** A label and one line of explanation on the left, its control on the right */
export function SettingRow({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Text type="body">{label}</Text>
        {description && (
          <Text type="supporting" color="secondary">
            {description}
          </Text>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
