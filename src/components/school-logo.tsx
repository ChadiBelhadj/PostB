/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

const PALETTE = ["tone-blue", "tone-green", "tone-violet", "tone-amber", "tone-teal", "tone-red"];

function hash(text: string) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function SchoolLogo({
  name,
  acronym,
  logo,
  size = "md",
  plain = false,
  className,
}: {
  name: string;
  acronym?: string | null;
  logo?: string | null;
  size?: "sm" | "md" | "lg";
  /** Pastille neutre (gris) au lieu d'une couleur — utilisée sur le site public. */
  plain?: boolean;
  className?: string;
}) {
  const dims = { sm: "size-9 text-[11px] rounded-lg", md: "size-12 text-[13px] rounded-xl", lg: "size-16 text-base rounded-2xl" }[size];
  if (logo) {
    return (
      <img
        src={`/media/${logo}`}
        alt=""
        className={cn(dims, "shrink-0 border border-line bg-white object-contain p-1", className)}
        loading="lazy"
      />
    );
  }
  const label = (acronym || name.split(/\s+/).map((w) => w[0]).join("")).slice(0, 5).toUpperCase();
  return (
    <span
      className={cn(
        dims,
        "inline-flex shrink-0 items-center justify-center font-extrabold tracking-tight",
        plain ? "bg-primary-soft text-primary" : PALETTE[hash(name) % PALETTE.length],
        className,
      )}
      aria-hidden
    >
      {label}
    </span>
  );
}
