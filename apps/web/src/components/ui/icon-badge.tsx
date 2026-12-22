import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A tinted square holding an icon - the visual anchor on feature cards, contact
 * rows and stat tiles. The tone carries meaning, so pick it by role:
 *
 *   brand      the default; pink, the 30%
 *   highlight  orange - for the one thing on a view that should draw the eye
 *   success    something done or confirmed
 *   danger     emergency or destructive
 */
const TONES = {
  brand: "bg-secondary text-primary",
  highlight: "bg-cta/20 text-cta-foreground",
  success: "bg-success/12 text-success",
  danger: "bg-destructive/10 text-destructive",
} as const;

const SIZES = {
  sm: "h-9 w-9 rounded-xl [&_svg]:h-4 [&_svg]:w-4",
  md: "h-12 w-12 rounded-2xl [&_svg]:h-5 [&_svg]:w-5",
  lg: "h-14 w-14 rounded-2xl [&_svg]:h-6 [&_svg]:w-6",
} as const;

interface IconBadgeProps {
  children: ReactNode;
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
  className?: string;
}

export function IconBadge({ children, tone = "brand", size = "md", className }: IconBadgeProps) {
  return (
    <span
      // The icon is decoration; whatever it labels carries the text.
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        TONES[tone],
        SIZES[size],
        className,
      )}
    >
      {children}
    </span>
  );
}
