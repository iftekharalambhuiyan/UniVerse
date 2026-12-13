import { BadgeCheck } from "lucide-react";

/** Facebook-style verified tick for official spaces, with the issuing authority after it when there is one */
export function OfficialBadge({ authority }: { authority?: string }) {
  return (
    <span className="inline-flex items-center gap-1 align-middle text-[12px] font-medium text-blue-500" title="Official space">
      <BadgeCheck className="size-[18px] fill-blue-500 text-white" aria-hidden />
      <span className={authority ? undefined : "sr-only"}>{authority ? authority : "Official"}</span>
    </span>
  );
}
