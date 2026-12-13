"use client";

import { useState } from "react";

/** University logo, or its initials when no logo file exists (most UGC-listed universities have none yet) */
export function UniMark({ short, className }: { short: string; className: string }) {
  const [missing, setMissing] = useState(false);
  if (missing)
    return (
      <span aria-hidden className={`${className} grid place-items-center bg-wash text-[9px] font-semibold text-secondary`}>
        {short.slice(0, 3)}
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 160px webp logos, next/image adds nothing here
    <img
      src={`/logos/${short.toLowerCase()}.webp`}
      alt=""
      width={160}
      height={160}
      onError={() => setMissing(true)}
      className={`${className} bg-logo-plate object-contain`}
    />
  );
}
