import { universities } from "@/components/landing/universities";

/** Every campus, as a quiet static wall of logos */
export function LogoWall() {
  return (
    <ul className="flex flex-wrap justify-center gap-3">
      {universities.map((u) => (
        <li key={u.short}>
          {/* Small static webp files; next/image would add nothing here */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/logos/${u.short.toLowerCase()}.webp`}
            alt={u.name}
            title={u.name}
            width={160}
            height={160}
            loading="lazy"
            decoding="async"
            className="size-14 rounded-full bg-logo-plate object-contain p-2 shadow-[0_1px_2px_rgb(0_0_0/0.12)] ring-1 ring-black/5 transition-[scale] duration-200 ease-(--ease-out) hover:scale-110"
          />
        </li>
      ))}
    </ul>
  );
}
