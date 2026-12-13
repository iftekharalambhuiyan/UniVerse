"use client";

import type { ReactNode } from "react";

type LogoSpec = {
  bg: string;
  mark: ReactNode;
};

/** Branded geometric SVG marks for the seeded employers on the Job Board. */
function brandFor(company: string): LogoSpec | null {
  const key = company.toLowerCase();

  if (key.includes("kiteworks")) {
    return {
      bg: "linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <path d="M16 4L27 14.5L16 25L5 14.5L16 4Z" fill="white" fillOpacity="0.95" />
          <path d="M16 4L27 14.5H16V4Z" fill="#bfdbfe" fillOpacity="0.65" />
          <path d="M16 25V28.5" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  if (key.includes("pathshala")) {
    return {
      bg: "linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <path
            d="M5 9.5C5 8.4 5.9 7.5 7 7.5H13.5C15 7.5 16 8.5 16 10V24.5C15.2 23.6 14 23 12.5 23H7C5.9 23 5 22.1 5 21V9.5Z"
            fill="white"
            fillOpacity="0.95"
          />
          <path
            d="M27 9.5C27 8.4 26.1 7.5 25 7.5H18.5C17 7.5 16 8.5 16 10V24.5C16.8 23.6 18 23 19.5 23H25C26.1 23 27 22.1 27 21V9.5Z"
            fill="#ccfbf1"
            fillOpacity="0.88"
          />
        </svg>
      ),
    };
  }

  if (key.includes("sohopathi")) {
    return {
      bg: "linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <circle cx="13" cy="14" r="6.5" fill="white" fillOpacity="0.95" />
          <circle cx="20" cy="18.5" r="6" fill="#93c5fd" fillOpacity="0.9" />
          <circle cx="16.5" cy="16.3" r="2.2" fill="#1d4ed8" />
        </svg>
      ),
    };
  }

  if (key.includes("campus vision") || key.includes("vision research")) {
    return {
      bg: "linear-gradient(135deg, #0f172a 0%, #1e40af 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <path
            d="M4.5 16C7.5 10.8 11.4 8.5 16 8.5C20.6 8.5 24.5 10.8 27.5 16C24.5 21.2 20.6 23.5 16 23.5C11.4 23.5 7.5 21.2 4.5 16Z"
            stroke="white"
            strokeWidth="2.2"
          />
          <circle cx="16" cy="16" r="4" fill="#60a5fa" />
          <circle cx="16" cy="16" r="1.7" fill="white" />
        </svg>
      ),
    };
  }

  if (key.includes("bazaarflow")) {
    return {
      bg: "linear-gradient(135deg, #0369a1 0%, #2563eb 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <rect x="6" y="18" width="4.5" height="8" rx="1.5" fill="#bfdbfe" />
          <rect x="13.5" y="13" width="4.5" height="13" rx="1.5" fill="white" fillOpacity="0.92" />
          <rect x="21" y="7" width="4.5" height="19" rx="1.5" fill="white" />
        </svg>
      ),
    };
  }

  if (key.includes("docucraft")) {
    return {
      bg: "linear-gradient(135deg, #1e3a8a 0%, #0284c7 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <rect x="7" y="5" width="18" height="22" rx="3" fill="white" fillOpacity="0.95" />
          <rect x="11" y="10.5" width="10" height="2.2" rx="1.1" fill="#1d4ed8" />
          <rect x="11" y="15.5" width="10" height="2.2" rx="1.1" fill="#3b82f6" />
          <rect x="11" y="20.5" width="6.5" height="2.2" rx="1.1" fill="#60a5fa" />
        </svg>
      ),
    };
  }

  if (key.includes("dhaka campus") || key.includes("collective")) {
    return {
      bg: "linear-gradient(135deg, #047857 0%, #10b981 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <path d="M10 21L16 10L22 21H10Z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="16" cy="9.5" r="3" fill="white" />
          <circle cx="9.5" cy="21.5" r="3" fill="#a7f3d0" />
          <circle cx="22.5" cy="21.5" r="3" fill="#a7f3d0" />
        </svg>
      ),
    };
  }

  if (key.includes("swiftcart")) {
    return {
      bg: "linear-gradient(135deg, #ea580c 0%, #f59e0b 100%)",
      mark: (
        <svg viewBox="0 0 32 32" className="size-[62%]" fill="none" aria-hidden>
          <path
            d="M17.8 4.5L8.5 17.5H15.5L14.2 27.5L23.5 14.5H16.5L17.8 4.5Z"
            fill="white"
            stroke="white"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </svg>
      ),
    };
  }

  return null;
}

const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)",
  "linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)",
  "linear-gradient(135deg, #0f766e 0%, #0ea5e9 100%)",
  "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
];

function initialsOf(name: string) {
  const clean = name.replace(/\s*\(sample\)\s*/i, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function hashIndex(text: string, mod: number) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h) % mod;
}

export function CompanyLogo({
  name,
  size = "md",
}: {
  name: string;
  size?: "md" | "lg";
}) {
  const spec = brandFor(name);
  const dims = size === "lg" ? "size-12 rounded-2xl text-[15px]" : "size-10 rounded-xl text-[13px]";

  return (
    <span
      role="img"
      aria-label={`${name} logo`}
      style={{
        background: spec?.bg ?? FALLBACK_GRADIENTS[hashIndex(name, FALLBACK_GRADIENTS.length)],
      }}
      className={`grid shrink-0 place-items-center font-bold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_-6px_rgba(15,23,42,0.32)] ring-1 ring-white/25 ${dims}`}
    >
      {spec ? spec.mark : initialsOf(name)}
    </span>
  );
}
