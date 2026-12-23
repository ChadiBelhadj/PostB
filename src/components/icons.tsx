import {
  Award,
  BookOpen,
  Briefcase,
  Calculator,
  Cpu,
  FlaskConical,
  GraduationCap,
  Landmark,
  Languages,
  Leaf,
  Palette,
  Plane,
  Scale,
  Shield,
  Stethoscope,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  "graduation-cap": GraduationCap,
  cpu: Cpu,
  briefcase: Briefcase,
  stethoscope: Stethoscope,
  "book-open": BookOpen,
  landmark: Landmark,
  shield: Shield,
  palette: Palette,
  scale: Scale,
  flask: FlaskConical,
  calculator: Calculator,
  plane: Plane,
  leaf: Leaf,
  languages: Languages,
  wrench: Wrench,
  award: Award,
};

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = CATEGORY_ICON_MAP[name ?? ""] ?? GraduationCap;
  return <Icon className={cn("size-5", className)} aria-hidden />;
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex size-8 items-center justify-center rounded-[10px] bg-primary text-[17px] font-extrabold text-primary-ink",
        className,
      )}
      aria-hidden
    >
      J
      <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-bg bg-accent" />
    </span>
  );
}
