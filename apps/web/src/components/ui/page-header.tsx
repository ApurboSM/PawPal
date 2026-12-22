import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: ReactNode;
  /** The description, as children so it reads naturally as JSX text. */
  children?: ReactNode;
  /** Short label above the title, e.g. "Pet care library". */
  eyebrow?: ReactNode;
  /** Shown inside the eyebrow pill. Ignored without an eyebrow. */
  icon?: LucideIcon;
  /** Buttons or links aligned to the right on wide screens. */
  actions?: ReactNode;
  className?: string;
}

/**
 * The top of every standard page.
 *
 * Pages used to hand-roll this in a different way each time - a solid blue
 * band on some, a pink gradient on others, bare text on the rest. This is the
 * one version. Pages with a bespoke photo hero (home, donate, emergency) keep
 * their hero instead.
 */
export function PageHeader({
  title,
  children,
  eyebrow,
  icon: Icon,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("container mx-auto px-4 pt-6 sm:pt-10", className)}>
      <div className="glass flex flex-col gap-6 rounded-3xl px-6 py-8 sm:px-10 sm:py-10 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          {eyebrow && (
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm font-semibold text-secondary-foreground">
              {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
              {eyebrow}
            </span>
          )}
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
          {children && (
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {children}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-3 md:shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
